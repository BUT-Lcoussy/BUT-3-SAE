import { useEffect, useState } from "react";
import "./index.css";
import { ExperimentationBlock } from "./components/ExperimentationBlock";
import type { Experimentation } from "./components/experimentationTypes";
import { createExperimentation } from "./components/experimentationTypes";
import { buildPrompt, createVariant, validateVariant, type VariantEditableField, type VariantStats } from "./components/variantTypes";

interface AppProps {
  backendUrl?: string;
}

// const WEBAPP_BACK_URL = (typeof window !== "undefined" && (window as any).WEBAPP_BACK_URL) || "http://localhost:6000";
// const API_BASE = `${WEBAPP_BACK_URL}/api`;
// const PROXY_API_BASE = `${API_BASE}/llmchat`;
// const GETMODELS_PROXY_API_BASE = `${PROXY_API_BASE}/getmodels`;
// const CHAT_PROXY_API_BASE = `${API_BASE}/chat`;

// const MODELS_ENDPOINT = `${LLM_CHAT_BASE_URL}/api/getmodels`;
// const MODELS_ENDPOINT = `${PROXY_API_BASE}/getmodels`;

type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;

export function App({ backendUrl = "http://localhost:6000" }: AppProps) {
  const API_BASE = `${backendUrl}/api`;
  const PROXY_API_BASE = `${API_BASE}/llmchat`;
  const GETMODELS_PROXY_API_BASE = `${PROXY_API_BASE}/getmodels`;
  const CHAT_PROXY_API_BASE = `${API_BASE}/chat`;

  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [experiments, setExperiments] = useState<Experimentation[]>(() => [createExperimentation(1, "")]);
  const [experimentCounter, setExperimentCounter] = useState(1);
  const [copiedInfo, setCopiedInfo] = useState<CopyInfo>(null);
  const [copyTimeoutId, setCopyTimeoutId] = useState<number | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const response = await fetch(GETMODELS_PROXY_API_BASE);
        if (!response.ok) throw new Error("Impossible de récupérer les modèles");
        const payload = await response.json();
        const options: string[] = payload?.available_models ?? [];
        setModelOptions(options);
        setExperiments((prev) =>
          prev.map((experiment) => ({
            ...experiment,
            selectedModel: experiment.selectedModel || options[0] || "",
          })),
        );
      } catch (error) {
        console.error("Erreur lors du chargement des modèles", error);
        const fallback = ["ministral-3:8b", "olmo2:7b", "llama2:7b", "mistral:7b"];
        setModelOptions(fallback);
        setExperiments((prev) =>
          prev.map((experiment) => ({
            ...experiment,
            selectedModel: experiment.selectedModel || fallback[0],
          })),
        );
      }
    };

    fetchModels();
  }, []);

  useEffect(
    () => () => {
      if (copyTimeoutId) {
        window.clearTimeout(copyTimeoutId);
      }
    },
    [copyTimeoutId],
  );

  const updateExperiment = (experimentId: string, updater: (experiment: Experimentation) => Experimentation) => {
    setExperiments((prev) => prev.map((experiment) => (experiment.id === experimentId ? updater(experiment) : experiment)));
  };

  const handleAddExperiment = () => {
    const nextIndex = experimentCounter + 1;
    setExperimentCounter(nextIndex);
    setExperiments((prev) => [...prev, createExperimentation(nextIndex, modelOptions[0] ?? "")]);
  };

  const handleRemoveExperiment = (experimentId: string) => {
    setExperiments((prev) => {
      const filtered = prev.filter((experiment) => experiment.id !== experimentId);
      if (filtered.length === 0) {
        setExperimentCounter(1);
        return [createExperimentation(1, modelOptions[0] ?? "")];
      }
      return filtered;
    });
  };

  const handleExperimentTextChange = (experimentId: string, value: string) => {
    updateExperiment(experimentId, (experiment) => ({ ...experiment, texteSource: value }));
  };

  const handleVariantFieldChange = (
    experimentId: string,
    variantId: string,
    field: VariantEditableField,
    value: string,
  ) => {
    updateExperiment(experimentId, (experiment) => {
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

  const handleAddVariant = (experimentId: string) => {
    updateExperiment(experimentId, (experiment) => {
      const nextIndex = experiment.variantCounter + 1;
      return {
        ...experiment,
        variantCounter: nextIndex,
        variants: [...experiment.variants, createVariant(nextIndex)],
      };
    });
  };

  const handleRemoveVariant = (experimentId: string, variantId: string) => {
    updateExperiment(experimentId, (experiment) => {
      const remaining = experiment.variants.filter((variant) => variant.id !== variantId);
      if (remaining.length === 0) {
        const nextIndex = experiment.variantCounter + 1;
        return {
          ...experiment,
          variantCounter: nextIndex,
          variants: [createVariant(nextIndex)],
        };
      }
      return { ...experiment, variants: remaining };
    });
  };

  const handleDuplicateVariant = (experimentId: string, variantId: string) => {
    const experiment = experiments.find((item) => item.id === experimentId);
    if (!experiment) return;
    const sourceVariant = experiment.variants.find((variant) => variant.id === variantId);
    if (!sourceVariant) return;
    const { id: _unused, ...rest } = sourceVariant;

    updateExperiment(experimentId, (current) => {
      const nextIndex = current.variantCounter + 1;
      return {
        ...current,
        variantCounter: nextIndex,
        variants: [
          ...current.variants,
          createVariant(nextIndex, {
            ...rest,
            name: `${sourceVariant.name} (copie)`,
            collapsed: false,
            status: "idle",
            generatedText: "",
            error: undefined,
            validationErrors: [],
            stats: undefined,
          }),
        ],
      };
    });
  };

  const handleToggleExperiment = (experimentId: string) => {
    updateExperiment(experimentId, (experiment) => ({
      ...experiment,
      collapsed: !experiment.collapsed,
    }));
  };

  const handleTemperatureChange = (experimentId: string, value: number) => {
    updateExperiment(experimentId, (experiment) => ({
      ...experiment,
      temperature: value,
    }));
  };

  const handleMaxIterChange = (experimentId: string, value: number) => {
    updateExperiment(experimentId, (experiment) => ({
      ...experiment,
      maxIter: value,
    }));
  };

  const handleToggleVariant = (experimentId: string, variantId: string) => {
    updateExperiment(experimentId, (experiment) => ({
      ...experiment,
      variants: experiment.variants.map((variant) =>
        variant.id === variantId ? { ...variant, collapsed: !variant.collapsed } : variant,
      ),
    }));
  };

  // const handleGenerateVariant = async (experimentId: string, variantId: string) => {
  //   const experiment = experiments.find((exp) => exp.id === experimentId);
  //   if (!experiment) return;
  //   const variant = experiment.variants.find((item) => item.id === variantId);
  //   if (!variant) return;
  //   if (!experiment.selectedModel) {
  //     updateExperiment(experimentId, (current) => ({
  //       ...current,
  //       variants: current.variants.map((item) =>
  //         item.id === variantId
  //           ? {
  //               ...item,
  //               status: "error",
  //               error: "Sélectionnez un modèle avant de lancer la génération.",
  //             }
  //           : item,
  //       ),
  //     }));
  //     return;
  //   }

  //   const validationErrors = validateVariant(variant, experiment.texteSource);
  //   if (validationErrors.length > 0) {
  //     updateExperiment(experimentId, (current) => ({
  //       ...current,
  //       variants: current.variants.map((item) =>
  //         item.id === variantId
  //           ? { ...item, validationErrors, status: item.status === "pending" ? "idle" : item.status }
  //           : item,
  //       ),
  //     }));
  //     return;
  //   }

  //   const prompt = buildPrompt(variant, experiment.texteSource);

  //   updateExperiment(experimentId, (current) => ({
  //     ...current,
  //     variants: current.variants.map((item) =>
  //       item.id === variantId ? { ...item, status: "pending", error: undefined, validationErrors: [] } : item,
  //     ),
  //   }));

  //   try {
  //     const endpoint = `${CHAT_API_BASE}/${encodeURIComponent(experiment.selectedModel || "")}`;
  //     const response = await fetch(endpoint, {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({
  //         message: prompt,
  //         max_iter: experiment.maxIter,
  //         temperature: experiment.temperature,
  //       }),
  //     });

  //     if (!response.ok) {
  //       throw new Error("Erreur lors de l'appel au modèle");
  //     }

  //     const payload = await response.json();
  //     const generatedText = (payload?.response as string) ?? "";
  //     const stats: VariantStats = {
  //       promptLength: prompt.length,
  //       responseLength: generatedText.length,
  //       wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
  //     };

  //     updateExperiment(experimentId, (current) => ({
  //       ...current,
  //       variants: current.variants.map((item) =>
  //         item.id === variantId ? { ...item, status: "success", generatedText, stats } : item,
  //       ),
  //     }));
  //   } catch (error) {
  //     updateExperiment(experimentId, (current) => ({
  //       ...current,
  //       variants: current.variants.map((item) =>
  //         item.id === variantId
  //           ? {
  //               ...item,
  //               status: "error",
  //               generatedText: "",
  //               error: error instanceof Error ? error.message : "Erreur inconnue",
  //               stats: undefined,
  //             }
  //           : item,
  //       ),
  //     }));
  //   }
  // };

  const handleGenerateVariant = async (experimentId: string, variantId: string) => {
    const experiment = experiments.find((exp) => exp.id === experimentId);
    if (!experiment) return;
    const variant = experiment.variants.find((item) => item.id === variantId);
    if (!variant) return;

    if (!experiment.selectedModel) {
       // ... (gestion d'erreur existante: "Sélectionnez un modèle...")
       return;
    }

    // Validation (existante)
    const validationErrors = validateVariant(variant, experiment.texteSource);
    if (validationErrors.length > 0) {
      // ... (gestion erreurs validation)
      return;
    }

    // Mise à jour état : PENDING
    updateExperiment(experimentId, (current) => ({
      ...current,
      variants: current.variants.map((item) =>
        item.id === variantId ? { ...item, status: "pending", error: undefined, validationErrors: [] } : item,
      ),
    }));

    try {
      // Construction du payload structuré pour le nouveau backend
      const payload = {
        role: variant.role,
        cible: variant.target,       // Mapping frontend (target) -> backend (cible)
        tache: variant.task,         // Mapping frontend (task) -> backend (tache)
        contrainte: variant.constraint, // Mapping frontend (constraint) -> backend (contrainte)
        format_sortie: variant.format,  // Mapping frontend (format) -> backend (format_sortie)
        texte_source: experiment.texteSource,
        temperature: experiment.temperature,
        
        // Envoi des IDs DB s'ils existent déjà (pour lier l'historique)
        experimentation_id: experiment.dbId ?? null,
        variante_id: variant.dbId ?? null,
        version_name: variant.name || "Draft"
      };

      const endpoint = `${CHAT_PROXY_API_BASE}/${encodeURIComponent(experiment.selectedModel || "")}`;
      
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'appel au modèle");
      }

      const data = await response.json();
      
      // Extraction des résultats
      const generatedText = (data?.response as string) ?? "";
      
      // Calcul des stats (inchangé)
      // Note: on pourrait utiliser data.response_time_ms si on voulait l'afficher
      const prompt = buildPrompt(variant, experiment.texteSource); 
      const stats: VariantStats = {
        promptLength: prompt.length,
        responseLength: generatedText.length,
        wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
      };

      // MISE À JOUR DU STATE AVEC LA RÉPONSE ET LES IDS BDD
      updateExperiment(experimentId, (current) => ({
        ...current,
        // On sauvegarde l'ID de l'expérimentation si c'est la première fois qu'on le reçoit
        dbId: current.dbId ?? data.experimentation_id,
        
        variants: current.variants.map((item) =>
          item.id === variantId
            ? {
                ...item,
                status: "success",
                generatedText,
                stats,
                // On sauvegarde l'ID de la variante pour les futurs appels
                dbId: item.dbId ?? data.variante_id, 
                // Optionnel : on pourrait stocker data.version_id si on veut gérer l'historique des versions
              }
            : item,
        ),
      }));

    } catch (error) {
      updateExperiment(experimentId, (current) => ({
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

  const handleCopy = async (text: string, info: { variantId: string; type: "prompt" | "result" }) => {
    try {
      await navigator.clipboard.writeText(text);
      if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
      setCopiedInfo(info);
      const timeout = window.setTimeout(() => setCopiedInfo(null), 2000);
      setCopyTimeoutId(timeout);
    } catch (error) {
      console.error("Erreur lors de la copie", error);
    }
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
              onRename={(id, name) => updateExperiment(id, (exp) => ({ ...exp, name }))}
              onSelectModel={(id, model) => updateExperiment(id, (exp) => ({ ...exp, selectedModel: model }))}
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
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
