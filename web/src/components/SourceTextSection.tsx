interface SourceTextSectionProps {
  value: string;
  onChange: (value: string) => void;
}

export function SourceTextSection({ value, onChange }: SourceTextSectionProps) {
  const characters = value.trim().length;

  return (
    <section className="bg-slate-900/60 rounded-2xl border border-slate-800 p-6 shadow-xl shadow-slate-900/30">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-medium text-white">Texte Source</h2>
          <p className="text-sm text-slate-400">Texte documentaire commun à toutes les variantes (injecté dans “Texte source :”).</p>
        </div>
        <span className="text-sm text-slate-400">{characters} caractères</span>
      </div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Saisissez ici la matière documentaire partagée par toutes les variantes..."
        className="w-full min-h-[180px] rounded-xl border border-slate-700 bg-slate-900/80 p-4 text-base text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </section>
  );
}
