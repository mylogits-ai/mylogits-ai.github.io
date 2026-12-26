import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { createHash } from "node:crypto";
import { schema, unique } from "../src/lib/model.mjs";
import { examine } from "../src/lib/source.mjs";
import { load } from "../scripts/content.mjs";
import { validate } from "../scripts/output.mjs";
const sample = {
  title: "Test",
  category: "llms",
  author: "A",
  topics: ["softmax"],
  summary: "Test",
  kind: "tutorial",
  published: "2025-01-01",
  reviewed: "2025-01-01",
  prerequisites: [],
  difficulty: "beginner",
  slug: "abc",
};
for (const [name, patch] of Object.entries({
  "missing title": { title: undefined },
  "wrong type": { topics: "softmax" },
  "unsupported category": { category: "research-lab" },
  "duplicate tag": { topics: ["softmax", "softmax"] },
  "incomplete series": { series: "Test" },
  "invalid part": { series: "Test", part: 0 },
  "revision before publication": { updated: "2024-01-01" },
  "future review": { reviewed: "2999-01-01" },
  "impossible date": { reviewed: "2025-02-29" },
  "authored reading time": { readingTime: 2 },
  "asset traversal": { cover: { alt: "alt", path: "../secret.png" } },
}))
  test(name, () => {
    schema.parse(sample);
    assert.throws(() => schema.parse({ ...sample, ...patch }));
  });
test("duplicate slug", () =>
  assert.throws(() => unique([sample, sample]), /Duplicate slug/));
test("duplicate series position", () =>
  assert.throws(
    () =>
      unique(["a", "b"].map((slug) => ({ slug, part: 1, series: "Series" }))),
    /Duplicate series/,
  ));
for (const [name, body] of Object.entries({
  "unsupported math": "Bad $\\badcommand{x}$",
  "unbalanced expression": "Bad $\\frac{1}$",
  "missing delimiter": "Bad $x",
  "unclosed display": "Bad\n\n$$\nx",
  "arbitrary import": 'import fs from "node:fs"\n\nText',
  "executable expression": "Text {process.env.SECRET}",
  "unlisted component": "Text <Other />",
  "dynamic property": "Text <Demo x={1} />",
  "external resource": "Text ![alt](../private.png)",
}))
  test(name, () => assert.throws(() => examine(body, true)));
test("prose only", () =>
  assert.equal(
    examine("word ".repeat(200) + "$x$ \n\n~~~py\nprint(1)\n~~~", false),
    1,
  ));
test("reading time rounding", () =>
  assert.equal(examine("word ".repeat(201), false), 2));
test("positive records", () => assert.equal(load("tests/fixtures").length, 2));
function temp(t) {
  const dir = fs.mkdtempSync(os.tmpdir() + "/ml-test-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test("missing asset", (t) => {
  const dir = temp(t);
  fs.cpSync("tests/fixtures", dir, { recursive: true });
  fs.unlinkSync(dir + "/layout-check/sample.csv");
  assert.throws(() => load(dir), /Missing or unlisted/);
});
for (const [name, change, message] of [
  [
    "unexpected output",
    (dir) => fs.writeFileSync(dir + "/secret.txt", ""),
    /Unexpected file/,
  ],
  [
    "broken anchor",
    (dir) =>
      fs.appendFileSync(dir + "/index.html", '<a href="#absent">missing</a>'),
    /Broken anchor/,
  ],
  [
    "broken link",
    (dir) =>
      fs.appendFileSync(dir + "/index.html", '<a href="/absent/">missing</a>'),
    /Broken link/,
  ],
  [
    "fixture marker",
    (dir) => fs.appendFileSync(dir + "/index.html", "Synthetic fixture"),
    /Fixture leak/,
  ],
])
  test(name, (t) => {
    const dir = temp(t);
    fs.cpSync("dist", dir, { recursive: true });
    change(dir);
    assert.throws(() => validate(dir), message);
  });
test("editable logo checksums", () => {
  for (const [name, hash] of Object.entries({
    "logo.svg":
      "f4933a2f9dd6f2b4efc96cb5a5aef915517ecc417d00ac279158724c6b5b14a9",
    "logo_min.svg":
      "08af8fdd26a34e73d92d79b029cc43eba4bbf79bab006d0d5c8c9c9937367d48",
  }))
    assert.equal(
      createHash("sha256").update(fs.readFileSync(name)).digest("hex"),
      hash,
    );
});
test("the shared vocabulary covers each category and production still requires real dates", async () => {
  const { categories, vocabulary, topics, articleFields } =
    await import("../src/lib/model.mjs");
  assert.deepEqual(Object.keys(categories), Object.keys(vocabulary));
  assert.equal(topics.length, new Set(topics).size);
  const { published, reviewed, ...fields } = sample;
  articleFields.parse(fields);
  for (const topic of topics) schema.parse({ ...sample, topics: [topic] });
  for (const patch of [
    {},
    { published },
    { reviewed },
    { published, reviewed, state: "Drafting" },
  ])
    assert.throws(() => schema.parse({ ...fields, ...patch }));
});
