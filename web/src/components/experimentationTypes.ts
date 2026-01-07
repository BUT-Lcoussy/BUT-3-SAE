import { createVariant, type Variant } from "./variantTypes";

const generateId = () => Math.random().toString(36).slice(2, 10);

export interface Experimentation {
  id: string;
  dbId?: number;
  name: string;
  texteSource: string;
  sourceLocked: boolean;
  variants: Variant[];
  variantCounter: number;
  selectedModel: string;
  collapsed: boolean;
  temperature: number;
  maxIter: number;
}

export const createExperimentation = (index: number, defaultModel: string): Experimentation => ({
  id: generateId(),
  name: `Expérimentation ${index}`,
  texteSource: "",
  sourceLocked: false,
  variants: [createVariant(1)],
  variantCounter: 1,
  selectedModel: defaultModel,
  collapsed: false,
  temperature: 0.7,
  maxIter: 2,
});
