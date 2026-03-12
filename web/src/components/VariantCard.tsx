// import { useMemo, useRef, useState } from "react";
// import type { Variant, VariantAnnotation, VariantEditableField, VariantScores } from "./variantTypes";
// import { TARGET_OPTIONS } from "./variantTypes";

// interface VariantCardProps {
//   variant: Variant;
//   promptText: string;
//   canGenerate: boolean;
//   copiedInfo: { variantId: string; type: "prompt" | "result" } | null;
//   onFieldChange: (variantId: string, field: VariantEditableField, value: string) => void;
//   onGenerate: (variantId: string) => void;
//   onDuplicate: (variantId: string) => void;
//   onRemove: (variantId: string) => void;
//   onToggleCollapse: (variantId: string) => void;
//   onCopy: (text: string, info: { variantId: string; type: "prompt" | "result" }) => void | Promise<void>;
//   onRate: (isLike: boolean | null) => void;
//   onComment: (comment: string) => void;
//   onAddAnnotation: (variantId: string, annotation: VariantAnnotation) => void;
//   onScoreChange: (variantId: string, field: keyof VariantScores, value: number | null) => void;
//   onShare: (variantId: string) => Promise<string>;
// }

// export function VariantCard({
//   variant,
//   promptText,
//   canGenerate,
//   copiedInfo,
//   onFieldChange,
//   onGenerate,
//   onDuplicate,
//   onRemove,
//   onToggleCollapse,
//   onCopy,
//   onRate,
//   onComment,
//   onAddAnnotation,
//   onScoreChange,
//   onShare,
// }: VariantCardProps) {
//   const copiedPrompt = copiedInfo?.variantId === variant.id && copiedInfo.type === "prompt";
//   const copiedResult = copiedInfo?.variantId === variant.id && copiedInfo.type === "result";
//   const [feedbackType, setFeedbackType] = useState<"like" | "dislike" | null>(null);
//   const [feedbackComment, setFeedbackComment] = useState("");
//   const [showCommentInput, setShowCommentInput] = useState<"like" | "dislike" | null>(null);
//   const [pendingSelection, setPendingSelection] = useState<{ start: number; end: number; text: string } | null>(null);
//   const [pendingAnnotation, setPendingAnnotation] = useState<{ sentiment: "like" | "dislike" | null; comment: string }>({
//     sentiment: null,
//     comment: "",
//   });
  
//   const textRef = useRef<HTMLDivElement>(null);

//   const [isSharing, setIsSharing] = useState(false);
//   const [shareUrl, setShareUrl] = useState<string | null>(null);
//   const [copiedShareLink, setCopiedShareLink] = useState(false);

//   const handleShareClick = async () => {
//     setIsSharing(true);
//     try {
//       const url = await onShare(variant.id);
//       setShareUrl(url);
//       await navigator.clipboard.writeText(url);
//       setCopiedShareLink(true);
//       setTimeout(() => setCopiedShareLink(false), 3000);
//     } catch (error) {
//       console.error("Erreur lors du partage", error);
//       alert("Erreur lors de la génération du lien.");
//     } finally {
//       setIsSharing(false);
//     }
//   };

//   const handleFeedbackClick = (type: "like" | "dislike") => {
//     setFeedbackType(type);
//     setShowCommentInput(type);
//     if (type === "like") {
//       setFeedbackComment("");
//     }
//   };

//   const handleValidateFeedback = () => {
//     if (feedbackType === "dislike" && !feedbackComment.trim()) {
//       alert("Merci d'expliquer pourquoi cette anecdote ne vous plaît pas avant de valider.");
//       return;
//     }
//     setShowCommentInput(null);
//   };

//   const wordCount = variant.stats?.wordCount ?? 0;
//   const charCount = variant.stats?.responseLength ?? 0;
//   const complianceOk = wordCount >= 80 && wordCount <= 150;
//   const messageComplianceOk = variant.stats?.messageCompliance ?? false;
//   const annotations = variant.annotations ?? [];
//   const scoreConfig: Array<{ key: keyof VariantScores; label: string }> = [
//     { key: "role", label: "Rôle" },
//     { key: "target", label: "Cible" },
//     { key: "task", label: "Tâche" },
//     { key: "constraints", label: "Contraintes" },
//     { key: "outputFormat", label: "Format de sortie" },
//   ];
//   const scoreOptions = [1, 2, 3, 4, 5];
//   const scoresComplete = scoreConfig.every((item) => variant.scores[item.key] != null);
//   const handleScoreClick = (field: keyof VariantScores, value: number) => {
//     const currentValue = variant.scores[field];
//     const nextValue = currentValue === value ? null : value;
//     onScoreChange(variant.id, field, nextValue);
//   };

//   const highlightedSegments = useMemo(() => {
//     const text = variant.generatedText ?? "";
//     if (!text || annotations.length === 0) {
//       return [{ text, highlight: false }];
//     }
//     const sorted = [...annotations].sort((a, b) => a.start - b.start);
//     const segments: Array<{ text: string; highlight: boolean; sentiment?: "like" | "dislike" }> = [];
//     let cursor = 0;
//     sorted.forEach((ann) => {
//       const clampedStart = Math.max(0, Math.min(text.length, ann.start));
//       const clampedEnd = Math.max(clampedStart, Math.min(text.length, ann.end));
//       if (cursor < clampedStart) {
//         segments.push({ text: text.slice(cursor, clampedStart), highlight: false });
//       }
//       segments.push({
//         text: text.slice(clampedStart, clampedEnd),
//         highlight: true,
//         sentiment: ann.sentiment,
//       });
//       cursor = clampedEnd;
//     });
//     if (cursor < text.length) {
//       segments.push({ text: text.slice(cursor), highlight: false });
//     }
//     return segments;
//   }, [annotations, variant.generatedText]);

