interface VariantsToolbarProps {
  onAddVariant: () => void;
}

export function VariantsToolbar({ onAddVariant }: VariantsToolbarProps) {
  const handleClick = () => {
    onAddVariant();
  };

  return (
    <div className="flex w-full justify-end">
      <button
        onClick={handleClick}
        className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium transition-all hover:border-slate-500"
      >
        Ajouter une variante
      </button>
    </div>
  );
}
