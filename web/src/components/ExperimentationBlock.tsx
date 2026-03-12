import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type TouchEvent as ReactTouchEvent } from "react";
import { SourceTextSection } from "./SourceTextSection";
import { VariantsToolbar } from "./VariantsToolbar";
import { VariantCard } from "./VariantCard";
import { buildPrompt, type VariantEditableField, type VariantAnnotation, type VariantScores } from "./variantTypes";
import type { Experimentation } from "./experimentationTypes";

type CopyInfo = { variantId: string; type: "prompt" | "result" } | null;

interface ExperimentationBlockProps {
  experiment: Experimentation;
  index: number;
  modelOptions: string[];
  copiedInfo: CopyInfo;
  onRename: (experimentId: string, name: string) => void;
  onSelectModel: (experimentId: string, model: string) => void;
  onRemoveExperiment: (experimentId: string) => void;
  onToggleExperiment: (experimentId: string) => void;
  onChangeTemperature: (experimentId: string, value: number) => void;
  onChangeMaxIter: (experimentId: string, value: number) => void;
  onTextChange: (experimentId: string, texteSource: string) => void;
  onAddVariant: (experimentId: string) => void;
  onVariantFieldChange: (
    experimentId: string,
    variantId: string,
    field: VariantEditableField,
    value: string,
  ) => void;
  onGenerateVariant: (experimentId: string, variantId: string) => void;
  onDuplicateVariant: (experimentId: string, variantId: string) => void;
  onRemoveVariant: (experimentId: string, variantId: string) => void;
  onToggleVariant: (experimentId: string, variantId: string) => void;
  onToggleVariantValidation: (experimentId: string, variantId: string) => void;
  onCopy: (text: string, info: { variantId: string; type: "prompt" | "result" }) => void | Promise<void>;
  onRateVariant: (experimentId: string, variantId: string, isLike: boolean | null) => void;
  onCommentVariant: (experimentId: string, variantId: string, comment: string) => void;
  onAddAnnotation: (experimentId: string, variantId: string, annotation: VariantAnnotation) => void;
  onScoreVariant: (experimentId: string, variantId: string, field: keyof VariantScores, value: number | null) => void;
  onShareVariant: (experimentId: string, variantId: string) => Promise<string>;
}

const shouldIgnoreDrag = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(target.closest("button, input, textarea, select, a, label, [contenteditable='true']"));
};

