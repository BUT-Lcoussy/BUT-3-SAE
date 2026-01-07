import { useEffect, useState } from "react";
import "./index.css";
import { ExperimentationBlock } from "./components/ExperimentationBlock";
import type { Experimentation } from "./components/experimentationTypes";
import { createExperimentation } from "./components/experimentationTypes";
import {
  buildPrompt,
  createVariant,
  validateVariant,
  DEFAULT_CONSTRAINTS,
  DEFAULT_FORMAT,
  type VariantEditableField,
  type VariantStats,
} from "./components/variantTypes";

interface AppProps {
  backendUrl?: string;
}

type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;

export function App({ backendUrl = "http://localhost:6000" }: AppProps) {
  const API_BASE = `${backendUrl}/api`;
  // const API_BASE = `https://ns-sae-n1-webapp-back.labs.iut-larochelle.fr/api`;
  const PROXY_API_BASE = `${API_BASE}/llmchat`;
  const GETMODELS_PROXY_API_BASE = `${PROXY_API_BASE}/getmodels`;
  const CHAT_PROXY_API_BASE = `${API_BASE}/chat`;

  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(null);
  const [experiments, setExperiments] = useState<Experimentation[]>([]);
  const [copiedInfo, setCopiedInfo] = useState<CopyInfo>(null);
  const [copyTimeoutId, setCopyTimeoutId] = useState<number | null>(null);

  // --- 1. Chargement Initial ---
  useEffect(() => {
    const initData = async () => {
      // A. Modèles
      try {
        const response = await fetch(GETMODELS_PROXY_API_BASE);
        if (response.ok) {
          const payload = await response.json();
          const models: string[] = payload?.available_models ?? [];
          setModelOptions(models.length > 0 ? models : ["Il n'y a pas de model disponible"]);
        } else {
          setModelOptions(["Il n'y a pas de model disponible"]);
        }
      } catch (error) {
        console.error("Erreur modèles", error);
        setModelOptions(["Il n'y a pas de model disponible"]);
      }

      // B. Expérimentations
      try {
        const resExps = await fetch(`${API_BASE}/experimentations`);
        if (resExps.ok) {
          const dbExps = await resExps.json();
          if (Array.isArray(dbExps) && dbExps.length > 0) {            
            const mappedExps = dbExps.map((d: any) => ({
              id: d.id.toString(), 
              dbId: d.id,
              name: d.titre,
              texteSource: d.texte_source || "",
              selectedModel: d.nom_modele,
              // Grâce au backend corrigé, d.variantes existe maintenant
              variants: (d.variantes || []).map((v: any) => {
                const versions = v.versions || [];
                const lastVer = versions.length > 0 ? versions[versions.length - 1] : null;

                return {
                  id: v.id.toString(),
                  dbId: v.id,
                  versionId: lastVer?.id,
                  name: `Variante ${v.id}`,
                  role: lastVer?.role || "",
                  target: lastVer?.cible || "",
                  task: lastVer?.tache || "",
                  constraints: lastVer?.contrainte || DEFAULT_CONSTRAINTS,
                  outputFormat: lastVer?.format_sortie || DEFAULT_FORMAT,
                  status: lastVer ? "success" : "idle",
                  generatedText: lastVer?.reponse || "",
                  userFeedback: lastVer?.retour_positif === true ? 'like' : lastVer?.retour_positif === false ? 'dislike' : null,
                  userComment: lastVer?.commentaire || "",
                  collapsed: false,
                  validationErrors: []
                };
              }),
              variantCounter: (d.variantes || []).length,
              collapsed: false,
              temperature: 0.7,
              maxIter: 1
            }));
            setExperiments(mappedExps);
          } else {
             setExperiments([]);
          }
        }
      } catch (e) { console.error("Erreur chargement expérimentations", e); }
    };
    initData();
  }, [API_BASE, GETMODELS_PROXY_API_BASE]);

  useEffect(() => () => {
      if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
    }, [copyTimeoutId]);

  const updateExperimentLocal = (experimentId: string, updater: (experiment: Experimentation) => Experimentation) => {
    setExperiments((prev) => prev.map((experiment) => (experiment.id === experimentId ? updater(experiment) : experiment)));
  };

  // --- ACTIONS ---

  const handleAddExperiment = async () => {
    try {
        const res = await fetch(`${API_BASE}/experimentations`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                titre: `Expérimentation ${experiments.length + 1}`,
                nom_modele: modelOptions[0] || "mistral:7b",
                texte_source: ""
            })
        });
        if(!res.ok) throw new Error("Erreur création");
        const newExpDb = await res.json();
        
        // Lazy Save: On crée une variante locale, le backend ne le fait plus
        const localVariant = createVariant(1);

        const newLocalExp: Experimentation = {
            id: newExpDb.id.toString(),
            dbId: newExpDb.id,
            name: newExpDb.titre,
            texteSource: "",
            selectedModel: newExpDb.nom_modele,
            variants: [localVariant],
            variantCounter: 1,
            collapsed: false,
            temperature: 0.7,
            maxIter: 1
        };
        setExperiments(prev => [...prev, newLocalExp]);
        setSelectedExperimentId(newLocalExp.id);
    } catch (e) { console.error(e); }
  };

  const handleRemoveExperiment = async (experimentId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    if (exp?.dbId) {
       await fetch(`${API_BASE}/experimentations/${exp.dbId}`, { method: "DELETE" });
    }
    setExperiments((prev) => prev.filter((experiment) => experiment.id !== experimentId));
  };

  // --- VARIANTE : LAZY SAVE ---

  const handleAddVariant = async (experimentId: string) => {
    // Local uniquement
    updateExperimentLocal(experimentId, (experiment) => {
        const nextIndex = experiment.variantCounter + 1;
        const newVariant = createVariant(nextIndex);
        return {
            ...experiment,
            variantCounter: nextIndex,
            variants: [...experiment.variants, newVariant],
        };
    });
  };

  const handleDuplicateVariant = (experimentId: string, variantId: string) => {
    // Local uniquement
    const experiment = experiments.find((item) => item.id === experimentId);
    if (!experiment) return;
    const sourceVariant = experiment.variants.find((variant) => variant.id === variantId);
    if (!sourceVariant) return;
    
    // Copie sans IDs DB
    const { id: _unused, dbId: _unusedDb, versionId: _unusedVer, ...rest } = sourceVariant;

    updateExperimentLocal(experimentId, (current) => {
        const nextIndex = current.variantCounter + 1;
        return {
          ...current,
          variantCounter: nextIndex,
          variants: [
            ...current.variants,
            createVariant(nextIndex, {
              ...rest,
              name: `${sourceVariant.name} (copie)`,
              // On reset le feedback et commentaire sur la copie
              userFeedback: null,
              userComment: "",
            }),
          ],
        };
    });
  };

  const handleRemoveVariant = async (experimentId: string, variantId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    const variant = exp?.variants.find(v => v.id === variantId);
    
    // Si elle existe en DB (a un dbId), on supprime via API. Sinon juste local.
    if (variant?.dbId) {
        await fetch(`${API_BASE}/variantes/${variant.dbId}`, { method: "DELETE" });
    }

    updateExperimentLocal(experimentId, (experiment) => {
      const remaining = experiment.variants.filter((variant) => variant.id !== variantId);
      return { ...experiment, variants: remaining };
    });
  };

  // --- GÉNÉRATION (Sauvegarde réelle de la Variante et Version) ---
  const handleGenerateVariant = async (experimentId: string, variantId: string) => {
    const experiment = experiments.find((exp) => exp.id === experimentId);
    if (!experiment) return;
    const variant = experiment.variants.find((item) => item.id === variantId);
    if (!variant) return;

    if (!experiment.selectedModel) return;

    const validationErrors = validateVariant(variant, experiment.texteSource);
    if (validationErrors.length > 0) {
      updateExperimentLocal(experimentId, (current) => ({
        ...current,
        variants: current.variants.map((item) =>
          item.id === variantId ? { ...item, validationErrors, status: item.status === "pending" ? "idle" : item.status } : item,
        ),
      }));
      return;
    }

    updateExperimentLocal(experimentId, (current) => ({
      ...current,
      variants: current.variants.map((item) =>
        item.id === variantId ? { ...item, status: "pending", error: undefined, validationErrors: [] } : item,
      ),
    }));

    try {
      const payload = {
        role: variant.role,
        cible: variant.target,
        tache: variant.task,
        contrainte: variant.constraints,
        format_sortie: variant.outputFormat,
        texte_source: experiment.texteSource,
        temperature: experiment.temperature,
        max_iter: experiment.maxIter,
        experimentation_id: experiment.dbId ?? null,
        // Si dbId est null, le backend créera la variante
        variante_id: variant.dbId ?? null,
        version_name: variant.name || "Draft"
      };

      const endpoint = `${CHAT_PROXY_API_BASE}/${encodeURIComponent(experiment.selectedModel || "")}`;
      
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("Erreur lors de l'appel au modèle");
      const data = await response.json();
      
      const generatedText = (data?.response as string) ?? "";
      const prompt = buildPrompt(variant, experiment.texteSource); 
      const stats: VariantStats = {
        promptLength: prompt.length,
        responseLength: generatedText.length,
        wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
      };

      updateExperimentLocal(experimentId, (current) => ({
        ...current,
        dbId: current.dbId ?? data.experimentation_id,
        variants: current.variants.map((item) =>
          item.id === variantId
            ? {
                ...item,
                status: "success",
                generatedText,
                stats,
                // On met à jour avec les IDs reçus du backend
                dbId: data.variante_id,
                versionId: data.version_id,
                userFeedback: null,
                userComment: ""
              }
            : item,
        ),
      }));
    } catch (error) {
      updateExperimentLocal(experimentId, (current) => ({
        ...current,
        variants: current.variants.map((item) =>
          item.id === variantId
            ? {
                ...item,
                status: "error",
                generatedText: "",
                error: error instanceof Error ? error.message : "Erreur inconnue",
                stats: undefined,
              }
            : item,
        ),
      }));
    }
  };

  // --- FEEDBACK ---
  const handleRateVariant = async (experimentId: string, variantId: string, isLike: boolean | null) => {
    let versionIdToUpdate: number | undefined;

    updateExperimentLocal(experimentId, (exp) => {
      const variant = exp.variants.find((v) => v.id === variantId);
      if (variant) versionIdToUpdate = variant.versionId;
      return {
        ...exp,
        variants: exp.variants.map((v) =>
          v.id === variantId
            ? { ...v, userFeedback: isLike === true ? 'like' : isLike === false ? 'dislike' : null }
            : v
        ),
      };
    });

    if (versionIdToUpdate) {
        fetch(`${API_BASE}/versions/${versionIdToUpdate}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ retour_positif: isLike }),
        }).catch(console.error);
    }
  };

  const handleCommentVariant = async (experimentId: string, variantId: string, comment: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    const variant = exp?.variants.find(v => v.id === variantId);

    // CONTRAINTE : Verif Like/Dislike
    if (variant && variant.userFeedback === null && comment.trim() !== "") {
        alert("Vous devez donner un avis (Like ou Dislike) avant de commenter.");
        return; 
    }

    let versionIdToUpdate = variant?.versionId;
    
    updateExperimentLocal(experimentId, (exp) => {
      return {
        ...exp,
        variants: exp.variants.map((v) =>
          v.id === variantId ? { ...v, userComment: comment } : v
        ),
      };
    });

    if (versionIdToUpdate) {
        fetch(`${API_BASE}/versions/${versionIdToUpdate}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ commentaire: comment }),
        }).catch(console.error);
    }
  };

  // --- UTILS ---
  const handleRenameExperiment = (id: string, newName: string) => {
    updateExperimentLocal(id, (exp) => {
       if(exp.dbId) {
         fetch(`${API_BASE}/experimentations/${exp.dbId}`, {
           method: "PATCH", headers: {"Content-Type": "application/json"},
           body: JSON.stringify({ titre: newName })
         }).catch(console.error);
       }
       return { ...exp, name: newName };
    });
  };
  const handleExperimentTextChange = (experimentId: string, value: string) => {
    updateExperimentLocal(experimentId, (experiment) => {
       if(experiment.dbId) {
         fetch(`${API_BASE}/experimentations/${experiment.dbId}`, {
             method: "PATCH", headers: { "Content-Type": "application/json" },
             body: JSON.stringify({ texte_source: value })
         }).catch(console.error);
       }
       return { ...experiment, texteSource: value };
    });
  };
  const handleSelectModel = (id: string, model: string) => {
      updateExperimentLocal(id, (exp) => {
        if(exp.dbId) {
            fetch(`${API_BASE}/experimentations/${exp.dbId}`, {
            method: "PATCH", headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ nom_modele: model })
            }).catch(console.error);
        }
        return { ...exp, selectedModel: model };
    });
  };
  const handleVariantFieldChange = (experimentId: string, variantId: string, field: VariantEditableField, value: string) => {
    updateExperimentLocal(experimentId, (experiment) => {
      const updatedVariants = experiment.variants.map((variant) => {
        if (variant.id !== variantId) return variant;
        const updated = { ...variant, [field]: value } as typeof variant;
        if (variant.validationErrors.length > 0) {
          return { ...updated, validationErrors: validateVariant(updated, experiment.texteSource) };
        }
        return updated;
      });
      return { ...experiment, variants: updatedVariants };
    });
  };
  const handleToggleExperiment = (experimentId: string) => {
    updateExperimentLocal(experimentId, (experiment) => ({ ...experiment, collapsed: !experiment.collapsed }));
  };
  const handleTemperatureChange = (experimentId: string, value: number) => {
    updateExperimentLocal(experimentId, (experiment) => ({ ...experiment, temperature: value }));
  };
  const handleMaxIterChange = (experimentId: string, value: number) => {
    updateExperimentLocal(experimentId, (experiment) => ({ ...experiment, maxIter: value }));
  };
  const handleToggleVariant = (experimentId: string, variantId: string) => {
    updateExperimentLocal(experimentId, (experiment) => ({
      ...experiment,
      variants: experiment.variants.map((variant) =>
        variant.id === variantId ? { ...variant, collapsed: !variant.collapsed } : variant,
      ),
    }));
  };
  const handleCopy = async (text: string, info: { variantId: string; type: "prompt" | "result" }) => {
    try {
      await navigator.clipboard.writeText(text);
      if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
      setCopiedInfo(info);
      setCopyTimeoutId(window.setTimeout(() => setCopiedInfo(null), 2000));
    } catch (error) { console.error(error); }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100">
      <div className="max-w-screen-2xl mx-auto px-4 py-10 space-y-8">
        <header className="space-y-4">
          <div>
            <p className="text-sm uppercase tracking-widest text-slate-400">Assistant de création d'anecdotes</p>
            <h1 className="text-4xl font-semibold text-white">
              Organisez vos expérimentations et comparez les résultats.
            </h1>
          </div>
          <div className="flex flex-wrap gap-4 items-center">
            <button
              onClick={handleAddExperiment}
              className="px-4 py-2 rounded-xl border border-slate-700 hover:border-slate-500 text-sm font-medium"
            >
              Ajouter une expérimentation
            </button>
          </div>
        </header>

        <div className="space-y-10">
          {experiments.map((experiment, index) => (
            <ExperimentationBlock
              key={experiment.id}
              experiment={experiment}
              index={index}
              modelOptions={modelOptions}
              copiedInfo={copiedInfo}
              onRename={handleRenameExperiment}
              onSelectModel={handleSelectModel}
              onRemoveExperiment={handleRemoveExperiment}
              onToggleExperiment={handleToggleExperiment}
              onTextChange={handleExperimentTextChange}
              onChangeTemperature={handleTemperatureChange}
              onChangeMaxIter={handleMaxIterChange}
              onAddVariant={handleAddVariant}
              onVariantFieldChange={handleVariantFieldChange}
              onGenerateVariant={handleGenerateVariant}
              onDuplicateVariant={handleDuplicateVariant}
              onRemoveVariant={handleRemoveVariant}
              onToggleVariant={handleToggleVariant}
              onCopy={handleCopy}
              onRateVariant={handleRateVariant}
              onCommentVariant={handleCommentVariant}
            />
          ))}
          {experiments.length === 0 && (
              <div className="text-center py-20 text-slate-500">
                  Aucune expérimentation chargée. Cliquez sur "Ajouter une expérimentation".
              </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
