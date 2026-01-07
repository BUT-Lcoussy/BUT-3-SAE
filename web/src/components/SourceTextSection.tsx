import type { ChangeEvent } from "react";

interface SourceTextSectionProps {
  value: string;
  locked?: boolean;
  lockedMessage?: string;
  onChange: (value: string) => void;
}

export function SourceTextSection({ value, locked = false, lockedMessage, onChange }: SourceTextSectionProps) {
  const characters = value.trim().length;
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    if (locked) return;
    onChange(event.target.value);
  };

  return (
    <section className="bg-slate-900/60 rounded-2xl border border-slate-800 p-6 shadow-xl shadow-slate-900/30 space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-2xl font-medium text-white">Texte Source</h2>
            {locked && (
              <span className="text-xs px-3 py-1 rounded-full border border-amber-500/40 text-amber-200 bg-amber-500/10 flex items-center gap-1">
                <span aria-hidden="true">🔒</span> Verrouillé
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">Texte documentaire commun à toutes les variantes.</p>
        </div>
        <span className="text-sm text-slate-400">{characters} caractères</span>
      </div>
      {locked && lockedMessage && <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/40 rounded-xl px-4 py-2">{lockedMessage}</p>}
      <textarea
        value={value}
        onChange={handleChange}
        disabled={locked}
        placeholder="Saisissez ici la matière documentaire partagée par toutes les variantes..."
        className={`w-full min-h-[180px] rounded-xl border border-slate-700 bg-slate-900/80 p-4 text-base text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          locked ? "opacity-60 cursor-not-allowed" : ""
        }`}
      />
    </section>
  );
}
