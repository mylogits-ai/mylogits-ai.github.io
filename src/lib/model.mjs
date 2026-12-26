import { z } from "zod";
export const categories = {
  mathematics: [
    "Mathematical Foundations",
    "Linear algebra, probability, calculus and optimization.",
  ],
  "machine-learning": [
    "Machine Learning",
    "Statistical learning, generalization and model evaluation.",
  ],
  "deep-learning": [
    "Deep Learning",
    "Neural architectures, gradient methods and training dynamics.",
  ],
  llms: [
    "Large Language Models",
    "Tokenization, attention, inference and alignment.",
  ],
  "multimodal-ai": [
    "Multimodal AI",
    "Learning across text, images, audio and video.",
  ],
};
const text = z
  .string()
  .trim()
  .min(1)
  .refine((s) => !s.includes("<") && !/^(todo|tbd)$/i.test(s));
const file = z
  .string()
  .regex(/^[a-zA-Z0-9_-]+\.(?:png|webp|jpg|ipynb|py|pdf|csv|txt|json)$/);
export const vocabulary = {
  mathematics: ["linear-algebra", "probability", "calculus", "optimization"],
  "machine-learning": [
    "regression",
    "classification",
    "generalization",
    "evaluation",
  ],
  "deep-learning": [
    "neural-networks",
    "backpropagation",
    "softmax",
    "cross-entropy",
  ],
  llms: ["tokenization", "attention", "transformers", "language-modeling"],
  "multimodal-ai": [
    "embeddings",
    "contrastive-learning",
    "vision-language",
    "retrieval",
  ],
};
export const topics = Object.values(vocabulary).flat();
const core = z.strictObject({
  title: text,
  summary: text,
  author: text,
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  category: z.enum(Object.keys(categories)),
  topics: z
    .array(z.enum(topics))
    .min(1)
    .refine((a) => new Set(a).size === a.length),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  prerequisites: z.array(text),
  kind: z.enum(["tutorial", "derivation", "experiment", "paper-review"]),
  published: z.iso.date(),
  reviewed: z.iso.date(),
  updated: z.iso.date().optional(),
  series: text.optional(),
  part: z.number().int().positive().optional(),
  cover: z
    .strictObject({ path: file.regex(/\.(png|webp|jpg)$/), alt: text })
    .optional(),
  resources: z
    .array(z.strictObject({ path: file, label: text }))
    .min(1)
    .optional(),
});
export const articleFields = core.omit({
  published: true,
  reviewed: true,
  updated: true,
});
export const schema = core
  .refine((d) => Boolean(d.series) === Boolean(d.part), "Incomplete series")
  .refine(
    (d) =>
      d.reviewed <= new Date().toISOString().slice(0, 10) &&
      (!d.updated || d.updated >= d.published),
    "Invalid chronology",
  )
  .refine(
    (d) =>
      new Set(d.resources?.map((r) => r.path)).size ===
      (d.resources?.length ?? 0),
    "Duplicate resource",
  );
export function unique(records) {
  const slugs = new Set(),
    parts = new Set();
  for (const d of records) {
    if (slugs.has(d.slug)) throw Error("Duplicate slug");
    slugs.add(d.slug);
    const key = JSON.stringify([d.series, d.part]);
    if (d.series && parts.has(key)) throw Error("Duplicate series part");
    parts.add(key);
  }
}
