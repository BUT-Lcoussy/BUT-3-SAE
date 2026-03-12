import { useState } from "react";
import type { Variant, VariantEditableField } from "./variantTypes";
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
}: VariantCardProps) {
  const copiedPrompt = copiedInfo?.variantId === variant.id && copiedInfo.type === "prompt";
  const copiedResult = copiedInfo?.variantId === variant.id && copiedInfo.type === "result";
  const [feedbackType, setFeedbackType] = useState<"like" | "dislike" | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [showCommentInput, setShowCommentInput] = useState<"like" | "dislike" | null>(null);

  const handleFeedbackClick = (type: "like" | "dislike") => {
    setFeedbackType(type);
    setShowCommentInput(type);
    if (type === "like") {
      setFeedbackComment("");
    }
  };

  const handleValidateFeedback = () => {
    if (feedbackType === "dislike" && !feedbackComment.trim()) {
      alert("Merci d'expliquer pourquoi cette anecdote ne vous plaît pas avant de valider.");
      return;
    }
    // Placeholder: send feedback to API
    setShowCommentInput(null);
  };

  const wordCount = variant.stats?.wordCount ?? 0;
  const charCount = variant.stats?.responseLength ?? 0;
  const complianceOk = wordCount >= 80 && wordCount <= 150;
  const statusLabel =
    variant.status === "success"
      ? "Générée"
      : variant.status === "pending"
        ? "En cours"
        : variant.status === "error"
          ? "Erreur"
          : "Non générée";
  const resultPreview = variant.generatedText
    ? `${variant.generatedText.trim().slice(0, 180)}${variant.generatedText.trim().length > 180 ? "..." : ""}`
    : "Aucune anecdote générée pour le moment.";

  return (
    <article
      className={`rounded-2xl border bg-slate-900/70 shadow-lg shadow-slate-950/30 flex flex-col transition-colors ${
        variant.validated
          ? "border-emerald-400/70 shadow-emerald-950/20"
          : "border-slate-800"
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
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onToggleValidation(variant.id)}
              className={`text-xs px-3 py-1 rounded-lg border ${
                variant.validated
                  ? "border-emerald-500/60 text-emerald-200 bg-emerald-500/10 hover:border-emerald-400"
                  : "border-slate-700 hover:border-slate-500"
              }`}
            >
              {variant.validated ? "Retirer la validation" : "Valider"}
            </button>
            {variant.validated && (
              <span
                title="Variante prête pour le back-office"
                className="inline-flex h-8 w-18 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              >
                Exportée
              </span>
            )}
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
          </div>
        </div>

        {!variant.collapsed && (
          <div className="grid gap-4">
            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Rôle</label>
              <textarea
                value={variant.role}
                onChange={(event) => onFieldChange(variant.id, "role", event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Cible</label>
              <select
                value={variant.target}
                onChange={(event) => onFieldChange(variant.id, "target", event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Contraintes</label>
              <textarea
                value={variant.constraints}
                onChange={(event) => onFieldChange(variant.id, "constraints", event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[160px] focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm text-slate-400">Format de sortie</label>
              <textarea
                value={variant.outputFormat}
                onChange={(event) => onFieldChange(variant.id, "outputFormat", event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {variant.collapsed && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs text-slate-200">
                {statusLabel}
              </span>
              {variant.validated && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
                  Usage back-office
                </span>
              )}
              <button
                onClick={() => onToggleValidation(variant.id)}
                className={`ml-auto text-xs px-3 py-1 rounded-lg border ${
                  variant.validated
                    ? "border-emerald-500/60 text-emerald-200 bg-emerald-500/10 hover:border-emerald-400"
                    : "border-slate-700 hover:border-slate-500"
                }`}
              >
                {variant.validated ? "Retirer la validation" : "Valider"}
              </button>
              {variant.validated && (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-200">
                  ↗
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-slate-300">{resultPreview}</p>
            {variant.stats && (
              <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                <span className="rounded-lg bg-slate-800/80 px-2 py-1">{variant.stats.wordCount} mots</span>
                <span className="rounded-lg bg-slate-800/80 px-2 py-1">{variant.stats.responseLength} car.</span>
                <span className={`rounded-lg px-2 py-1 ${complianceOk ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-300"}`}>
                  {complianceOk ? "80-150 mots" : "Hors limite"}
                </span>
              </div>
            )}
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

      {!variant.collapsed && <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onGenerate(variant.id)}
            disabled={variant.status === "pending" || !canGenerate}
            className="px-4 py-2 rounded-xl bg-blue-500 text-white font-medium hover:bg-blue-600 disabled:opacity-40"
          >
            {variant.status === "pending" ? "Génération en cours..." : "Générer cette variante"}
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
                onClick={() => onCopy(variant.generatedText, { variantId: variant.id, type: "result" })}
                disabled={!variant.generatedText}
                className="text-sm px-3 py-1 rounded-lg border border-slate-700 disabled:opacity-40"
              >
                Copier le texte généré
              </button>
              {copiedResult && <span className="text-xs text-emerald-400">Texte copié !</span>}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 min-h-[140px]">
            {variant.status === "success" && variant.generatedText ? (
              <p className="text-slate-100 whitespace-pre-wrap leading-relaxed">{variant.generatedText}</p>
            ) : variant.status === "pending" ? (
              <p className="text-slate-400">Génération en cours...</p>
            ) : (
              <p className="text-slate-500">En attente de génération.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">Évaluez cette anecdote</h4>
              <p className="text-xs text-slate-500">Partagez un retour rapide</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => handleFeedbackClick("like")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-emerald-300 transition-colors ${
                  feedbackType === "like"
                    ? "border-emerald-400 bg-emerald-500/15"
                    : "border-emerald-500/40 hover:bg-emerald-500/10"
                }`}
              >
                👍 J'aime
              </button>
              <button
                onClick={() => handleFeedbackClick("dislike")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-amber-300 transition-colors ${
                  feedbackType === "dislike"
                    ? "border-amber-400 bg-amber-500/15"
                    : "border-amber-500/40 hover:bg-amber-500/10"
                }`}
              >
                👎 Je n'aime pas
              </button>
            </div>
            {showCommentInput && (
              <div className="space-y-2">
                <p className="text-xs text-slate-500">
                  {showCommentInput === "dislike"
                    ? "Expliquez ce qui pose problème (obligatoire)."
                    : "Partagez ce qui vous a plu (optionnel)."}
                </p>
                <textarea
                  value={feedbackComment}
                  onChange={(event) => setFeedbackComment(event.target.value)}
                  placeholder="Votre commentaire..."
                  className="w-full min-h-[100px] rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setShowCommentInput(null);
                      setFeedbackType(null);
                      setFeedbackComment("");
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
            {!showCommentInput && feedbackComment && (
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <p className="text-xs uppercase text-slate-500 mb-1">Commentaire enregistré</p>
                <p className="text-sm text-slate-200 whitespace-pre-wrap">{feedbackComment}</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">Statistiques</h4>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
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
            </div>
            {variant.stats && (
              <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                <p className="text-xs uppercase text-slate-500 mb-1">Max 160 caractères par message</p>
                <p
                  className={`text-sm font-semibold ${
                    variant.stats.messageCompliance ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  {variant.stats.messageCompliance
                    ? "✅ Chaque paragraphe respecte la limite."
                    : "⚠️ Un ou plusieurs paragraphes dépassent 160 caractères."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      }

      {/* Feedback modal removed */}
    </article>
  );
}
