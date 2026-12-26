import fs from "node:fs";
import { parse } from "yaml";
import { schema, unique } from "../src/lib/model.mjs";
import { examine } from "../src/lib/source.mjs";
export function load(base) {
  if (!fs.existsSync(base)) return [];
  if (!fs.lstatSync(base).isDirectory())
    throw Error("Expected real collection directory");
  const records = [];
  for (const dir of fs.readdirSync(base)) {
    const folder = base + "/" + dir;
    if (!fs.lstatSync(folder).isDirectory())
      throw Error("Unexpected entry " + folder);
    const files = fs.readdirSync(folder);
    for (const name of files)
      if (!fs.lstatSync(folder + "/" + name).isFile())
        throw Error("Unexpected link or directory");
    const index = files.filter((n) => /^index\.mdx?$/.test(n));
    if (index.length !== 1) throw Error("Expected one index per article");
    const raw = fs
      .readFileSync(folder + "/" + index[0], "utf8")
      .replaceAll("\r", "");
    const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) throw Error("Invalid frontmatter");
    const d = schema.parse(parse(match[1]));
    if (
      base === "src/content/articles" &&
      [d.published, d.updated].some(
        (date) => date > new Date().toISOString().slice(0, 10),
      )
    )
      throw Error("Future release blocked");
    const assets = [
      d.cover?.path,
      ...(d.resources ?? []).map((r) => r.path),
    ].filter(Boolean);
    if (
      assets.some((f) => !files.includes(f)) ||
      files.some((f) => !assets.includes(f) && f !== index[0])
    )
      throw Error("Missing or unlisted asset");
    examine(match[2], index[0].endsWith("x"));
    records.push({ ...d, dir, assets });
  }
  unique(records);
  for (const r of records) if (r.dir !== r.slug) throw Error("Slug mismatch");
  return records;
}
