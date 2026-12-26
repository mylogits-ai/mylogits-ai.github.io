import test from "node:test";
import assert from "node:assert/strict";
import { examine } from "../src/lib/source.mjs";
import { optimize } from "svgo";
import { validate } from "../scripts/output.mjs";
import { cssResources, candidates } from "../scripts/resources.mjs";
import fs from "node:fs";
import os from "node:os";
const intro = 'import Demo from "@components/Demo.astro"\n\nTest\n\n';
const first = '<Demo instance="a" />';
test("Independent component instances", () =>
  examine(intro + first + '\n\n<Demo instance="b" />', true));
for (const [name, src] of Object.entries({
  duplicate: intro + first + "\n\n" + first,
  missing: intro + "<Demo />",
  unimported: "Test\n\n" + first,
  alias: intro.replace("import Demo", "import Other") + first,
  attr: intro + '<Demo instance="a" title="bad" />',
  event: intro + '<Demo instance="a" onclick="bad" />',
  expression: intro + '<Demo instance={"a"} />',
  spread: intro + "<Demo {...props} />",
  invalid: intro + '<Demo instance="../x" />',
  nested: intro + '<Demo instance="a">text</Demo>',
}))
  test("Reject component " + name, () =>
    assert.throws(() => examine(src, true)),
  );
for (const [name, expr] of Object.entries({
  escaped: String.raw`Literal \$ and \$5, with \$10.50.`,
  currency: "Budget $12.50 today",
  inline: "$a+b$ and $c^2$",
  code: "`$and$$`",
  block: '~~~py\nprint("$not-math$ and $$ and $")\n~~~',
  display: "$$\n\\frac{1}{2}\n$$",
  multiline: "$$\na +\nb = c\n$$",
  matrix: "$$\n\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}\n$$",
  aligned: "$$\n\\begin{aligned}\na&=1\\\\\nb&=2\n\\end{aligned}\n$$",
}))
  test("Markdown + MDX " + name, () => {
    for (const mdx of [true, false])
      assert.equal(examine("Check\n\n" + expr, mdx), 1);
  });
for (const bad of [
  "$2 + x",
  "$\\notRealCommand{x}$",
  "$$\nx",
  "$$\n\\begin{matrix}1&2\n$$",
  "$x",
  "$$\n\\frac{x}\n$$",
  "$x_{2$",
])
  test("Malformed " + JSON.stringify(bad), () => {
    for (const mdx of [true, false])
      assert.throws(() => examine("Check\n\n" + bad, mdx));
  });
test("SVGO selector parsing, combinators and DOM traversal", () => {
  const { data } = optimize(
    '<svg xmlns="http://www.w3.org/2000/svg"><style>g > rect.hot {fill:red} rect + circle[data-k="b"]{fill:blue}</style><g><rect class="hot" width="5" height="2"/><circle data-k="b" r="1"/></g></svg>',
  );
  assert.match(data, /fill:red/);
  assert.match(data, /fill:(blue|#00f)/);
  assert.doesNotMatch(data, /<style>/);
});
test("CSS resources and srcset", () => {
  assert.deepEqual(
    cssResources(
      '@import "a.css"; .a{--a:url(i.svg);background:image-set("p.png" 1x,url(a.webp) 2x)}',
    ),
    ["a.css", "i.svg", "p.png", "a.webp"],
  );
  assert.deepEqual(candidates("/a.png 300w, /b.png 600w"), [
    "/a.png",
    "/b.png",
  ]);
  assert.throws(() => candidates("/a.png 1x, /b.png 1x"));
});
for (const [name, html, css, valid] of [
  [
    "responsive candidates",
    '<img srcset="/brand/mark-dark.svg 1x, /brand/mark-light.svg 2x">',
    "a{background:url(../brand/mark-light.svg?v=1)}",
    true,
  ],
  [
    "missing second candidate",
    '<img srcset="/brand/mark-dark.svg 1x, /bad.svg 2x">',
    "",
  ],
  [
    "remote candidate",
    '<source srcset="/brand/mark-dark.svg 1x, https://example.org/b.png 2x">',
    "",
  ],
  ["inline CSS", '<div style="background:url(/bad.png)"></div>', ""],
  ["style element", "<style>a{background:url(/bad.svg)}</style>", ""],
  ["remote CSS", "", '@import "https://example.org/a.css";'],
  ["missing relative CSS image", "", "a{background:url(../brand/bad.svg)}"],
])
  test(name, (t) => {
    const dir = fs.mkdtempSync(os.tmpdir() + "/ml-check-");
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    fs.cpSync("dist", dir, { recursive: true });
    fs.appendFileSync(dir + "/index.html", html);
    const folder = dir + "/_astro/";
    fs.appendFileSync(
      folder + fs.readdirSync(folder).find((f) => f.endsWith(".css")),
      css,
    );
    if (valid) validate(dir);
    else assert.throws(() => validate(dir), /Broken link|External/);
  });
