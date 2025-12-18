// import { useEffect, useState } from "react";
// import "./index.css";
// import { ExperimentationBlock } from "./components/ExperimentationBlock";
// import type { Experimentation } from "./components/experimentationTypes";
// import { createExperimentation } from "./components/experimentationTypes";
// import { buildPrompt, createVariant, validateVariant, type VariantEditableField, type VariantStats } from "./components/variantTypes";

// interface AppProps {
//   backendUrl?: string;
// }

// type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;

// export function App({ backendUrl = "http://localhost:6000" }: AppProps) {
//   const API_BASE = `${backendUrl}/api`;
//   const PROXY_API_BASE = `${API_BASE}/llmchat`;
//   const GETMODELS_PROXY_API_BASE = `${PROXY_API_BASE}/getmodels`;
//   const CHAT_PROXY_API_BASE = `${API_BASE}/chat`;

//   const [modelOptions, setModelOptions] = useState<string[]>([]);
//   const [experiments, setExperiments] = useState<Experimentation[]>(() => [createExperimentation(1, "")]);
//   const [experimentCounter, setExperimentCounter] = useState(1);
//   const [copiedInfo, setCopiedInfo] = useState<CopyInfo>(null);
//   const [copyTimeoutId, setCopyTimeoutId] = useState<number | null>(null);

//   useEffect(() => {
//     const fetchModels = async () => {
//       try {
//         const response = await fetch(GETMODELS_PROXY_API_BASE);
//         if (!response.ok) throw new Error("Impossible de récupérer les modèles");
//         const payload = await response.json();
//         const options: string[] = payload?.available_models ?? [];
//         setModelOptions(options);
//         setExperiments((prev) =>
//           prev.map((experiment) => ({
//             ...experiment,
//             selectedModel: experiment.selectedModel || options[0] || "",
//           })),
//         );
//       } catch (error) {
//         console.error("Erreur lors du chargement des modèles", error);
//         const fallback = ["ministral-3:8b", "olmo2:7b", "llama2:7b", "mistral:7b"];
//         setModelOptions(fallback);
//         setExperiments((prev) =>
//           prev.map((experiment) => ({
//             ...experiment,
//             selectedModel: experiment.selectedModel || fallback[0],
//           })),
//         );
//       }
//     };

//     fetchModels();
//   }, []);

//   useEffect(
//     () => () => {
//       if (copyTimeoutId) {
//         window.clearTimeout(copyTimeoutId);
//       }
//     },
//     [copyTimeoutId],
//   );

//   const updateExperiment = (experimentId: string, updater: (experiment: Experimentation) => Experimentation) => {
//     setExperiments((prev) => prev.map((experiment) => (experiment.id === experimentId ? updater(experiment) : experiment)));
//   };

//   const handleAddExperiment = () => {
//     const nextIndex = experimentCounter + 1;
//     setExperimentCounter(nextIndex);
//     setExperiments((prev) => [...prev, createExperimentation(nextIndex, modelOptions[0] ?? "")]);
//   };

//   const handleRemoveExperiment = (experimentId: string) => {
//     setExperiments((prev) => {
//       const filtered = prev.filter((experiment) => experiment.id !== experimentId);
//       if (filtered.length === 0) {
//         setExperimentCounter(1);
//         return [createExperimentation(1, modelOptions[0] ?? "")];
//       }
//       return filtered;
//     });
//   };

//   const handleExperimentTextChange = (experimentId: string, value: string) => {
//     updateExperiment(experimentId, (experiment) => ({ ...experiment, texteSource: value }));
//   };

//   const handleVariantFieldChange = (
//     experimentId: string,
//     variantId: string,
//     field: VariantEditableField,
//     value: string,
//   ) => {
//     updateExperiment(experimentId, (experiment) => {
//       const updatedVariants = experiment.variants.map((variant) => {
//         if (variant.id !== variantId) return variant;
//         const updated = { ...variant, [field]: value } as typeof variant;
//         if (variant.validationErrors.length > 0) {
//           return { ...updated, validationErrors: validateVariant(updated, experiment.texteSource) };
//         }
//         return updated;
//       });
//       return { ...experiment, variants: updatedVariants };
//     });
//   };

