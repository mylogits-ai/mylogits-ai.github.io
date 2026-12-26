import { candidates, cssResources } from "./resources.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { parse } from "parse5";
import { XMLValidator, XMLParser } from "fast-xml-parser";
import { categories } from "../src/lib/model.mjs";
import { load } from "./content.mjs";
import { pathToFileURL } from "node:url";
const origin = "https://mylogits.com";
const brand = [
  "favicon.svg",
  "social.png",
  ...["light", "dark"].flatMap((t) => [
    "logo-" + t + ".svg",
    "mark-" + t + ".svg",
  ]),
  ...[16, 24, 32, 48, 64].map((n) => "favicon-" + n + ".png"),
];
const fonts = [
  "katex-LICENSE.txt",
  ...["jetbrains-mono", "space-grotesk", "source-sans-3"].flatMap((n) => [
    n + ".woff2",
    n + "-LICENSE.txt",
  ]),
];
export function validate(root, fixture = false) {
  const records = load(fixture ? "tests/fixtures" : "src/content/articles");
  const routes = [
    "",
    "about/",
    "articles/",
    "research-lab/",
    ...Object.keys(categories).map((c) => "categories/" + c + "/"),
    ...records.map((r) => "articles/" + r.slug + "/"),
  ];
  const pages = [...routes.map((r) => r + "index.html"), "404.html"];
  const expected = new Set([
    ...pages,
    "rss.xml",
    "sitemap-index.xml",
    "sitemap-0.xml",
    ...brand.map((f) => "brand/" + f),
    ...fonts.map((f) => "fonts/" + f),
    ...records.flatMap((r) =>
      r.assets.map((f) => "articles/" + r.slug + "/" + f),
    ),
  ]);
  const read = (name) => fs.readFileSync(root + "/" + name, "utf8");
  const ids = new Map(),
    links = [];
  function visit(n, fn) {
    if (n.tagName)
      fn(n, Object.fromEntries(n.attrs.map((a) => [a.name, a.value])));
    for (const c of n.childNodes ?? []) visit(c, fn);
  }
  for (const page of pages) {
    const raw = read(page),
      base = origin + "/" + page.replace(/index\.html$/, "");
    const meta = {},
      anchors = new Set();
    ids.set(page, anchors);
    visit(parse(raw), (node, a) => {
      if (a.id) {
        assert(!anchors.has(a.id), "Duplicate id " + a.id);
        anchors.add(a.id);
      }
      if (node.tagName === "title") meta.title = node.childNodes[0]?.value;
      if (node.tagName === "meta") meta[a.name || a.property] = a.content;
      if (a.rel === "canonical") meta.canonical = a.href;
      for (const ref of [
        a.href,
        a.src,
        ...candidates(a.srcset),
        ...candidates(a.imagesrcset),
        ...(a.style ? cssResources(a.style, true) : []),
        ...(node.tagName === "style"
          ? cssResources(node.childNodes.map((n) => n.value).join(""))
          : []),
        a.property === "og:image" ? a.content : null,
      ].filter(Boolean)) {
        const u = new URL(ref, base);
        if (u.origin !== origin) {
          assert(
            node.tagName === "a" && u.protocol === "https:",
            "External asset " + ref,
          );
          continue;
        }
        let target = decodeURIComponent(u.pathname.slice(1));
        if (!target || target.endsWith("/")) target += "index.html";
        if (/^_astro\/[\w.-]+\.css$/.test(target) && a.rel === "stylesheet")
          expected.add(target);
        links.push([target, decodeURIComponent(u.hash.slice(1)), page]);
      }
    });
    for (const key of [
      "title",
      "description",
      "og:title",
      "og:image",
      "og:description",
      "og:type",
    ])
      assert(meta[key], page + " missing " + key);
    assert.equal(meta.canonical, base);
    assert.equal(meta["og:url"], base);
    assert(!raw.includes("katex-error"));
    if (fixture && page === "articles/layout-check/index.html")
      for (const token of [
        "katex-display",
        "<math",
        "astro-code",
        "<table",
        "<figcaption",
        "<output",
        "footnote-label",
        "download",
      ])
        assert(raw.includes(token), token);
  }
  for (const f of expected) {
    if (!f.endsWith(".css")) continue;
    for (const ref of cssResources(read(f))) {
      const u = new URL(ref, origin + "/" + f);
      assert(u.origin === origin, "External CSS asset " + ref);
      const target = decodeURIComponent(u.pathname.slice(1));
      if (/^_astro\/KaTeX_[\w.-]+\.(woff2?|ttf)$/.test(target))
        expected.add(target);
      links.push([target, "", f]);
    }
  }
  for (const [target, id, from] of links) {
    assert(expected.has(target), "Broken link " + from + " -> " + target);
    if (id)
      assert(ids.get(target)?.has(id), "Broken anchor " + from + " #" + id);
  }
  for (const name of fs.readdirSync(root, { recursive: true })) {
    const stat = fs.lstatSync(root + "/" + name);
    if (stat.isDirectory()) {
      assert(
        [...expected].some((f) => f.startsWith(name + "/")),
        "Unexpected folder " + name,
      );
      continue;
    }
    assert(stat.isFile() && expected.delete(name), "Unexpected file " + name);
    if (!fixture && /\.(html|xml|css|svg|js|json|txt)$/.test(name))
      assert(
        !/layout-check|markdown-check|synthetic fixture|tests\/fixtures/i.test(
          read(name),
        ),
        "Fixture leak",
      );
  }
  assert(!expected.size, "Missing " + [...expected]);
  const xml = (file) => {
    const raw = read(file);
    assert.equal(XMLValidator.validate(raw), true);
    return new XMLParser().parse(raw);
  };
  assert.equal(
    xml("sitemap-index.xml").sitemapindex.sitemap.loc,
    origin + "/sitemap-0.xml",
  );
  assert.deepEqual(
    xml("sitemap-0.xml")
      .urlset.url.map((e) => e.loc)
      .sort(),
    routes.map((r) => origin + "/" + r).sort(),
  );
  const channel = xml("rss.xml").rss.channel;
  assert.equal(channel.link, origin + "/");
  assert.deepEqual(
    [channel.item ?? []]
      .flat()
      .map((x) => x.link)
      .sort(),
    records.map((r) => origin + "/articles/" + r.slug + "/").sort(),
  );
  console.log(
    root,
    pages.length,
    "HTML pages,",
    links.length,
    "internal references, metadata, RSS, sitemap and inventory passed",
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const fixture = process.argv[2] === "fixtures";
  validate(fixture ? "dist-fixtures" : "dist", fixture);
}