//   const handleTextSelection = () => {
//     if (!textRef.current) return;
//     const selection = window.getSelection();
//     if (!selection || selection.isCollapsed) return;
//     const selectedText = selection.toString();
//     if (!selectedText.trim()) return;
//     const range = selection.getRangeAt(0);
//     if (!textRef.current.contains(range.commonAncestorContainer)) return;
//     const preRange = range.cloneRange();
//     preRange.selectNodeContents(textRef.current);
//     preRange.setEnd(range.startContainer, range.startOffset);
//     const start = preRange.toString().length;
//     const end = start + selectedText.length;
//     setPendingSelection({ start, end, text: selectedText });
//     setPendingAnnotation({ sentiment: null, comment: "" });
//     window.getSelection()?.removeAllRanges();
//   };

//   const submitAnnotation = () => {
//     if (!pendingSelection || !pendingAnnotation.sentiment) {
//       alert("Sélectionnez un extrait et choisissez une appréciation.");
//       return;
//     }
//     onAddAnnotation(variant.id, {
//       id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
//       start: pendingSelection.start,
//       end: pendingSelection.end,
//       text: pendingSelection.text,
//       sentiment: pendingAnnotation.sentiment,
//       comment: pendingAnnotation.comment.trim(),
//     });
//     setPendingSelection(null);
//     setPendingAnnotation({ sentiment: null, comment: "" });
//   };

//   const statusLabel: Record<Variant["status"], string> = {
//     idle: "En attente",
//     pending: "Génération en cours",
//     success: "Généré",
//     error: "Erreur",
//   };

//   const statusStyle: Record<Variant["status"], string> = {
//     idle: "border-slate-600 text-slate-200 bg-slate-800/60",
//     pending: "border-blue-400 text-blue-200 bg-blue-500/10",
//     success: "border-emerald-400 text-emerald-200 bg-emerald-500/10",
//     error: "border-amber-400 text-amber-200 bg-amber-500/10",
//   };

//   const rawGeneratedText = (variant.generatedText ?? "").trim();
//   const generatedSnippet = rawGeneratedText.slice(0, 280);
//   const scoredParameters = scoreConfig.filter((item) => variant.scores[item.key] != null);

//   return (
//     <article className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-slate-950/30 flex flex-col">
//       <div className="p-5 border-b border-slate-800 flex flex-col gap-4">
//         <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
//           <input
//             value={variant.name}
//             onChange={(event) => onFieldChange(variant.id, "name", event.target.value)}
//             className="text-xl font-semibold bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-lg px-2 py-1"
//           />
//           <div className="flex items-center gap-2 flex-wrap">
//             <button 
//               onClick={handleShareClick} 
//               disabled={isSharing || variant.status !== "success"} 
//               className="text-xs px-3 py-1 rounded-lg border border-blue-500/40 text-blue-300 bg-blue-500/10 hover:border-blue-400 disabled:opacity-50 flex items-center gap-1"
//               title="Générer un lien magique pour cette variante"
//             >
//               {isSharing ? "Génération..." : "Partager"}
//             </button>
//             <button onClick={() => onDuplicate(variant.id)} className="text-xs px-3 py-1 rounded-lg border border-slate-700 hover:border-slate-500">
//               Dupliquer
//             </button>
//             <button
//               onClick={() => onToggleCollapse(variant.id)}
//               className="text-xs px-3 py-1 rounded-lg border border-slate-700 hover:border-slate-500"
//             >
//               {variant.collapsed ? "Déplier" : "Replier"}
//             </button>
//             <button
//               onClick={() => onRemove(variant.id)}
//               className="text-xs px-3 py-1 rounded-lg border border-red-500/40 text-red-300 hover:border-red-400"
//             >
//               Supprimer
//             </button>
//             {variant.locked && (
//               <span className="text-xs px-3 py-1 rounded-full border border-amber-500/40 text-amber-200 bg-amber-500/10 flex items-center gap-1">
//                 <span aria-hidden="true">🔒</span> Verrouillée
//               </span>
//             )}
//           </div>
//         </div>

//         {shareUrl && (
//           <div className="mt-2 p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-between gap-3 text-sm">
//             <a href={shareUrl} target="_blank" rel="noreferrer" className="text-blue-300 hover:underline truncate">
//               {shareUrl}
//             </a>
//             <span className="text-xs text-blue-400 shrink-0">
//               {copiedShareLink ? "✅ Lien copié !" : ""}
//             </span>
//           </div>
//         )}

//         {variant.collapsed ? (
//           <div className="space-y-4">
//             <div className="flex flex-wrap items-center gap-3">
//               <span className={`text-xs px-3 py-1 rounded-full border ${statusStyle[variant.status]}`}>
//                 {statusLabel[variant.status]}
//               </span>
//               {variant.status === "success" && (
//                 <span className="text-xs text-slate-500">Dernière mise à jour disponible</span>
//               )}
//             </div>
//             {variant.status === "error" && variant.error && (
//               <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/40 rounded-xl px-4 py-2">
//                 {variant.error}
//               </div>
//             )}
//             <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-2">
//               <p className="text-xs uppercase text-slate-500">Dernière anecdote</p>
//               {variant.generatedText ? (
//                 <p className="text-sm text-slate-100 whitespace-pre-wrap">
//                   {generatedSnippet}
//                   {rawGeneratedText.length > generatedSnippet.length && "…"}
//                 </p>
//               ) : (
//                 <p className="text-sm text-slate-500">Aucune génération disponible pour le moment.</p>
//               )}
//             </div>
//             {scoredParameters.length > 0 && (
//               <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-2">
//                 <p className="text-xs uppercase text-slate-500">Scores</p>
//                 <div className="flex flex-wrap gap-2">
//                   {scoredParameters.map((item) => (
//                     <span
//                       key={item.key}
//                       className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-200 bg-slate-900/60"
//                     >
//                       {item.label} : {variant.scores[item.key]} / 5
//                     </span>
//                   ))}
//                 </div>
//               </div>
//             )}
//           </div>
//         ) : (
//           <div className="grid gap-4">
//             {variant.locked && (
//               <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
//                 Cette variante est verrouillée suite à une génération. Dupliquez-la pour repartir d&rsquo;une version éditable ou lancez une itération après l&rsquo;évaluation.
//               </div>
//             )}
//             <div className="grid gap-2">
//               <label className="text-sm text-slate-400">Rôle</label>
//               <textarea
//                 value={variant.role}
//                 onChange={(event) => onFieldChange(variant.id, "role", event.target.value)}
//                 disabled={variant.locked}
//                 className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
//                   variant.locked ? "opacity-60 cursor-not-allowed" : ""
//                 }`}
//               />
//             </div>