//   const handleAddVariant = (experimentId: string) => {
//     updateExperiment(experimentId, (experiment) => {
//       const nextIndex = experiment.variantCounter + 1;
//       return {
//         ...experiment,
//         variantCounter: nextIndex,
//         variants: [...experiment.variants, createVariant(nextIndex)],
//       };
//     });
//   };

//   const handleRemoveVariant = (experimentId: string, variantId: string) => {
//     updateExperiment(experimentId, (experiment) => {
//       const remaining = experiment.variants.filter((variant) => variant.id !== variantId);
//       if (remaining.length === 0) {
//         const nextIndex = experiment.variantCounter + 1;
//         return {
//           ...experiment,
//           variantCounter: nextIndex,
//           variants: [createVariant(nextIndex)],
//         };
//       }
//       return { ...experiment, variants: remaining };
//     });
//   };

//   const handleDuplicateVariant = (experimentId: string, variantId: string) => {
//     const experiment = experiments.find((item) => item.id === experimentId);
//     if (!experiment) return;
//     const sourceVariant = experiment.variants.find((variant) => variant.id === variantId);
//     if (!sourceVariant) return;
//     const { id: _unused, ...rest } = sourceVariant;

//     updateExperiment(experimentId, (current) => {
//       const nextIndex = current.variantCounter + 1;
//       return {
//         ...current,
//         variantCounter: nextIndex,
//         variants: [
//           ...current.variants,
//           createVariant(nextIndex, {
//             ...rest,
//             name: `${sourceVariant.name} (copie)`,
//             collapsed: false,
//             status: "idle",
//             generatedText: "",
//             error: undefined,
//             validationErrors: [],
//             stats: undefined,
//           }),
//         ],
//       };
//     });
//   };

//   const handleToggleExperiment = (experimentId: string) => {
//     updateExperiment(experimentId, (experiment) => ({
//       ...experiment,
//       collapsed: !experiment.collapsed,
//     }));
//   };

//   const handleTemperatureChange = (experimentId: string, value: number) => {
//     updateExperiment(experimentId, (experiment) => ({
//       ...experiment,
//       temperature: value,
//     }));
//   };

//   const handleMaxIterChange = (experimentId: string, value: number) => {
//     updateExperiment(experimentId, (experiment) => ({
//       ...experiment,
//       maxIter: value,
//     }));
//   };

//   const handleToggleVariant = (experimentId: string, variantId: string) => {
//     updateExperiment(experimentId, (experiment) => ({
//       ...experiment,
//       variants: experiment.variants.map((variant) =>
//         variant.id === variantId ? { ...variant, collapsed: !variant.collapsed } : variant,
//       ),
//     }));
//   };

//   const handleGenerateVariant = async (experimentId: string, variantId: string) => {
//     const experiment = experiments.find((exp) => exp.id === experimentId);
//     if (!experiment) return;
//     const variant = experiment.variants.find((item) => item.id === variantId);
//     if (!variant) return;

//     if (!experiment.selectedModel) {
//        // ... (gestion d'erreur existante: "Sélectionnez un modèle...")
//        return;
//     }

//     // Validation (existante)
//     const validationErrors = validateVariant(variant, experiment.texteSource);
//     if (validationErrors.length > 0) {
//       // ... (gestion erreurs validation)
//       return;
//     }

//     // Mise à jour état : PENDING
//     updateExperiment(experimentId, (current) => ({
//       ...current,
//       variants: current.variants.map((item) =>
//         item.id === variantId ? { ...item, status: "pending", error: undefined, validationErrors: [] } : item,
//       ),
//     }));

//     try {
//       // Construction du payload structuré pour le nouveau backend
//       const payload = {
//         role: variant.role,
//         cible: variant.target,       // Mapping frontend (target) -> backend (cible)
//         tache: variant.task,         // Mapping frontend (task) -> backend (tache)
//         contrainte: variant.constraint, // Mapping frontend (constraint) -> backend (contrainte)
//         format_sortie: variant.format,  // Mapping frontend (format) -> backend (format_sortie)
//         texte_source: experiment.texteSource,
//         temperature: experiment.temperature,
        
//         // Envoi des IDs DB s'ils existent déjà (pour lier l'historique)
//         experimentation_id: experiment.dbId ?? null,
//         variante_id: variant.dbId ?? null,
//         version_name: variant.name || "Draft"
//       };

//       const endpoint = `${CHAT_PROXY_API_BASE}/${encodeURIComponent(experiment.selectedModel || "")}`;
      
