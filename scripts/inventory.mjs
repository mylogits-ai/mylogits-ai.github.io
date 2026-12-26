import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

function checkSlug(slug) {
  assert(
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
      !/^(synthetic|fixture|layout-check|markdown-check)(-|$)/i.test(slug),
    "Forbidden article identifier",
  );
}
function checkName(n) {
  assert(
    /^(index\.mdx?|[a-zA-Z0-9_-]+\.(png|jpg|webp|ipynb|py|pdf|csv|txt|json))$/.test(
      n,
    ) &&
      !/^(meta|proof|ledger|approval|decision|manifest|review|research)\./i.test(
        n,
      ),
    "Forbidden file",
  );
}

// The schema admits only literal ASCII strings with no whitespace or escapes.
// A duplicate loses a member under JSON.parse, so cannot round-trip intact.
export function parseInventory(bytes) {
  const text = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes);
  const entries = JSON.parse(text);
  assert(
    entries !== null && typeof entries === "object" && !Array.isArray(entries),
    "Expected publication map",
  );
  for (const [path, digest] of Object.entries(entries)) {
    const parts = path.split("/");
    assert.equal(parts.length, 2, "Expected slug/filename");
    checkSlug(parts[0]);
    checkName(parts[1]);
    assert(
      typeof digest === "string" && /^[0-9a-f]{64}$/.test(digest),
      "Invalid SHA-256",
    );
  }
  // Only JSON formatting whitespace can be insignificant under this schema.
  assert(
    text.replace(/[ \r\n\t]/g, "") === JSON.stringify(entries),
    "Duplicate or nonliteral publication entry",
  );
  return entries;
}

export function inventory(
  base = "src/content/articles",
  manifest = "publication.json",
) {
  const found = {};
  const regular = (f) => {
    const s = fs.lstatSync(f);
    assert(s.isFile() && s.nlink === 1, "Linked publication file");
    return fs.readFileSync(f);
  };
  const listed = parseInventory(regular(manifest));
  const folder = (f) => {
    assert(fs.lstatSync(f).isDirectory(), "Invalid article directory");
    return fs.readdirSync(f);
  };
  if (fs.existsSync(base)) {
    for (const slug of folder(base)) {
      checkSlug(slug);
      const names = folder(base + "/" + slug);
      assert.equal(names.filter((n) => /^index\.mdx?$/.test(n)).length, 1);
      for (const n of names) {
        checkName(n);
        const key = slug + "/" + n,
          buf = regular(base + "/" + key);
        if (!/\.(png|jpg|webp|pdf)$/.test(n))
          assert(
            !/DRAFT-M\d-|RECORD-M\d-|synthetic (?:test|fixture)|"editorialApproval"\s*:|^\s*(?:researchId|editorialApproval|privateNote)\s*:/im.test(
              buf.toString(),
            ),
            "Private or synthetic material",
          );
        found[key] = createHash("sha256").update(buf).digest("hex");
      }
    }
  }
  assert.deepEqual(found, listed, "Publication inventory mismatch");
}