//             <div className="grid gap-2">
//               <label className="text-sm text-slate-400">Cible</label>
//               <select
//                 value={variant.target}
//                 onChange={(event) => onFieldChange(variant.id, "target", event.target.value)}
//                 disabled={variant.locked}
//                 className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
//                   variant.locked ? "opacity-60 cursor-not-allowed" : ""
//                 }`}
//               >
//                 <option value="">Sélectionner la cible…</option>
//                 {TARGET_OPTIONS.map((option) => (
//                   <option key={option} value={option}>
//                     {option}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="grid gap-2">
//               <label className="text-sm text-slate-400">Tâche</label>
//               <textarea
//                 value={variant.task}
//                 onChange={(event) => onFieldChange(variant.id, "task", event.target.value)}
//                 disabled={variant.locked}
//                 className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
//                   variant.locked ? "opacity-60 cursor-not-allowed" : ""
//                 }`}
//               />
//             </div>

//             <div className="grid gap-2">
//               <label className="text-sm text-slate-400">Contraintes</label>
//               <textarea
//                 value={variant.constraints}
//                 onChange={(event) => onFieldChange(variant.id, "constraints", event.target.value)}
//                 disabled={variant.locked}
//                 className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[160px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
//                   variant.locked ? "opacity-60 cursor-not-allowed" : ""
//                 }`}
//               />
//             </div>

//             <div className="grid gap-2">
//               <label className="text-sm text-slate-400">Format de sortie</label>
//               <textarea
//                 value={variant.outputFormat}
//                 onChange={(event) => onFieldChange(variant.id, "outputFormat", event.target.value)}
//                 disabled={variant.locked}
//                 className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
//                   variant.locked ? "opacity-60 cursor-not-allowed" : ""
//                 }`}
//               />
//             </div>
//           </div>
//         )}
//       </div>

//       {!variant.collapsed && variant.validationErrors.length > 0 && (
//         <div className="px-5 py-4 bg-amber-500/10 text-amber-200 text-sm border-y border-amber-500/30">
//           <p className="font-semibold mb-2">Champs manquants :</p>
//           <ul className="list-disc list-inside space-y-1">
//             {variant.validationErrors.map((error) => (
//               <li key={error}>{error}</li>
//             ))}
//           </ul>
//         </div>
//       )}

//       {!variant.collapsed && variant.error && (
//         <div className="px-5 py-3 bg-red-500/10 border-y border-red-500/30 text-sm text-red-200">
//           {variant.error}
//         </div>
//       )}

//       {!variant.collapsed && (
//         <div className="p-5 space-y-4">
//           <div className="flex flex-wrap items-center gap-3">
//             <button
//               onClick={() => onGenerate(variant.id)}
//               disabled={variant.status === "pending" || !canGenerate || variant.locked}
//               className="px-4 py-2 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 disabled:opacity-40"
//             >
//               {variant.locked
//                 ? "Variante verrouillée"
//                 : variant.status === "pending"
//                   ? "Génération en cours..."
//                   : "Générer cette variante"}
//             </button>
//             <button
//               onClick={() => onCopy(promptText, { variantId: variant.id, type: "prompt" })}
//               className="px-4 py-2 rounded-xl border border-slate-700 text-sm hover:border-slate-500"
//             >
//               Copier le prompt
//             </button>
//             {copiedPrompt && <span className="text-xs text-emerald-400">Prompt copié !</span>}
//           </div>