//       const response = await fetch(endpoint, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(payload),
//       });

//       if (!response.ok) {
//         throw new Error("Erreur lors de l'appel au modèle");
//       }

//       const data = await response.json();
      
//       // Extraction des résultats
//       const generatedText = (data?.response as string) ?? "";
      
//       // Calcul des stats (inchangé)
//       // Note: on pourrait utiliser data.response_time_ms si on voulait l'afficher
//       const prompt = buildPrompt(variant, experiment.texteSource); 
//       const stats: VariantStats = {
//         promptLength: prompt.length,
//         responseLength: generatedText.length,
//         wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
//       };

//       updateExperiment(experimentId, (current) => ({
//         ...current,
//         dbId: current.dbId ?? data.experimentation_id,
//         variants: current.variants.map((item) =>
//           item.id === variantId
//             ? {
//                 ...item,
//                 status: "success",
//                 generatedText,
//                 stats,
//                 dbId: item.dbId ?? data.variante_id,
//                 versionId: data.version_id, 
//                 userFeedback: null,
//                 userComment: ""
//                 // -----------------------
//               }
//             : item,
//         ),
//       }));
//     } catch (error) {
//       updateExperiment(experimentId, (current) => ({
//         ...current,
//         variants: current.variants.map((item) =>
//           item.id === variantId
//             ? {
//                 ...item,
//                 status: "error",
//                 generatedText: "",
//                 error: error instanceof Error ? error.message : "Erreur inconnue",
//                 stats: undefined,
//               }
//             : item,
//         ),
//       }));
//     }
//   };

//   const handleCopy = async (text: string, info: { variantId: string; type: "prompt" | "result" }) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
//       setCopiedInfo(info);
//       const timeout = window.setTimeout(() => setCopiedInfo(null), 2000);
//       setCopyTimeoutId(timeout);
//     } catch (error) {
//       console.error("Erreur lors de la copie", error);
//     }
//   };

//   const handleRateVariant = async (experimentId: string, variantId: string, isLike: boolean | null) => {
//     // 1. Mise à jour Optimiste (UI immédiate)
//     let versionIdToUpdate: number | undefined;

//     updateExperiment(experimentId, (exp) => {
//       const variant = exp.variants.find((v) => v.id === variantId);
//       if (variant) versionIdToUpdate = variant.versionId; // On récupère l'ID SQL

//       return {
//         ...exp,
//         variants: exp.variants.map((v) =>
//           v.id === variantId
//             ? { ...v, userFeedback: isLike === true ? 'like' : isLike === false ? 'dislike' : null }
//             : v
//         ),
//       };
//     });

//     // 2. Appel API
//     if (versionIdToUpdate) {
//         try {
//             await fetch(`${API_BASE}/versions/${versionIdToUpdate}`, {
//                 method: "PATCH",
//                 headers: { "Content-Type": "application/json" },
//                 body: JSON.stringify({ 
//                     retour_positif: isLike // true, false ou null
//                 }),
//             });
//         } catch (e) {
//             console.error("Erreur sauvegarde like", e);
//         }
//     }
//   };

//   const handleCommentVariant = async (experimentId: string, variantId: string, comment: string) => {
//      // 1. Mise à jour Optimiste
//     let versionIdToUpdate: number | undefined;
    
//     updateExperiment(experimentId, (exp) => {
//       const variant = exp.variants.find((v) => v.id === variantId);
//       if (variant) versionIdToUpdate = variant.versionId;

//       return {
//         ...exp,
//         variants: exp.variants.map((v) =>
//           v.id === variantId ? { ...v, userComment: comment } : v
//         ),
//       };
//     });

//     // 2. Appel API (On pourrait mettre un debounce ici pour éviter trop d'appels)
//     if (versionIdToUpdate) {
//          try {
//             await fetch(`${API_BASE}/versions/${versionIdToUpdate}`, {
//                 method: "PATCH",
//                 headers: { "Content-Type": "application/json" },
//                 body: JSON.stringify({ 
//                     commentaire: comment
//                 }),
//             });
//         } catch (e) {
//             console.error("Erreur sauvegarde commentaire", e);
//         }
//     }
//   };

