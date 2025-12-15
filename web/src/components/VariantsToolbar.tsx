interface VariantsToolbarProps {
  onAddVariant: () => void;
}

export function VariantsToolbar({ onAddVariant }: VariantsToolbarProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h2 className="text-2xl font-medium text-white">Variantes de prompt</h2>
        <p className="text-sm text-slate-400">Configurez autant de variantes que nécessaire et générez-les individuellement ou en lot.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button onClick={onAddVariant} className="px-4 py-2 rounded-xl border border-slate-700 hover:border-slate-500 text-sm font-medium">
          Ajouter une variante
        </button>
      </div>
    </div>
  );
}