//           <div className="space-y-3">
//             <div className="flex items-center justify-between gap-3">
//               <h3 className="text-lg font-semibold text-white">Anecdote générée</h3>
//               <div className="flex items-center gap-2">
//                 <button
//                   onClick={() => onCopy(variant.generatedText ?? "", { variantId: variant.id, type: "result" })}
//                   disabled={!variant.generatedText}
//                   className="text-sm px-3 py-1 rounded-lg border border-slate-700 disabled:opacity-40"
//                 >
//                   Copier le texte généré
//                 </button>
//                 {copiedResult && <span className="text-xs text-emerald-400">Texte copié !</span>}
//               </div>
//             </div>
//             <div
//               ref={textRef}
//               onMouseUp={handleTextSelection}
//               className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 min-h-[140px] whitespace-pre-wrap leading-relaxed text-slate-100 cursor-text"
//             >
//               {variant.status === "success" && variant.generatedText ? (
//                 highlightedSegments.map((segment, idx) =>
//                   segment.highlight ? (
//                     <span
//                       key={idx}
//                       className={`px-0.5 rounded ${
//                         segment.sentiment === "like"
//                           ? "bg-emerald-500/20 border-b border-emerald-400"
//                           : "bg-amber-500/20 border-b border-amber-400"
//                       }`}
//                     >
//                       {segment.text}
//                     </span>
//                   ) : (
//                     <span key={idx}>{segment.text}</span>
//                   ),
//                 )
//               ) : variant.status === "pending" ? (
//                 <p className="text-slate-400">Génération en cours...</p>
//               ) : (
//                 <p className="text-slate-500">En attente de génération.</p>
//               )}
//             </div>
//             {pendingSelection && (
//               <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 p-4 space-y-2">
//                 <p className="text-xs uppercase text-blue-200">Sélection</p>
//                 <p className="text-sm text-white whitespace-pre-wrap">« {pendingSelection.text} »</p>
//                 <div className="flex flex-wrap gap-3">
//                   {(["like", "dislike"] as const).map((sentiment) => (
//                     <button
//                       key={sentiment}
//                       onClick={() => setPendingAnnotation((prev) => ({ ...prev, sentiment }))}
//                       className={`px-3 py-1 rounded-lg border text-sm ${
//                         pendingAnnotation.sentiment === sentiment
//                           ? sentiment === "like"
//                             ? "border-emerald-400 text-emerald-200 bg-emerald-500/10"
//                             : "border-amber-400 text-amber-200 bg-amber-500/10"
//                           : "border-slate-600 text-slate-200 hover:border-slate-400"
//                       }`}
//                     >
//                       {sentiment === "like" ? "J'aime" : "Je n'aime pas"}
//                     </button>
//                   ))}
//                 </div>
//                 <textarea
//                   value={pendingAnnotation.comment}
//                   onChange={(event) => setPendingAnnotation((prev) => ({ ...prev, comment: event.target.value }))}
//                   placeholder="Ajoutez un commentaire..."
//                   className="w-full rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
//                 />
//                 <div className="flex justify-end gap-2">
//                   <button
//                     onClick={() => {
//                       setPendingSelection(null);
//                       setPendingAnnotation({ sentiment: null, comment: "" });
//                     }}
//                     className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm"
//                   >
//                     Annuler
//                   </button>
//                   <button
//                     onClick={submitAnnotation}
//                     className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500"
//                   >
//                     Enregistrer
//                   </button>
//                 </div>
//               </div>
//             )}
//             {annotations.length > 0 && (
//               <div className="space-y-2">
//                 {annotations.map((ann) => (
//                   <div
//                     key={ann.id}
//                     className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-sm text-slate-200 space-y-1"
//                   >
//                     <p className="text-xs uppercase text-slate-500 flex items-center gap-2">
//                       {ann.sentiment === "like" ? "👍 J'aime" : "👎 Je n'aime pas"} · extrait :
//                       <span className="text-slate-300">« {ann.text} »</span>
//                     </p>
//                     {ann.comment && <p className="text-slate-100">{ann.comment}</p>}
//                   </div>
//                 ))}
//               </div>
//             )}

//             {variant.status === "success" && (
//               <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
//                 <div className="flex items-center justify-between">
//                   <h4 className="text-sm font-semibold text-white">Scoring par paramètre</h4>
//                   <p className="text-xs text-slate-500">
//                     {scoresComplete ? "Évaluation complète" : "Attribuez une note à chaque paramètre pour débloquer l’itération"}
//                   </p>
//                 </div>
//                 <div className="grid gap-3 sm:grid-cols-2">
//                   {scoreConfig.map((item) => (
//                     <div key={item.key} className="flex flex-col gap-2 text-sm text-slate-300">
//                       <span>{item.label}</span>
//                       <div className="flex items-center gap-1">
//                         {scoreOptions.map((score) => {
//                           const isActive = (variant.scores[item.key] ?? 0) >= score;
//                           return (
//                             <button
//                               key={score}
//                               type="button"
//                               onClick={() => handleScoreClick(item.key, score)}
//                               className={`text-xl transition-colors ${
//                                 isActive ? "text-amber-400" : "text-slate-600 hover:text-slate-400"
//                               }`}
//                               aria-label={`${item.label} : ${score} étoile${score > 1 ? "s" : ""}`}
//                             >
//                               ★
//                             </button>
//                           );
//                         })}
//                         {variant.scores[item.key] != null && (
//                           <span className="text-xs text-slate-500 ml-2">{variant.scores[item.key]} / 5</span>
//                         )}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
//               <div className="flex items-center justify-between">
//                 <h4 className="text-sm font-semibold text-white">Évaluez cette anecdote</h4>
//                 <p className="text-xs text-slate-500">Partagez un retour rapide</p>
//               </div>
//               <div className="flex flex-wrap gap-3">
//                 <button
//                   onClick={() => handleFeedbackClick("like")}
//                   className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-emerald-300 transition-colors ${
//                     feedbackType === "like"
//                       ? "border-emerald-400 bg-emerald-500/15"
//                       : "border-emerald-500/40 hover:bg-emerald-500/10"
//                   }`}
//                 >
//                   👍 J'aime
//                 </button>
//                 <button
//                   onClick={() => handleFeedbackClick("dislike")}
//                   className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-amber-300 transition-colors ${
//                     feedbackType === "dislike"
//                       ? "border-amber-400 bg-amber-500/15"
//                       : "border-amber-500/40 hover:bg-amber-500/10"
//                   }`}
//                 >
//                   👎 Je n'aime pas
//                 </button>
//               </div>
//               {showCommentInput && (
//                 <div className="space-y-2">
//                   <p className="text-xs text-slate-500">
//                     {showCommentInput === "dislike"
//                       ? "Expliquez ce qui pose problème (obligatoire)."
//                       : "Partagez ce qui vous a plu (optionnel)."}
//                   </p>
//                   <textarea
//                     value={feedbackComment}
//                     onChange={(event) => setFeedbackComment(event.target.value)}
//                     placeholder="Votre commentaire..."
//                     className="w-full min-h-[100px] rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
//                   />
//                   <div className="flex justify-end gap-2">
//                     <button
//                       onClick={() => {
//                         setShowCommentInput(null);
//                         setFeedbackType(null);
//                         setFeedbackComment("");
//                       }}
//                       className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm"
//                     >
//                       Annuler
//                     </button>
//                     <button
//                       onClick={handleValidateFeedback}
//                       className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500"
//                     >
//                       Valider
//                     </button>
//                   </div>
//                 </div>
//               )}
//               {!showCommentInput && feedbackComment && (
//                 <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
//                   <p className="text-xs uppercase text-slate-500 mb-1">Commentaire enregistré</p>
//                   <p className="text-sm text-slate-200 whitespace-pre-wrap">{feedbackComment}</p>
//                 </div>
//               )}
//             </div>