//   return (
//     <div className="min-h-screen w-full bg-slate-950 text-slate-100">
//       <div className="max-w-screen-2xl mx-auto px-4 py-10 space-y-8">
//         <header className="space-y-4">
//           <div>
//             <p className="text-sm uppercase tracking-widest text-slate-400">Assistant de création d'anecdotes</p>
//             <h1 className="text-4xl font-semibold text-white">
//               Organisez vos expérimentations et comparez les résultats.
//             </h1>
//           </div>
//           <div className="flex flex-wrap gap-4 items-center">
//             <button
//               onClick={handleAddExperiment}
//               className="px-4 py-2 rounded-xl border border-slate-700 hover:border-slate-500 text-sm font-medium"
//             >
//               Ajouter une expérimentation
//             </button>
//           </div>
//         </header>

//         <div className="space-y-10">
//           {experiments.map((experiment, index) => (
//             <ExperimentationBlock
//               key={experiment.id}
//               experiment={experiment}
//               index={index}
//               modelOptions={modelOptions}
//               copiedInfo={copiedInfo}
//               onRename={(id, name) => updateExperiment(id, (exp) => ({ ...exp, name }))}
//               onSelectModel={(id, model) => updateExperiment(id, (exp) => ({ ...exp, selectedModel: model }))}
//               onRemoveExperiment={handleRemoveExperiment}
//               onToggleExperiment={handleToggleExperiment}
//               onTextChange={handleExperimentTextChange}
//               onChangeTemperature={handleTemperatureChange}
//               onChangeMaxIter={handleMaxIterChange}
//               onAddVariant={handleAddVariant}
//               onVariantFieldChange={handleVariantFieldChange}
//               onGenerateVariant={handleGenerateVariant}
//               onDuplicateVariant={handleDuplicateVariant}
//               onRemoveVariant={handleRemoveVariant}
//               onToggleVariant={handleToggleVariant}
//               onCopy={handleCopy}
//               onRateVariant={handleRateVariant}
//               onCommentVariant={handleCommentVariant}
//             />
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

// export default App;

import { useEffect, useState } from "react";
import "./index.css";
import { ExperimentationBlock } from "./components/ExperimentationBlock";
import type { Experimentation } from "./components/experimentationTypes";
import { createExperimentation } from "./components/experimentationTypes";
import { buildPrompt, createVariant, validateVariant, type VariantEditableField, type VariantStats } from "./components/variantTypes";

interface AppProps {
  backendUrl?: string;
}

type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;

