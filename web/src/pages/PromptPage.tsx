import { useEffect, useRef, useState } from "react";
import "./PromptPage.css";
import { SourceTextSection } from "../components/SourceTextSection";
import { VariantsToolbar } from "../components/VariantsToolbar";
import { VariantCard } from "../components/VariantCard";
import {
  buildPrompt,
  createVariant,
  validateVariant,
  type Variant,
  type VariantEditableField,
  type VariantStats,
} from "../components/variantTypes";

const API_URL = "http://localhost:8000/api/chat";

export function PromptPage() {
  const [texteSource, setTexteSource] = useState("");
  const [variants, setVariants] = useState<Variant[]>(() => [createVariant(1)]);
  const [variantCounter, setVariantCounter] = useState(1);
  const [copiedInfo, setCopiedInfo] = useState<{ variantId: string; type: "prompt" | "result" } | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);


  const updateVariant = (variantId: string, updater: (variant: Variant) => Variant) => {
    setVariants((prev) => prev.map((variant) => (variant.id === variantId ? updater(variant) : variant)));
  };

  const handleVariantFieldChange = (variantId: string, field: VariantEditableField, value: string) => {
    updateVariant(variantId, (variant) => {
      const updated = { ...variant, [field]: value } as Variant;
      if (variant.validationErrors.length > 0) {
        return { ...updated, validationErrors: validateVariant(updated, texteSource) };
      }
      return updated;
    });
  };

  const addVariant = () => {
    const nextIndex = variantCounter + 1;
    setVariantCounter(nextIndex);
    setVariants((prev) => [...prev, createVariant(nextIndex)]);
  };

  const removeVariant = (variantId: string) => {
    setVariants((prev) => {
      const filtered = prev.filter((variant) => variant.id !== variantId);
      if (filtered.length === 0) {
        const nextIndex = variantCounter + 1;
        setVariantCounter(nextIndex);
        return [createVariant(nextIndex)];
      }
      return filtered;
    });
  };

  const duplicateVariant = (variantId: string) => {
    const sourceVariant = variants.find((variant) => variant.id === variantId);
    if (!sourceVariant) return;

    const nextIndex = variantCounter + 1;
    setVariantCounter(nextIndex);
    setVariants((prev) => [
      ...prev,
      createVariant(nextIndex, {
        ...sourceVariant,
        name: `${sourceVariant.name} (copie)`,
        collapsed: false,
        status: "idle",
        generatedText: "",
        error: undefined,
        validationErrors: [],
        stats: undefined,
      }),
    ]);
  };

  const toggleVariantCollapse = (variantId: string) => {
    updateVariant(variantId, (variant) => ({ ...variant, collapsed: !variant.collapsed }));
  };

  const handleCopy = async (text: string, info: { variantId: string; type: "prompt" | "result" }) => {
    try {
      await navigator.clipboard.writeText(text);
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      setCopiedInfo(info);
      copyTimeoutRef.current = window.setTimeout(() => setCopiedInfo(null), 2000);
    } catch (error) {
      console.error("Erreur lors de la copie", error);
    }
  };

  const handleGenerateVariant = async (variantId: string) => {
    const targetVariant = variants.find((variant) => variant.id === variantId);
    if (!targetVariant) return;

    const validationErrors = validateVariant(targetVariant, texteSource);
    if (validationErrors.length > 0) {
      updateVariant(variantId, (variant) => ({
        ...variant,
        validationErrors,
        status: variant.status === "pending" ? "idle" : variant.status,
      }));
      return;
    }

    const prompt = buildPrompt(targetVariant, texteSource);

    updateVariant(variantId, (variant) => ({
      ...variant,
      status: "pending",
      error: undefined,
      validationErrors: [],
    }));

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "PromptPagelication/json" },
        body: JSON.stringify({
          message: prompt,
          llm_id: 1,
          variant_id: variantId,
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'PromptPageel à l'API");
      }

      const payload = await response.json();
      const generatedText = (payload?.response as string | undefined) ?? "";
      const stats: VariantStats = {
        promptLength: prompt.length,
        responseLength: generatedText.length,
        wordCount: generatedText.trim() ? generatedText.trim().split(/\s+/).length : 0,
      };

      updateVariant(variantId, (variant) => ({
        ...variant,
        status: "success",
        generatedText,
        stats,
      }));
    } catch (error) {
      updateVariant(variantId, (variant) => ({
        ...variant,
        status: "error",
        generatedText: "",
        error: error instanceof Error ? error.message : "Erreur inconnue",
        stats: undefined,
      }));
    }
  };

  useEffect(
    () => () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    },
    [],
  );

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <header className="space-y-2">
          <p className="text-sm uppercase tracking-widest text-slate-400">Assistant de création d'annécdotes</p>
          <h1 className="text-4xl font-semibold text-white">
            Renseignez un texte documentaire commun, déclinez vos variantes et comparez les anecdotes générées.
          </h1>
        </header>

        <SourceTextSection value={texteSource} onChange={setTexteSource} />

        <section className="space-y-4">
          <VariantsToolbar onAddVariant={addVariant} />

          <div className="grid gap-6 grid-cols-1 xl:grid-cols-2">
            {variants.map((variant) => (
              <VariantCard
                key={variant.id}
                variant={variant}
                promptText={buildPrompt(variant, texteSource)}
                canGenerate={Boolean(texteSource.trim())}
                copiedInfo={copiedInfo}
                onFieldChange={handleVariantFieldChange}
                onGenerate={handleGenerateVariant}
                onDuplicate={duplicateVariant}
                onRemove={removeVariant}
                onToggleCollapse={toggleVariantCollapse}
                onCopy={handleCopy}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default PromptPage;
