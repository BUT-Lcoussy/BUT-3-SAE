import type { Variant, VariantEditableField, VariantStatus } from "./variantTypes";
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
  onCopy: (text: string, info: { variantId: string; type: "prompt" | "result" }) => void | Promise<void>;
}

const statusStyles: Record<VariantStatus, string> = {
  idle: "bg-slate-700 text-slate-300",
  pending: "bg-amber-500/20 text-amber-300 border border-amber-500/50",
  success: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50",
  error: "bg-red-500/20 text-red-300 border border-red-500/50",
};

const statusLabels: Record<VariantStatus, string> = {
  idle: "En attente",
  pending: "En cours",
  success: "Succès",
  error: "Erreur",
};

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
  onCopy,
}: VariantCardProps) {
  const copiedPrompt = copiedInfo?.variantId === variant.id && copiedInfo.type === "prompt";
  const copiedResult = copiedInfo?.variantId === variant.id && copiedInfo.type === "result";

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-slate-950/30 flex flex-col">
      <div className="p-5 border-b border-slate-800 flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <input
            value={variant.name}
            onChange={(event) => onFieldChange(variant.id, "name", event.target.value)}
            className="text-xl font-semibold bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-lg px-2 py-1"
          />
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusStyles[variant.status]}`}>
              {statusLabels[variant.status]}
            </span>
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
              <label className="text-sm text-slate-400">Titre du modèle</label>
              <input
                value={variant.modelTitle}
                onChange={(event) => onFieldChange(variant.id, "modelTitle", event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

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
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[80px] focus:outline-none focus:ring-1 focus:ring-blue-500"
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
      </div>

      {variant.validationErrors.length > 0 && (
        <div className="px-5 py-4 bg-amber-500/10 text-amber-200 text-sm border-y border-amber-500/30">
          <p className="font-semibold mb-2">Champs manquants :</p>
          <ul className="list-disc list-inside space-y-1">
            {variant.validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {variant.error && (
        <div className="px-5 py-3 bg-red-500/10 border-y border-red-500/30 text-sm text-red-200">
          {variant.error}
        </div>
      )}

      <div className="p-5 space-y-4">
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

          {variant.stats && (
            <div className="flex flex-wrap gap-2 text-xs text-slate-400">
              <span className="px-2 py-1 rounded-lg bg-slate-800/80">Prompt : {variant.stats.promptLength} car.</span>
              <span className="px-2 py-1 rounded-lg bg-slate-800/80">Résultat : {variant.stats.responseLength} car.</span>
              <span className="px-2 py-1 rounded-lg bg-slate-800/80">{variant.stats.wordCount} mots</span>
            </div>
          )}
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
        </div>
      </div>
    </article>
  );
}