export function App({ backendUrl = "http://localhost:6000" }: AppProps) {
  const API_BASE = `${backendUrl}/api`;
  const PROXY_API_BASE = `${API_BASE}/llmchat`;
  const GETMODELS_PROXY_API_BASE = `${PROXY_API_BASE}/getmodels`;
  const CHAT_PROXY_API_BASE = `${API_BASE}/chat`;

  const [modelOptions, setModelOptions] = useState<string[]>([]);
  const [experiments, setExperiments] = useState<Experimentation[]>([]);
  const [copiedInfo, setCopiedInfo] = useState<CopyInfo>(null);
  const [copyTimeoutId, setCopyTimeoutId] = useState<number | null>(null);

  // --- 1. Chargement Initial (Modèles + Données BDD) ---
  useEffect(() => {
    const initData = async () => {
      // A. Modèles
      try {
        const response = await fetch(GETMODELS_PROXY_API_BASE);
        if (response.ok) {
           const payload = await response.json();
           setModelOptions(payload?.available_models ?? []);
        }
      } catch (error) {
        console.error("Erreur modèles", error);
        setModelOptions(["mistral:7b", "gemma:2b"]);
      }

      // B. Expérimentations existantes
      try {
        const resExps = await fetch(`${API_BASE}/experimentations`);
        if (resExps.ok) {
          const dbExps = await resExps.json();
          if (Array.isArray(dbExps) && dbExps.length > 0) {            // Mapping: On transforme les données DB en état Frontend
            const mappedExps = dbExps.map((d: any) => ({
              id: d.id.toString(), // ID Front aligné sur ID DB
              dbId: d.id,
              name: d.titre,
              texteSource: d.texte_source || "",
              selectedModel: d.nom_modele,
              variants: (d.variantes || []).map((v: any) => {
                // On récupère la DERNIÈRE version pour restaurer l'état du formulaire
                const lastVer = v.versions && v.versions.length > 0 
                  ? v.versions[v.versions.length - 1] 
                  : null;

                return {
                  id: v.id.toString(),
                  dbId: v.id,
                  versionId: lastVer?.id,
                  name: `Variante ${v.id}`,
                  // Restauration des champs
                  role: lastVer?.role || "",
                  target: lastVer?.cible || "",
                  task: lastVer?.tache || "",
                  constraint: lastVer?.contrainte || "",
                  format: lastVer?.format_sortie || "",
                  // Restauration résultat
                  status: lastVer ? "success" : "idle",
                  generatedText: lastVer?.reponse || "",
                  userFeedback: lastVer?.retour_positif === true ? 'like' : lastVer?.retour_positif === false ? 'dislike' : null,
                  userComment: lastVer?.commentaire || "",
                  collapsed: false,
                  validationErrors: []
                };
              }),
              variantCounter: d.variantes.length,
              collapsed: false,
              temperature: 0.7,
              maxIter: 1
            }));
            setExperiments(mappedExps);
          } else {
             // Si vide, on laisse vide pour inviter à créer
             setExperiments([]);
          }
        }
      } catch (e) { console.error("Erreur chargement expérimentations", e); }
    };
    initData();
  }, [API_BASE, GETMODELS_PROXY_API_BASE]);

  // Timeout copie
  useEffect(() => () => {
      if (copyTimeoutId) window.clearTimeout(copyTimeoutId);
    }, [copyTimeoutId]);

  // Helper de mise à jour locale
  const updateExperimentLocal = (experimentId: string, updater: (experiment: Experimentation) => Experimentation) => {
    setExperiments((prev) => prev.map((experiment) => (experiment.id === experimentId ? updater(experiment) : experiment)));
  };

  // --- 2. Actions Expérimentations (CRUD) ---

  const handleAddExperiment = async () => {
    try {
        // 1. Appel API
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
        
        // 2. Mise à jour State avec les IDs de la BDD
        const newLocalExp: Experimentation = {
            id: newExpDb.id.toString(),
            dbId: newExpDb.id,
            name: newExpDb.titre,
            texteSource: "",
            selectedModel: newExpDb.nom_modele,
            // La DB crée une variante par défaut
            variants: newExpDb.variantes.map((v: any) => ({
                 id: v.id.toString(),
                 dbId: v.id,
                 name: "Variante 1",
                 role: "", target: "", task: "", constraint: "", format: "",
                 status: "idle", validationErrors: [], collapsed: false
            })),
            variantCounter: 1,
            collapsed: false,
            temperature: 0.7,
            maxIter: 1
        };
        setExperiments(prev => [...prev, newLocalExp]);
    } catch (e) { console.error(e); }
  };

  const handleRemoveExperiment = async (experimentId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    if (exp?.dbId) {
       await fetch(`${API_BASE}/experimentations/${exp.dbId}`, { method: "DELETE" });
    }
    setExperiments((prev) => prev.filter((experiment) => experiment.id !== experimentId));
  };

  // Modification Titre (Renommage)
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

  // Modification Texte Source
  const handleExperimentTextChange = (experimentId: string, value: string) => {
    updateExperimentLocal(experimentId, (experiment) => {
       if(experiment.dbId) {
         // (Optionnel: ajouter debounce ici pour éviter trop d'appels)
         fetch(`${API_BASE}/experimentations/${experiment.dbId}`, {
             method: "PATCH", headers: { "Content-Type": "application/json" },
             body: JSON.stringify({ texte_source: value })
         }).catch(console.error);
       }
       return { ...experiment, texteSource: value };
    });
  };

  // Modification Modèle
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

  // --- 3. Actions Variantes (CRUD) ---

  const handleAddVariant = async (experimentId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    if (!exp) return;

    try {
        // 1. Création BDD
        const res = await fetch(`${API_BASE}/variantes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                experimentation_id: exp.dbId,
                nom_modele: exp.selectedModel
            })
        });
        const newVarDb = await res.json();

        // 2. Mise à jour UI
        updateExperimentLocal(experimentId, (experiment) => {
            const nextIndex = experiment.variantCounter + 1;
            const newVariant = createVariant(nextIndex);
            newVariant.dbId = newVarDb.id; 
            newVariant.id = newVarDb.id.toString(); 
            
            return {
                ...experiment,
                variantCounter: nextIndex,
                variants: [...experiment.variants, newVariant],
            };
        });
    } catch (e) { console.error(e); }
  };

  const handleRemoveVariant = async (experimentId: string, variantId: string) => {
    const exp = experiments.find(e => e.id === experimentId);
    const variant = exp?.variants.find(v => v.id === variantId);
    
    if (variant?.dbId) {
        await fetch(`${API_BASE}/variantes/${variant.dbId}`, { method: "DELETE" });
    }

    updateExperimentLocal(experimentId, (experiment) => {
      const remaining = experiment.variants.filter((variant) => variant.id !== variantId);
      return { ...experiment, variants: remaining };
    });
  };

  const handleDuplicateVariant = (experimentId: string, variantId: string) => {
    // Dupliquer = Créer une nouvelle variante en DB + Copier les champs localement
    const experiment = experiments.find((item) => item.id === experimentId);
    if (!experiment) return;
    const sourceVariant = experiment.variants.find((variant) => variant.id === variantId);
    if (!sourceVariant) return;
    
    // On utilise la logique d'ajout standard, puis on mettra à jour les champs
    // Note: Pour faire propre, il faudrait chainé addVariant puis updateVariantLocal.
    // Ici on fait une version simplifiée qui recrée la variante manuellement pour copier les champs
    
    // 1. Appel API Création
    fetch(`${API_BASE}/variantes`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experimentation_id: experiment.dbId, nom_modele: experiment.selectedModel })
    }).then(r => r.json()).then(newVarDb => {
        updateExperimentLocal(experimentId, (current) => {
            const nextIndex = current.variantCounter + 1;
            const { id: _unused, dbId: _unusedDb, versionId: _unusedVer, ...rest } = sourceVariant;
            
            return {
              ...current,
              variantCounter: nextIndex,
              variants: [
                ...current.variants,
                createVariant(nextIndex, {
                  ...rest,
                  id: newVarDb.id.toString(), // ID DB
                  dbId: newVarDb.id,          // ID DB
                  name: `${sourceVariant.name} (copie)`,
                  collapsed: false,
                  status: "idle",
                  generatedText: "",
                  error: undefined,
                  validationErrors: [],
                  stats: undefined,
                  userFeedback: null,
                  userComment: ""
                }),
              ],
            };
        });
    });
  };

  // --- 4. Modification Locale des Champs (Formulaire) ---
  const handleVariantFieldChange = (
    experimentId: string,
    variantId: string,
    field: VariantEditableField,
    value: string,
  ) => {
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

  // --- 5. Génération (Création de Version) ---
  const handleGenerateVariant = async (experimentId: string, variantId: string) => {
    const experiment = experiments.find((exp) => exp.id === experimentId);
    if (!experiment) return;
    const variant = experiment.variants.find((item) => item.id === variantId);
    if (!variant) return;

    if (!experiment.selectedModel) return;

    // Validation
    const validationErrors = validateVariant(variant, experiment.texteSource);
    if (validationErrors.length > 0) {
      updateExperimentLocal(experimentId, (current) => ({
        ...current,
        variants: current.variants.map((item) =>
          item.id === variantId
            ? { ...item, validationErrors, status: item.status === "pending" ? "idle" : item.status }
            : item,
        ),
      }));
      return;
    }

    // Pending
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
        contrainte: variant.constraint,
        format_sortie: variant.format,
        texte_source: experiment.texteSource,
        temperature: experiment.temperature,
        max_iter: experiment.maxIter,
        // IDs pour lier à la BDD
        experimentation_id: experiment.dbId ?? null,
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
        // On récupère l'ID Exp si c'était la première fois (cas rare maintenant qu'on crée au début)
        dbId: current.dbId ?? data.experimentation_id,
        variants: current.variants.map((item) =>
          item.id === variantId
            ? {
                ...item,
                status: "success",
                generatedText,
                stats,
                dbId: item.dbId ?? data.variante_id,
                versionId: data.version_id, // C'est la nouvelle version active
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

  // --- 6. Feedback (Version) ---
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
    let versionIdToUpdate: number | undefined;
    
    updateExperimentLocal(experimentId, (exp) => {
      const variant = exp.variants.find((v) => v.id === variantId);
      if (variant) versionIdToUpdate = variant.versionId;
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

  // Handlers UI Simples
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
              // Actions passées aux composants enfants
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