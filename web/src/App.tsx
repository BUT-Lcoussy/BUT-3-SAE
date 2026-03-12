import { useEffect, useState } from "react";
import "./index.css";
import { ExperimentationBlock } from "./components/ExperimentationBlock";
import type { Experimentation } from "./components/experimentationTypes";
import {
  buildPrompt,
  createVariant,
  validateVariant,
  DEFAULT_CONSTRAINTS,
  DEFAULT_FORMAT,
  type VariantEditableField,
  type VariantStats,
  type VariantAnnotation,
  type VariantScores,
} from "./components/variantTypes";
import { getApiUrls } from './utils/constant';

interface AppProps {
  backendUrl?: string;
}

type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;
const FIXED_MAX_ITER = 2;

export function App({ backendUrl = "http://localhost:6000" }: AppProps) {
  const API_BASE = `${backendUrl}/api`;
  const { GETMODELS_PROXY_API_BASE, CHAT_PROXY_API_BASE } = getApiUrls(backendUrl);

  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [experiments, setExperiments] = useState<Experimentation[]>([]);
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(null);
  const [copiedInfo, setCopiedInfo] = useState<CopyInfo>(null);
  const [copyTimeoutId, setCopyTimeoutId] = useState<number | null>(null);

  useEffect(() => {
    const initData = async () => {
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

      try {
        const resExps = await fetch(`${API_BASE}/experimentations`);
        if (resExps.ok) {
          const dbExps = await resExps.json();
          if (Array.isArray(dbExps) && dbExps.length > 0) {            
            const mappedExps = dbExps.map((d: any) => {
              const variantList = (d.variantes || []).map((v: any) => {
                const iterations = v.iterations || [];
                const lastIter = iterations.length > 0 ? iterations[iterations.length - 1] : null;
                return {
                  id: v.id.toString(),
                  dbId: v.id,
                  iterationId: lastIter?.id,
                  name: lastIter?.nom || `Variante ${v.id}`,
                  role: lastIter?.role || "",
                  target: lastIter?.cible || "",
                  task: lastIter?.tache || "",
                  constraints: lastIter?.contrainte || DEFAULT_CONSTRAINTS,
                  outputFormat: lastIter?.format_sortie || DEFAULT_FORMAT,
                  status: lastIter ? "success" : "idle",
                  generatedText: lastIter?.reponse || "",
                  userFeedback: lastIter?.retour_positif === true ? "like" : lastIter?.retour_positif === false ? "dislike" : null,
                  userComment: lastIter?.commentaire || "",
                  collapsed: false,
                  validated: Boolean(lastIter?.lock),
                  validationErrors: [],
                  annotations: [], 
                  scores: lastIter?.scores && Object.keys(lastIter?.scores).length > 0 
                  ? lastIter.scores 
                  : {
                      role: null,
                      target: null,
                      task: null,
                      constraints: null,
                      outputFormat: null,
                    },
                  locked: Boolean(lastIter),
                };
              });
              return {
                id: d.id.toString(),
                dbId: d.id,
                name: d.titre,
                texteSource: d.texte_source || "",
                selectedModel: d.nom_modele,
                variants: variantList,
                variantCounter: variantList.length,
                collapsed: false,
                temperature: 0.7,
                maxIter: FIXED_MAX_ITER,
                sourceLocked: variantList.some((variant: any) => variant.locked),
              };
            });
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

  const handleAddExperiment = async () => {
    try {
        const res = await fetch(`${API_BASE}/experimentations`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                titre: `Expérimentation ${experiments.length + 1}`,
                nom_modele: modelOptions[0] || "mistral:7b",
                texte_source: ""
            })
        });
        if(!res.ok) throw new Error("Erreur création");
        const newExpDb = await res.json();
        
        const localVariant = createVariant(1);

        const newLocalExp: Experimentation = {
            id: newExpDb.id.toString(),
            dbId: newExpDb.id,
            name: newExpDb.titre,
            texteSource: "",
            sourceLocked: false,
            selectedModel: newExpDb.nom_modele,
            variants: [localVariant],
            variantCounter: 1,
            collapsed: false,
            temperature: 0.7,
            maxIter: FIXED_MAX_ITER
        };
        setExperiments(prev => [...prev, newLocalExp]);
        setSelectedExperimentId(newLocalExp.id);
    } catch (e) { console.error(e); }
  };

  const handleRemoveExperiment = async (experimentId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    if (exp?.dbId) {
       await fetch(`${API_BASE}/experimentations/${exp.dbId}`, { method: "DELETE" }).catch(console.error);
    }
    setExperiments((prev) => prev.filter((experiment) => experiment.id !== experimentId));
  };

  const handleAddVariant = async (experimentId: string) => {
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
    const experiment = experiments.find((item) => item.id === experimentId);
    if (!experiment) return;
    const sourceVariant = experiment.variants.find((variant) => variant.id === variantId);
    if (!sourceVariant) return;
    
    updateExperimentLocal(experimentId, (current) => {
      const nextIndex = current.variantCounter + 1;
      return {
        ...current,
        variantCounter: nextIndex,
        variants: [
          ...current.variants,
          createVariant(nextIndex, {
            role: sourceVariant.role,
            target: sourceVariant.target,
            task: sourceVariant.task,
            constraints: sourceVariant.constraints,
            outputFormat: sourceVariant.outputFormat,
            name: `${sourceVariant.name} (copie)`,
            status: "idle",
            generatedText: "",
            error: undefined,
            stats: undefined,
            userFeedback: null,
            userComment: "",
            validated: false,
            annotations: [],
            scores: {
              role: null,
              target: null,
              task: null,
              constraints: null,
              outputFormat: null,
            },
            locked: false,
          }),
        ],
      };
    });
  };

  const handleRemoveVariant = async (experimentId: string, variantId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    const variant = exp?.variants.find(v => v.id === variantId);
    
    if (variant?.dbId) {
        await fetch(`${API_BASE}/variantes/${variant.dbId}`, { method: "DELETE" }).catch(console.error);
    }

    updateExperimentLocal(experimentId, (experiment) => {
      const remaining = experiment.variants.filter((variant) => variant.id !== variantId);
      return { ...experiment, variants: remaining };
    });
  };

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
        variante_id: variant.dbId ?? null,
        iteration_name: variant.name || "Draft"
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
      
      const paragraphs = generatedText.split(/\n+/).map((p: string) => p.trim()).filter(Boolean);
      const stats: VariantStats = {
        promptLength: prompt.length,
        responseLength: generatedText.length,
        wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
        messageCompliance: paragraphs.every((p) => p.length <= 160),
      };

      updateExperimentLocal(experimentId, (current) => ({
        ...current,
        sourceLocked: true,
        dbId: current.dbId ?? data.experimentation_id,
        variants: current.variants.map((item) =>
          item.id === variantId
            ? {
                ...item,
                status: "success",
                generatedText,
                stats,
                locked: true,
                dbId: data.variante_id,
                iterationId: data.iteration_id,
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

  const handleRateVariant = async (experimentId: string, variantId: string, isLike: boolean | null) => {
    let iterationIdToUpdate: number | undefined;

    updateExperimentLocal(experimentId, (exp) => {
      const variant = exp.variants.find((v) => v.id === variantId);
      if (variant) iterationIdToUpdate = variant.iterationId;
      return {
        ...exp,
        variants: exp.variants.map((v) =>
          v.id === variantId
            ? { ...v, userFeedback: isLike === true ? 'like' : isLike === false ? 'dislike' : null }
            : v
        ),
      };
    });

    if (iterationIdToUpdate) {
      fetch(`${API_BASE}/iterations/${iterationIdToUpdate}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ retour_positif: isLike }),
      }).catch(console.error);
    }
  };

  const handleCommentVariant = async (experimentId: string, variantId: string, comment: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    const variant = exp?.variants.find(v => v.id === variantId);

    let iterationIdToUpdate = variant?.iterationId;
    
    updateExperimentLocal(experimentId, (exp) => {
      return {
        ...exp,
        variants: exp.variants.map((v) =>
          v.id === variantId ? { ...v, userComment: comment } : v
        ),
      };
    });

    if (iterationIdToUpdate) {
      fetch(`${API_BASE}/iterations/${iterationIdToUpdate}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentaire: comment }),
      }).catch(console.error);
    }
  };

  const handleAddAnnotation = (experimentId: string, variantId: string, annotation: VariantAnnotation) => {
    updateExperimentLocal(experimentId, (experiment) => ({
      ...experiment,
      variants: experiment.variants.map((variant) =>
        variant.id === variantId ? { ...variant, annotations: [...(variant.annotations ?? []), annotation] } : variant,
      ),
    }));
  };

  const handleScoreVariant = (
    experimentId: string,
    variantId: string,
    field: keyof VariantScores,
    value: number | null,
  ) => {
    let iterationIdToUpdate: number | undefined;
    let updatedScores: VariantScores | undefined;

    updateExperimentLocal(experimentId, (experiment) => {
      const variant = experiment.variants.find((v) => v.id === variantId);
      
      if (variant) {
        iterationIdToUpdate = variant.iterationId;
        updatedScores = { ...variant.scores, [field]: value };
      }

      return {
        ...experiment,
        variants: experiment.variants.map((v) =>
          v.id === variantId && updatedScores ? { ...v, scores: updatedScores } : v,
        ),
      };
    });

    if (iterationIdToUpdate && updatedScores) {
      fetch(`${API_BASE}/iterations/${iterationIdToUpdate}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scores: updatedScores }),
      }).catch((error) => console.error("Erreur lors de la sauvegarde du score :", error));
    }
  };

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
       if (experiment.sourceLocked) {
         return experiment;
       }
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

  const LOCKED_FIELDS: VariantEditableField[] = ["role", "target", "task", "constraints", "outputFormat"];

  const handleVariantFieldChange = (experimentId: string, variantId: string, field: VariantEditableField, value: string) => {
    updateExperimentLocal(experimentId, (experiment) => {
      const updatedVariants = experiment.variants.map((variant) => {
        if (variant.id !== variantId) return variant;
        if (variant.locked && LOCKED_FIELDS.includes(field)) return variant;
        
        const updated = { ...variant, [field]: value } as typeof variant;
        if (field === "name" && variant.iterationId) {
          fetch(`${API_BASE}/iterations/${variant.iterationId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nom: value })
          }).catch(console.error);
        }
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
    updateExperimentLocal(experimentId, (experiment) => ({ ...experiment, maxIter: FIXED_MAX_ITER }));
  };

  const handleToggleVariant = (experimentId: string, variantId: string) => {
    updateExperimentLocal(experimentId, (experiment) => ({
      ...experiment,
      variants: experiment.variants.map((variant) =>
        variant.id === variantId ? { ...variant, collapsed: !variant.collapsed } : variant,
      ),
    }));
  };

  const handleToggleVariantValidation = (experimentId: string, variantId: string) => {
    let iterationIdToUpdate: number | undefined;
    let newValidationState = false;

    updateExperimentLocal(experimentId, (experiment) => {
      const variant = experiment.variants.find((v) => v.id === variantId);
      if (variant) {
        iterationIdToUpdate = variant.iterationId;
        newValidationState = !variant.validated;
      }

      return {
        ...experiment,
        variants: experiment.variants.map((v) =>
          v.id === variantId ? { ...v, validated: newValidationState } : v,
        ),
      };
    });

    if (iterationIdToUpdate) {
      fetch(`${API_BASE}/iterations/${iterationIdToUpdate}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lock: newValidationState }), 
      }).catch((error) => console.error("Erreur lors de la validation :", error));
    }
  };

  const handleCopy = async (text: string, info: { variantId: string; type: "prompt" | "result" }) => {
    try {
      await navigator.clipboard.writeText(text);
      if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
      setCopiedInfo(info);
      setCopyTimeoutId(window.setTimeout(() => setCopiedInfo(null), 2000));
    } catch (error) { console.error(error); }
  };

  const handleShareVariant = async (experimentId: string, variantId: string): Promise<string> => {
    const experiment = experiments.find(e => e.id === experimentId);
    if (!experiment) throw new Error("Expérimentation introuvable");
    
    const variant = experiment.variants.find(v => v.id === variantId);
    if (!variant) throw new Error("Variante introuvable");
    if (!variant.validated) throw new Error("La variante doit être validée avant de pouvoir être partagée");

    const payload = {
      experiment: experiment,
      variant: variant // Les données générées, scores, contraintes, etc.
    };
    console.log(payload)

    const res = await fetch(`${API_BASE}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variante_data: payload })
    });

    if (!res.ok) {
      const errorDetails = await res.json();
      console.error("Détails de l'erreur FastAPI :", errorDetails);
      throw new Error("Erreur lors de la création du lien magique");
    }

    const data = await res.json();
    return data.url; // Renvoie l'URL au VariantCard pour qu'il l'affiche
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
              onAddVariant={handleAddVariant}
              onVariantFieldChange={handleVariantFieldChange}
              onGenerateVariant={handleGenerateVariant}
              onDuplicateVariant={handleDuplicateVariant}
              onRemoveVariant={handleRemoveVariant}
              onToggleVariant={handleToggleVariant}
              onToggleVariantValidation={handleToggleVariantValidation}
              onCopy={handleCopy}
              onRateVariant={handleRateVariant}
              onCommentVariant={handleCommentVariant}
              onAddAnnotation={handleAddAnnotation}
              onScoreVariant={handleScoreVariant}
              onShareVariant={handleShareVariant}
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
