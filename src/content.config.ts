import { inventory } from "../scripts/inventory.mjs";
if (process.env.ML_FIXTURES !== "1") inventory();
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { schema } from "./lib/model.mjs";
const base =
  process.env.ML_FIXTURES === "1" ? "tests/fixtures" : "src/content/articles";
export const collections = {
  articles: defineCollection({
    loader: glob({ base, pattern: "*/index.{md,mdx}" }),
    schema,
  }),
};