//             <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
//               <div className="flex items-center justify-between">
//                 <h4 className="text-sm font-semibold text-white">Statistiques</h4>
//               </div>
//               <div className="grid gap-3 sm:grid-cols-4">
//                 <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
//                   <p className="text-xs uppercase text-slate-500">Mots</p>
//                   <p className="text-xl font-semibold text-white">{wordCount}</p>
//                 </div>
//                 <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
//                   <p className="text-xs uppercase text-slate-500">Caractères</p>
//                   <p className="text-xl font-semibold text-white">{charCount}</p>
//                 </div>
//                 <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
//                   <p className="text-xs uppercase text-slate-500">Conformité</p>
//                   <p
//                     className={`text-sm font-semibold ${
//                       complianceOk ? "text-emerald-400" : "text-amber-300"
//                     }`}
//                   >
//                     {complianceOk ? "✅ 80-150 mots" : "⚠️ Hors limite"}
//                   </p>
//                 </div>
//                 <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
//                   <p className="text-xs uppercase text-slate-500">Messages ≤ 160 car.</p>
//                   <p
//                     className={`text-sm font-semibold ${
//                       messageComplianceOk ? "text-emerald-400" : "text-amber-300"
//                     }`}
//                   >
//                     {messageComplianceOk ? "Respecté" : "⚠️ À surveiller"}
//                   </p>
//                   <p className="text-[11px] text-slate-500 mt-1">Chaque paragraphe correspond à un message.</p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}
//     </article>
//   );
// }


import { useMemo, useRef, useState, useEffect } from "react";
import type { Variant, VariantAnnotation, VariantEditableField, VariantScores } from "./variantTypes";
import { TARGET_OPTIONS } from "./variantTypes";

interface VariantCardProps {
  variant: Variant;
  promptText: string;
  canGenerate: boolean;
  copiedInfo: { variantId: string; type: "prompt" | "result" } | null;
  onFieldChange: (variantId: string, field: VariantEditableField, value: string) => void;
  onGenerate: (variantId: string) => void;
  onDuplicate: (variantId: string) => void;
  onRemove: (variantId: string) => void;
  onToggleCollapse: (variantId: string) => void;
  onToggleValidation: (variantId: string) => void;
  onCopy: (text: string, info: { variantId: string; type: "prompt" | "result" }) => void | Promise<void>;
  onRate: (isLike: boolean | null) => void;
  onComment: (comment: string) => void;
  onAddAnnotation: (variantId: string, annotation: VariantAnnotation) => void;
  onScoreChange: (variantId: string, field: keyof VariantScores, value: number | null) => void;
  onShare: (variantId: string) => Promise<string>;
}

