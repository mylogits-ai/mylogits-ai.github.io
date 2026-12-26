import { inventory, parseInventory } from "../scripts/inventory.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { createHash } from "node:crypto";
test("Production inventory, linked assets, manuscript mutation and private markers", (t) => {
  const root = fs.mkdtempSync(os.tmpdir() + "/ml-pub-"),
    base = root + "/articles",
    m = root + "/list",
    path = base + "/unit/";
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path, { recursive: true });
  const hash = (s) => createHash("sha256").update(s).digest("hex");
  const run = () => inventory(base, m);
  const list = (o) => fs.writeFileSync(m, JSON.stringify(o));
  list({});
  fs.writeFileSync(path + "index.mdx", "x");
  assert.throws(run);
  fs.writeFileSync(path + "data.csv", "a");
  list({ "unit/index.mdx": hash("x"), "unit/data.csv": hash("a") });
  run();
  for (const [file, initial] of [
    ["index.mdx", "x"],
    ["data.csv", "a"],
  ]) {
    fs.writeFileSync(path + file, "changed");
    assert.throws(run);
    fs.writeFileSync(path + file, initial);
  }
  for (const n of ["secret.txt", "approval.json"]) {
    fs.writeFileSync(path + n, "x");
    assert.throws(run);
    fs.unlinkSync(path + n);
  }
  fs.linkSync(path + "data.csv", root + "/alias");
  assert.throws(run);
  fs.unlinkSync(root + "/alias");
  fs.symlinkSync(m, path + "extra.csv");
  assert.throws(run);
  fs.unlinkSync(path + "extra.csv");
  for (const body of ["Synthetic test", "researchId: X"]) {
    fs.writeFileSync(path + "index.mdx", body);
    list({ "unit/index.mdx": hash(body), "unit/data.csv": hash("a") });
    assert.throws(run);
  }
});

const decode = (s) => parseInventory(Buffer.from(s));
const a = "a".repeat(64),
  b = "b".repeat(64);
const entry = (digest) => '"unit/index.mdx":"' + digest + '"';
test("Empty production inventory with formatting whitespace", () => {
  assert.deepEqual(decode(" \r\n{\t}\n"), {});
});
test("Literal inventory supports multiple entries in either order", () => {
  const record = { "unit-2/plot_A.png": a, "unit-2/index.md": b };
  assert.deepEqual(decode(JSON.stringify(record, null, 2)), record);
  assert.deepEqual(
    decode(
      JSON.stringify(Object.fromEntries(Object.entries(record).reverse())),
    ),
    record,
  );
});
for (const [label, raw] of [
  ["identical duplicate", "{" + entry(a) + "," + entry(a) + "}"],
  ["conflict first", "{" + entry(b) + "," + entry(a) + "}"],
  ["conflict last", "{" + entry(a) + "," + entry(b) + "}"],
  [
    "escaped alias",
    "{" + entry(a) + "," + entry(a).replace("unit", "\\u0075nit") + "}",
  ],
  ["escaped slash", "{" + entry(a).replace("/", "\\/") + "}"],
  ["malformed UTF-8", Buffer.from([0x7b, 0xff, 0x7d])],
  ["UTF-8 BOM", "\ufeff{}"],
  ["trailing comma", '{"unit/index.md":0,}'],
  ["unexpected metadata", '{"approval":true}'],
  ["nested duplicate", '{"unit/index.md":{"x":0,"x":0}}'],
  ...["[]", "null", "true", "0", '""'].map((v) => ["wrong root " + v, v]),
  ...[
    a.slice(1),
    a + "0",
    a.toUpperCase(),
    "z".repeat(64),
    a + "\n",
    false,
    null,
    42,
    {},
    [],
  ].map((v, i) => [
    "invalid digest " + i,
    JSON.stringify({ "unit/index.md": v }),
  ]),
  ...[
    "../index.md",
    "unit/../index.md",
    "/unit/index.md",
    "unit//index.md",
    "unit\\index.md",
    "Unit/index.md",
    "synthetic-item/index.md",
    "unit/ledger.json",
    "unit/file.js",
    "unit/%2e.png",
    "unit/index.md ",
    "unit/index.md\n",
    "unit/a b.csv",
  ].map((v, i) => ["invalid path " + i, JSON.stringify({ [v]: a })]),
])
  test("Reject " + label, () => assert.throws(() => decode(raw)));
