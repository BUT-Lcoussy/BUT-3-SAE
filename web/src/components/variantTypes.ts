export const TARGET_OPTIONS = [
  "Grand public adulte",
  "Enfants (6–12 ans)",
  "Adolescents (13–17 ans)",
  "Familles",
  "Amis du musée",
];

export type VariantStatus = "idle" | "pending" | "success" | "error";

export interface VariantStats {
  promptLength: number;
  responseLength: number;
  wordCount: number;
  messageCompliance: boolean;
}

export interface VariantAnnotation {
  id: string;
  start: number;
  end: number;
  text: string;
  sentiment: "like" | "dislike";
  comment: string;
}

export interface VariantScores {
  role: number | null;
  target: number | null;
  task: number | null;
  constraints: number | null;
  outputFormat: number | null;
}

export interface Variant {
  id: string;
  dbId?: number;
  iterationId?: number;
  name: string;
  modelTitle: string;
  role: string;
  target: string;
  task: string;
  constraints: string;
  outputFormat: string;
  status: VariantStatus;
  error?: string;
  generatedText?: string;
  collapsed: boolean;
  validated: boolean;
  validationErrors: string[];
  stats?: VariantStats;
  userFeedback?: "like" | "dislike" | null;
  userComment?: string;
  annotations: VariantAnnotation[];
  scores: VariantScores;
  locked: boolean;
}

export type VariantEditableField =
  | "name"
  | "modelTitle"
  | "role"
  | "target"
  | "task"
  | "constraints"
  | "outputFormat";

export const DEFAULT_ROLE =
  "Tu es un avatar narrateur pour une application mobile de visite de musée. Ton ton est chaleureux et accessible.";
export const DEFAULT_TASK =
  "Rédige une anecdote captivante à partir des informations fournies, en soulignant ce qui peut surprendre le visiteur.";
export const DEFAULT_CONSTRAINTS =
  "- Respecter strictement le texte source.\n- Ne jamais inventer des faits.\n- Courtes phrases pour rester dynamique.";
export const DEFAULT_FORMAT =
  "Anecdote de 1 à 3 paragraphes. Un paragraphe correspond à un message de chat de 60 à 100 caractères maximum.";

const generateId = () => Math.random().toString(36).slice(2, 10);

export const createVariant = (position: number, overrides: Partial<Variant> = {}): Variant => ({
  id: overrides.id ?? generateId(),
  dbId: overrides.dbId,
  iterationId: overrides.iterationId,
  name: overrides.name ?? `Variante ${position}`,
  modelTitle: overrides.modelTitle ?? `Variante ${position}`,
  role: overrides.role ?? DEFAULT_ROLE,
  target: overrides.target ?? "",
  task: overrides.task ?? DEFAULT_TASK,
  constraints: overrides.constraints ?? DEFAULT_CONSTRAINTS,
  outputFormat: overrides.outputFormat ?? DEFAULT_FORMAT,
  status: overrides.status ?? "idle",
  error: overrides.error,
  generatedText: overrides.generatedText ?? "",
  collapsed: overrides.collapsed ?? false,
  validated: overrides.validated ?? false,
  validationErrors: overrides.validationErrors ?? [],
  stats: overrides.stats,
  userFeedback: overrides.userFeedback ?? null,
  userComment: overrides.userComment ?? "",
  annotations: overrides.annotations ?? [],
  scores: overrides.scores ?? {
    role: null,
    target: null,
    task: null,
    constraints: null,
    outputFormat: null,
  },
  locked: overrides.locked ?? false,
});

export const buildPrompt = (variant: Variant, texteSource: string) => {
  const lines = [
    `Rôle : ${variant.role.trim()}`,
    "",
    `Cible : ${variant.target.trim()}`,
    "",
    `Tâche : ${variant.task.trim()}`,
    "",
    "Contraintes :",
    variant.constraints.trim(),
    "",
    "Format de sortie :",
    variant.outputFormat.trim(),
    "",
    "Texte source :",
    texteSource.trim(),
  ];

  return lines.join("\n").trim();
};

export const validateVariant = (variant: Variant, texteSource: string) => {
  const errors: string[] = [];

  if (!texteSource.trim()) {
    errors.push("Le texte source est obligatoire avant de générer.");
  }

  if (!variant.role.trim()) {
    errors.push("Le champ Rôle est obligatoire.");
  }

  if (!variant.task.trim()) {
    errors.push("Le champ Tâche est obligatoire.");
  }

  if (!variant.outputFormat.trim()) {
    errors.push("Le Format de sortie est obligatoire.");
  }

  return errors;
};