export function VariantCard({
  variant,
  promptText,
  canGenerate,
  copiedInfo,
  onFieldChange,
  onGenerate,
  onDuplicate,
  onRemove,
  onToggleCollapse,
  onToggleValidation,
  onCopy,
  onRate,
  onComment,
  onAddAnnotation,
  onScoreChange,
  onShare,
}: VariantCardProps) {
  const copiedPrompt = copiedInfo?.variantId === variant.id && copiedInfo.type === "prompt";
  const copiedResult = copiedInfo?.variantId === variant.id && copiedInfo.type === "result";
  
  // Utilisation d'un state local pour le champ texte, synchronisé avec la BDD
  const [localComment, setLocalComment] = useState(variant.userComment || "");
  const [showCommentInput, setShowCommentInput] = useState<"like" | "dislike" | null>(null);
  const [pendingSelection, setPendingSelection] = useState<{ start: number; end: number; text: string } | null>(null);
  const [pendingAnnotation, setPendingAnnotation] = useState<{ sentiment: "like" | "dislike" | null; comment: string }>({
    sentiment: null,
    comment: "",
  });
  
  const textRef = useRef<HTMLDivElement>(null);

  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Mettre à jour le commentaire local si on charge depuis la base
  useEffect(() => {
    setLocalComment(variant.userComment || "");
  }, [variant.userComment]);

  const handleShareClick = async () => {
    setIsSharing(true);
    try {
      const url = await onShare(variant.id);
      setShareUrl(url);
      await navigator.clipboard.writeText(url);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 3000);
    } catch (error) {
      console.error("Erreur lors du partage", error);
      alert("Erreur lors de la génération du lien.");
    } finally {
      setIsSharing(false);
    }
  };

  const handleFeedbackClick = (type: "like" | "dislike") => {
    if (variant.userFeedback === type) {
      onRate(null);
      setShowCommentInput(null);
    } else {
      onRate(type === "like");
      if (!variant.userComment || variant.userComment.trim() === "") {
        setShowCommentInput(type);
      } else {
        setShowCommentInput(null);
      }
    }
  };

  const handleValidateFeedback = () => {
    if (variant.userFeedback === "dislike" && !localComment.trim()) {
      alert("Merci d'expliquer pourquoi cette anecdote ne vous plaît pas avant de valider.");
      return;
    }
    
    onComment(localComment);
    setShowCommentInput(null);
  };

  const wordCount = variant.stats?.wordCount ?? 0;
  const charCount = variant.stats?.responseLength ?? 0;
  const complianceOk = wordCount >= 80 && wordCount <= 150;
  const messageComplianceOk = variant.stats?.messageCompliance ?? false;
  const annotations = variant.annotations ?? [];
  const scoreConfig: Array<{ key: keyof VariantScores; label: string }> = [
    { key: "role", label: "Rôle" },
    { key: "target", label: "Cible" },
    { key: "task", label: "Tâche" },
    { key: "constraints", label: "Contraintes" },
    { key: "outputFormat", label: "Format de sortie" },
  ];
  const scoreOptions = [1, 2, 3, 4, 5];
  const scoresComplete = scoreConfig.every((item) => variant.scores[item.key] != null);
  const handleScoreClick = (field: keyof VariantScores, value: number) => {
    const currentValue = variant.scores[field];
    const nextValue = currentValue === value ? null : value;
    onScoreChange(variant.id, field, nextValue);
  };

  const highlightedSegments = useMemo(() => {
    const text = variant.generatedText ?? "";
    if (!text || annotations.length === 0) {
      return [{ text, highlight: false }];
    }
    const sorted = [...annotations].sort((a, b) => a.start - b.start);
    const segments: Array<{ text: string; highlight: boolean; sentiment?: "like" | "dislike" }> = [];
    let cursor = 0;
    sorted.forEach((ann) => {
      const clampedStart = Math.max(0, Math.min(text.length, ann.start));
      const clampedEnd = Math.max(clampedStart, Math.min(text.length, ann.end));
      if (cursor < clampedStart) {
        segments.push({ text: text.slice(cursor, clampedStart), highlight: false });
      }
      segments.push({
        text: text.slice(clampedStart, clampedEnd),
        highlight: true,
        sentiment: ann.sentiment,
      });
      cursor = clampedEnd;
    });
    if (cursor < text.length) {
      segments.push({ text: text.slice(cursor), highlight: false });
    }
    return segments;
  }, [annotations, variant.generatedText]);

  const handleTextSelection = () => {
    if (!textRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const selectedText = selection.toString();
    if (!selectedText.trim()) return;
    const range = selection.getRangeAt(0);
    if (!textRef.current.contains(range.commonAncestorContainer)) return;
    const preRange = range.cloneRange();
    preRange.selectNodeContents(textRef.current);
    preRange.setEnd(range.startContainer, range.startOffset);
    const start = preRange.toString().length;
    const end = start + selectedText.length;
    setPendingSelection({ start, end, text: selectedText });
    setPendingAnnotation({ sentiment: null, comment: "" });
    window.getSelection()?.removeAllRanges();
  };

  const submitAnnotation = () => {
    if (!pendingSelection || !pendingAnnotation.sentiment) {
      alert("Sélectionnez un extrait et choisissez une appréciation.");
      return;
    }
    onAddAnnotation(variant.id, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      start: pendingSelection.start,
      end: pendingSelection.end,
      text: pendingSelection.text,
      sentiment: pendingAnnotation.sentiment,
      comment: pendingAnnotation.comment.trim(),
    });
    setPendingSelection(null);
    setPendingAnnotation({ sentiment: null, comment: "" });
  };

  const statusLabel: Record<Variant["status"], string> = {
    idle: "En attente",
    pending: "Génération en cours",
    success: "Généré",
    error: "Erreur",
  };

  const statusStyle: Record<Variant["status"], string> = {
    idle: "border-slate-600 text-slate-200 bg-slate-800/60",
    pending: "border-blue-400 text-blue-200 bg-blue-500/10",
    success: "border-emerald-400 text-emerald-200 bg-emerald-500/10",
    error: "border-amber-400 text-amber-200 bg-amber-500/10",
  };

  const rawGeneratedText = (variant.generatedText ?? "").trim();
  const generatedSnippet = rawGeneratedText.slice(0, 280);
  const scoredParameters = scoreConfig.filter((item) => variant.scores[item.key] != null);

  return (
    <article
      className={`rounded-2xl border bg-slate-900/70 shadow-lg shadow-slate-950/30 flex flex-col transition-colors ${
        variant.validated ? "border-emerald-400/70 shadow-emerald-950/20" : "border-slate-800"
      }`}
    >
      <div className="p-5 border-b border-slate-800 flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <input
              value={variant.name}
              onChange={(event) => onFieldChange(variant.id, "name", event.target.value)}
              className="text-xl font-semibold bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-lg px-2 py-1"
            />
            {variant.validated && (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
                <span aria-hidden="true">✓</span>
                Validée
              </span>
            )}
            {variant.validated && (
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
                <span aria-hidden="true">↗</span>
                Partage back-office
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button 
              onClick={handleShareClick} 
              disabled={isSharing || variant.status !== "success" || !variant.validated} 
              className="text-xs px-3 py-1 rounded-lg border border-blue-500/40 text-blue-300 bg-blue-500/10 hover:border-blue-400 disabled:opacity-50 flex items-center gap-1"
              title={variant.validated ? "Générer un lien magique pour cette variante" : "Validez la variante avant de la partager"}
            >
              {isSharing ? "Génération..." : "Partager"}
            </button>
            <button onClick={() => onDuplicate(variant.id)} className="text-xs px-3 py-1 rounded-lg border border-slate-700 hover:border-slate-500">
              Dupliquer
            </button>
            <button
              onClick={() => onToggleCollapse(variant.id)}
              className="text-xs px-3 py-1 rounded-lg border border-slate-700 hover:border-slate-500"
            >
              {variant.collapsed ? "Déplier" : "Replier"}
            </button>
            <button
              onClick={() => onRemove(variant.id)}
              className="text-xs px-3 py-1 rounded-lg border border-red-500/40 text-red-300 hover:border-red-400"
            >
              Supprimer
            </button>
            {variant.locked && (
              <span className="text-xs px-3 py-1 rounded-full border border-amber-500/40 text-amber-200 bg-amber-500/10 flex items-center gap-1">
                <span aria-hidden="true">🔒</span> Verrouillée
              </span>
            )}
          </div>
        </div>

        {shareUrl && (
          <div className="mt-2 p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-between gap-3 text-sm">
            <a href={shareUrl} target="_blank" rel="noreferrer" className="text-blue-300 hover:underline truncate">
              {shareUrl}
            </a>
            <span className="text-xs text-blue-400 shrink-0">
              {copiedShareLink ? "✅ Lien copié !" : ""}
            </span>
          </div>
        )}

        {variant.collapsed ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-xs px-3 py-1 rounded-full border ${statusStyle[variant.status]}`}>
                {statusLabel[variant.status]}
              </span>
              {variant.status === "success" && (
                <span className="text-xs text-slate-500">Dernière mise à jour disponible</span>
              )}
              {variant.validated && (
                <span className="text-xs px-3 py-1 rounded-full border border-emerald-400/40 bg-emerald-500/10 text-emerald-200 inline-flex items-center gap-2">
                  <span aria-hidden="true">✓</span>
                  Validée
                </span>
              )}
              {variant.validated && (
                <span className="text-xs px-3 py-1 rounded-full border border-blue-400/30 bg-blue-500/10 text-blue-200 inline-flex items-center gap-2">
                  <span aria-hidden="true">↗</span>
                  Partage activé
                </span>
              )}
              <button
                onClick={() => onToggleValidation(variant.id)}
                className={`ml-auto text-xs px-3 py-1 rounded-lg border ${
                  variant.validated
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400"
                    : "border-slate-700 text-slate-200 hover:border-slate-500"
                }`}
              >
                {variant.validated ? "Retirer la validation" : "Valider"}
              </button>
            </div>
            {variant.status === "error" && variant.error && (
              <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/40 rounded-xl px-4 py-2">
                {variant.error}
              </div>
            )}
            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-2">
              <p className="text-xs uppercase text-slate-500">Dernière anecdote</p>
              {variant.generatedText ? (
                <p className="text-sm text-slate-100 whitespace-pre-wrap">
                  {generatedSnippet}
                  {rawGeneratedText.length > generatedSnippet.length && "…"}
                </p>
              ) : (
                <p className="text-sm text-slate-500">Aucune génération disponible pour le moment.</p>
              )}
            </div>
            {scoredParameters.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-2">
                <p className="text-xs uppercase text-slate-500">Scores</p>
                <div className="flex flex-wrap gap-2">
                  {scoredParameters.map((item) => (
                    <span
                      key={item.key}
                      className="text-xs px-3 py-1 rounded-lg border border-slate-700 text-slate-200 bg-slate-900/60"
                    >
                      {item.label} : {variant.scores[item.key]} / 5
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {variant.locked && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                Cette variante est verrouillée suite à une génération. Dupliquez-la pour repartir d&rsquo;une version éditable ou lancez une itération après l&rsquo;évaluation.
              </div>
            )}
            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Rôle</label>
              <textarea
                value={variant.role}
                onChange={(event) => onFieldChange(variant.id, "role", event.target.value)}
                disabled={variant.locked}
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  variant.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Cible</label>
              <select
                value={variant.target}
                onChange={(event) => onFieldChange(variant.id, "target", event.target.value)}
                disabled={variant.locked}
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  variant.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              >
                <option value="">Sélectionner la cible…</option>
                {TARGET_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Tâche</label>
              <textarea
                value={variant.task}
                onChange={(event) => onFieldChange(variant.id, "task", event.target.value)}
                disabled={variant.locked}
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  variant.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Contraintes</label>
              <textarea
                value={variant.constraints}
                onChange={(event) => onFieldChange(variant.id, "constraints", event.target.value)}
                disabled={variant.locked}
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[160px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  variant.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Format de sortie</label>
              <textarea
                value={variant.outputFormat}
                onChange={(event) => onFieldChange(variant.id, "outputFormat", event.target.value)}
                disabled={variant.locked}
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  variant.locked ? "opacity-60 cursor-not-allowed" : ""
                }`}
              />
            </div>
          </div>
        )}
      </div>

      {!variant.collapsed && variant.validationErrors.length > 0 && (
        <div className="px-5 py-4 bg-amber-500/10 text-amber-200 text-sm border-y border-amber-500/30">
          <p className="font-semibold mb-2">Champs manquants :</p>
          <ul className="list-disc list-inside space-y-1">
            {variant.validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {!variant.collapsed && variant.error && (
        <div className="px-5 py-3 bg-red-500/10 border-y border-red-500/30 text-sm text-red-200">
          {variant.error}
        </div>
      )}

      {!variant.collapsed && (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onGenerate(variant.id)}
              disabled={variant.status === "pending" || !canGenerate || variant.locked}
              className="px-4 py-2 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 disabled:opacity-40"
            >
              {variant.locked
                ? "Variante verrouillée"
                : variant.status === "pending"
                  ? "Génération en cours..."
                  : "Générer cette variante"}
            </button>
            <button
              onClick={() => onCopy(promptText, { variantId: variant.id, type: "prompt" })}
              className="px-4 py-2 rounded-xl border border-slate-700 text-sm hover:border-slate-500"
            >
              Copier le prompt
            </button>
            {copiedPrompt && <span className="text-xs text-emerald-400">Prompt copié !</span>}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-white">Anecdote générée</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onCopy(variant.generatedText ?? "", { variantId: variant.id, type: "result" })}
                  disabled={!variant.generatedText}
                  className="text-sm px-3 py-1 rounded-lg border border-slate-700 disabled:opacity-40"
                >
                  Copier le texte généré
                </button>
                {copiedResult && <span className="text-xs text-emerald-400">Texte copié !</span>}
              </div>
            </div>
            <div
              ref={textRef}
              onMouseUp={handleTextSelection}
              className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 min-h-[140px] whitespace-pre-wrap leading-relaxed text-slate-100 cursor-text"
            >
              {variant.status === "success" && variant.generatedText ? (
                highlightedSegments.map((segment, idx) =>
                  segment.highlight ? (
                    <span
                      key={idx}
                      className={`px-0.5 rounded ${
                        segment.sentiment === "like"
                          ? "bg-emerald-500/20 border-b border-emerald-400"
                          : "bg-amber-500/20 border-b border-amber-400"
                      }`}
                    >
                      {segment.text}
                    </span>
                  ) : (
                    <span key={idx}>{segment.text}</span>
                  ),
                )
              ) : variant.status === "pending" ? (
                <p className="text-slate-400">Génération en cours...</p>
              ) : (
                <p className="text-slate-500">En attente de génération.</p>
              )}
            </div>
            {pendingSelection && (
              <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 p-4 space-y-2">
                <p className="text-xs uppercase text-blue-200">Sélection</p>
                <p className="text-sm text-white whitespace-pre-wrap">« {pendingSelection.text} »</p>
                <div className="flex flex-wrap gap-3">
                  {(["like", "dislike"] as const).map((sentiment) => (
                    <button
                      key={sentiment}
                      onClick={() => setPendingAnnotation((prev) => ({ ...prev, sentiment }))}
                      className={`px-3 py-1 rounded-lg border text-sm ${
                        pendingAnnotation.sentiment === sentiment
                          ? sentiment === "like"
                            ? "border-emerald-400 text-emerald-200 bg-emerald-500/10"
                            : "border-amber-400 text-amber-200 bg-amber-500/10"
                          : "border-slate-600 text-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {sentiment === "like" ? "J'aime" : "Je n'aime pas"}
                    </button>
                  ))}
                </div>
                <textarea
                  value={pendingAnnotation.comment}
                  onChange={(event) => setPendingAnnotation((prev) => ({ ...prev, comment: event.target.value }))}
                  placeholder="Ajoutez un commentaire..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setPendingSelection(null);
                      setPendingAnnotation({ sentiment: null, comment: "" });
                    }}
                    className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={submitAnnotation}
                    className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500"
                  >
                    Enregistrer
                  </button>
                </div>
              </div>
            )}
            {annotations.length > 0 && (
              <div className="space-y-2">
                {annotations.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-sm text-slate-200 space-y-1"
                  >
                    <p className="text-xs uppercase text-slate-500 flex items-center gap-2">
                      {ann.sentiment === "like" ? "👍 J'aime" : "👎 Je n'aime pas"} · extrait :
                      <span className="text-slate-300">« {ann.text} »</span>
                    </p>
                    {ann.comment && <p className="text-slate-100">{ann.comment}</p>}
                  </div>
                ))}
              </div>
            )}

            {variant.status === "success" && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white">Scoring par paramètre</h4>
                  <p className="text-xs text-slate-500">
                    {scoresComplete ? "Évaluation complète" : "Attribuez une note à chaque paramètre pour débloquer l’itération"}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scoreConfig.map((item) => (
                    <div key={item.key} className="flex flex-col gap-2 text-sm text-slate-300">
                      <span>{item.label}</span>
                      <div className="flex items-center gap-1">
                        {scoreOptions.map((score) => {
                          const isActive = (variant.scores[item.key] ?? 0) >= score;
                          return (
                            <button
                              key={score}
                              type="button"
                              onClick={() => handleScoreClick(item.key, score)}
                              className={`text-xl transition-colors ${
                                isActive ? "text-amber-400" : "text-slate-600 hover:text-slate-400"
                              }`}
                              aria-label={`${item.label} : ${score} étoile${score > 1 ? "s" : ""}`}
                            >
                              ★
                            </button>
                          );
                        })}
                        {variant.scores[item.key] != null && (
                          <span className="text-xs text-slate-500 ml-2">{variant.scores[item.key]} / 5</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">Évaluez cette anecdote</h4>
                <p className="text-xs text-slate-500">Partagez un retour rapide</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => handleFeedbackClick("like")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-emerald-300 transition-colors ${
                    variant.userFeedback === "like"
                      ? "border-emerald-400 bg-emerald-500/15"
                      : "border-emerald-500/40 hover:bg-emerald-500/10"
                  }`}
                >
                  👍 J'aime
                </button>
                <button
                  onClick={() => handleFeedbackClick("dislike")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-amber-300 transition-colors ${
                    variant.userFeedback === "dislike"
                      ? "border-amber-400 bg-amber-500/15"
                      : "border-amber-500/40 hover:bg-amber-500/10"
                  }`}
                >
                  👎 Je n'aime pas
                </button>
              </div>

              {/* Champ d'entrée pour le commentaire (proposé uniquement si aucun commentaire n'existe) */}
              {showCommentInput && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">
                    {showCommentInput === "dislike"
                      ? "Expliquez ce qui pose problème (obligatoire)."
                      : "Partagez ce qui vous a plu (optionnel)."}
                  </p>
                  <textarea
                    value={localComment}
                    onChange={(event) => setLocalComment(event.target.value)}
                    placeholder="Votre commentaire..."
                    className="w-full min-h-[100px] rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setShowCommentInput(null);
                        setLocalComment(variant.userComment || ""); // Reset à la valeur existante
                      }}
                      className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleValidateFeedback}
                      className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-500"
                    >
                      Valider
                    </button>
                  </div>
                </div>
              )}

              {/* Affichage du commentaire validé avec option pour le modifier */}
              {!showCommentInput && variant.userComment && (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 group relative">
                  <p className="text-xs uppercase text-slate-500 mb-1">Commentaire enregistré</p>
                  <p className="text-sm text-slate-200 whitespace-pre-wrap">{variant.userComment}</p>
                  <button
                    onClick={() => setShowCommentInput(variant.userFeedback || "like")}
                    className="absolute top-3 right-3 text-xs text-blue-400 hover:text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Modifier
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">Statistiques</h4>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                  <p className="text-xs uppercase text-slate-500">Mots</p>
                  <p className="text-xl font-semibold text-white">{wordCount}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                  <p className="text-xs uppercase text-slate-500">Caractères</p>
                  <p className="text-xl font-semibold text-white">{charCount}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                  <p className="text-xs uppercase text-slate-500">Conformité</p>
                  <p
                    className={`text-sm font-semibold ${
                      complianceOk ? "text-emerald-400" : "text-amber-300"
                    }`}
                  >
                    {complianceOk ? "✅ 80-150 mots" : "⚠️ Hors limite"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                  <p className="text-xs uppercase text-slate-500">Messages ≤ 160 car.</p>
                  <p
                    className={`text-sm font-semibold ${
                      messageComplianceOk ? "text-emerald-400" : "text-amber-300"
                    }`}
                  >
                    {messageComplianceOk ? "Respecté" : "⚠️ À surveiller"}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Chaque paragraphe correspond à un message.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