export function ExperimentationBlock({
  experiment,
  index,
  modelOptions,
  copiedInfo,
  onRename,
  onSelectModel,
  onRemoveExperiment,
  onToggleExperiment,
  onChangeTemperature,
  onChangeMaxIter,
  onTextChange,
  onAddVariant,
  onVariantFieldChange,
  onGenerateVariant,
  onDuplicateVariant,
  onRemoveVariant,
  onToggleVariant,
  onToggleVariantValidation,
  onCopy,
  onRateVariant,
  onCommentVariant,
  onAddAnnotation,
  onScoreVariant,
  onShareVariant,
}: ExperimentationBlockProps) {
  const variantRowRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{ startX: number; scrollLeft: number; isDragging: boolean }>({
    startX: 0,
    scrollLeft: 0,
    isDragging: false,
  });

  useEffect(() => {
    const element = variantRowRef.current;
    if (!element) return;

    const updateScrollState = () => {
      setCanScrollLeft(element.scrollLeft > 0);
      setCanScrollRight(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
    };

    updateScrollState();
    element.addEventListener("scroll", updateScrollState);
    window.addEventListener("resize", updateScrollState);
    return () => {
      element.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [experiment.variants.length]);

  const scrollVariants = (direction: "left" | "right") => {
    const element = variantRowRef.current;
    if (!element) return;
    const delta = element.clientWidth * 0.85;
    element.scrollBy({
      left: direction === "left" ? -delta : delta,
      behavior: "smooth",
    });
  };

  const startDrag = (clientX: number) => {
    const element = variantRowRef.current;
    if (!element) return;
    dragStateRef.current = {
      startX: clientX,
      scrollLeft: element.scrollLeft,
      isDragging: true,
    };
    setIsDragging(true);
  };

  const dragTo = (clientX: number) => {
    const element = variantRowRef.current;
    if (!element || !dragStateRef.current.isDragging) return;
    const dx = clientX - dragStateRef.current.startX;
    element.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const stopDrag = () => {
    if (!dragStateRef.current.isDragging) return;
    dragStateRef.current.isDragging = false;
    setIsDragging(false);
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (shouldIgnoreDrag(event.target)) return;
    event.preventDefault();
    startDrag(event.clientX);
  };

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDragging) return;
    event.preventDefault();
    dragTo(event.clientX);
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 0 || shouldIgnoreDrag(event.target)) return;
    event.preventDefault();
    startDrag(event.touches[0].clientX);
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDragging || event.touches.length === 0) return;
    event.preventDefault();
    dragTo(event.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    stopDrag();
  };

  const canGenerate = Boolean(experiment.texteSource.trim());
  const [showAddedMessage, setShowAddedMessage] = useState(false);

  const handleAddVariantClick = () => {
    onAddVariant(experiment.id);
    setShowAddedMessage(true);
    window.setTimeout(() => setShowAddedMessage(false), 1500);
  };

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/60 shadow-2xl">
      <div className="flex flex-col gap-4 border-b border-slate-800 p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <input
                value={experiment.name}
                onChange={(event) => onRename(experiment.id, event.target.value)}
                className="text-2xl font-semibold bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-lg px-2 py-1"
              />
              <span className="px-3 py-1 rounded-full text-xs bg-slate-800 text-slate-300 border border-slate-700">
                #{index + 1}
              </span>
            </div>
            <p className="text-sm text-slate-400">
              Configurez un modèle et ses variantes. 
            </p>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <label className="text-sm text-slate-400">Modèle</label>
            <select
              value={experiment.selectedModel}
              onChange={(event) => onSelectModel(experiment.id, event.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[240px]"
            >
              <option value="">Choisir un model</option>
              {modelOptions.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
            <button
              onClick={() => onRemoveExperiment(experiment.id)}
              className="px-3 py-1 rounded-lg border border-red-500/40 text-red-300 hover:border-red-400 text-sm"
            >
              Supprimer
            </button>
            <button
              onClick={() => onToggleExperiment(experiment.id)}
              className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 hover:border-slate-500 text-sm"
            >
              {experiment.collapsed ? "Déplier" : "Replier"}
            </button>
          </div>
        </div>
      </div>

      {!experiment.collapsed && (
        <div className="p-6 space-y-6">
          <div className="bg-slate-950/40 rounded-2xl border border-slate-800 p-5 space-y-4">
            <h3 className="text-lg font-semibold text-white">Paramètres du modèle</h3>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-slate-400">Température</label>
                  <span className="text-sm text-white">{experiment.temperature.toFixed(1)}</span>
                </div>
                <div className="px-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={experiment.temperature}
                    onChange={(event) => onChangeTemperature(experiment.id, Number(event.target.value))}
                    className="w-full accent-blue-500 h-1.5"
                  />
                </div>
                <p className="text-xs text-slate-500">Ajuste la créativité de la génération.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-slate-400">Nombre d'Itérations</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={experiment.maxIter}
                      onChange={(event) => onChangeMaxIter(experiment.id, Number(event.target.value))}
                      className="rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {[1, 2, 3, 4, 5].map((iter) => (
                        <option key={iter} value={iter}>
                          {iter}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-slate-400">itérations</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">Nombre d&rsquo;itérations autorisées pour le modèle.</p>
              </div>
            </div>
          </div>

          <SourceTextSection value={experiment.texteSource} onChange={(value) => onTextChange(experiment.id, value)} />

          <div className="space-y-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <h3 className="text-xl font-semibold text-white">Variantes</h3>
              <div className="flex items-center gap-3 justify-end w-full md:w-auto">
                <VariantsToolbar onAddVariant={handleAddVariantClick} />
              </div>
            </div>

            <div className="flex items-center gap-4 px-2 sm:px-4 lg:px-6">
              {experiment.variants.length > 2 && (
                <button
                  type="button"
                  aria-label="Voir les variantes précédentes"
                  onClick={() => scrollVariants("left")}
                  disabled={!canScrollLeft}
                  className="rounded-full bg-slate-900/70 border border-slate-700 text-white p-2 shadow-lg disabled:opacity-40"
                >
                  ←
                </button>
              )}
              <div
                ref={variantRowRef}
                className={`overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory flex-1 cursor-grab select-none ${
                  isDragging ? "cursor-grabbing" : ""
                }`}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={stopDrag}
                onMouseLeave={stopDrag}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
              >
                <div className="flex gap-8 sm:gap-10 lg:gap-12">
                  {experiment.variants.map((variant) => (
                    <div key={variant.id} className="min-w-[620px] max-w-[680px] flex-shrink-0 snap-start">
                      <VariantCard
                        variant={variant}
                        promptText={buildPrompt(variant, experiment.texteSource)}
                        canGenerate={canGenerate}
                        copiedInfo={copiedInfo}
                        onFieldChange={(variantId, field, value) =>
                          onVariantFieldChange(experiment.id, variantId, field, value)
                        }
                        onGenerate={(variantId) => onGenerateVariant(experiment.id, variantId)}
                        onDuplicate={(variantId) => onDuplicateVariant(experiment.id, variantId)}
                        onRemove={(variantId) => onRemoveVariant(experiment.id, variantId)}
                        onToggleCollapse={(variantId) => onToggleVariant(experiment.id, variantId)}
                        onToggleValidation={(variantId) => onToggleVariantValidation(experiment.id, variantId)}
                        onCopy={onCopy}
                        onRate={(isLike) => onRateVariant(experiment.id, variant.id, isLike)}
                        onComment={(comment) => onCommentVariant(experiment.id, variant.id, comment)}
                        onAddAnnotation={(variantId, annotation) => onAddAnnotation(experiment.id, variantId, annotation)}
                        onScoreChange={(variantId, field, value) => onScoreVariant(experiment.id, variantId, field, value)}
                        onShare={(variantId) => onShareVariant(experiment.id, variantId)}
                      />
                    </div>
                  ))}
                </div>
              </div>
              {experiment.variants.length > 2 && (
                <button
                  type="button"
                  aria-label="Voir les variantes suivantes"
                  onClick={() => scrollVariants("right")}
                  disabled={!canScrollRight}
                  className="rounded-full bg-slate-900/70 border border-slate-700 text-white p-2 shadow-lg disabled:opacity-40"
                >
                  →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
