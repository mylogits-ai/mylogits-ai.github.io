import { getCollection, type CollectionEntry } from "astro:content";
import { categories } from "./model.mjs";
export type Entry = CollectionEntry<"articles">;
export const catalog = async () =>
  (await getCollection("articles")).sort((a, b) =>
    b.data.published.localeCompare(a.data.published),
  );
export const label = (id: string) =>
  categories[id as keyof typeof categories][0];
export const url = (entry: Entry) => "/articles/" + entry.data.slug + "/";
