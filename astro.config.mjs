import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import math from "remark-math";
import katex from "rehype-katex";
import { load } from "./scripts/content.mjs";
import fs from "node:fs";
import { resolve } from "node:path";
const fixture = process.env.ML_FIXTURES === "1";
const base = fixture ? "tests/fixtures" : "src/content/articles";
const records = load(base);
const assets = {
  name: "listed-resources",
  hooks: {
    "astro:config:setup": ({ injectRoute }) => {
      if (records.length)
        injectRoute({
          pattern: "/articles/[slug]",
          entrypoint: "./src/layouts/Route.astro",
        });
    },
    "astro:build:done": ({ dir }) => {
      for (const { slug, assets } of records)
        for (const f of assets)
          fs.copyFileSync(
            base + "/" + slug + "/" + f,
            new URL("articles/" + slug + "/" + f, dir),
          );
    },
    "astro:server:setup": ({ server }) =>
      server.middlewares.use((req, res, next) => {
        for (const { slug, assets } of records)
          for (const f of assets)
            if (req.url === "/articles/" + slug + "/" + f) {
              res.setHeader(
                "Content-Type",
                f.endsWith(".png") ? "image/png" : "application/octet-stream",
              );
              return fs.createReadStream(base + "/" + slug + "/" + f).pipe(res);
            }
        next();
      }),
  },
};
export default defineConfig({
  site: "https://mylogits.com",
  output: "static",
  trailingSlash: "always",
  outDir: fixture ? "dist-fixtures" : "dist",
  cacheDir: fixture
    ? "node_modules/.cache/fixtures"
    : "node_modules/.cache/production",
  vite: {
    plugins: [
      {
        name: "article-source-boundary",
        enforce: "pre",
        transform(_, id) {
          const file = id.split("?")[0];
          if (
            !/\.mdx?$/.test(file) ||
            !file.startsWith(process.cwd() + "/") ||
            file.includes("/node_modules/")
          )
            return;
          if (!file.startsWith(resolve(base) + "/"))
            throw Error("Content outside selected collection");
          load(base);
        },
      },
    ],
  },
  devToolbar: { enabled: false },
  integrations: [mdx(), sitemap(), assets],
  markdown: {
    processor: unified({
      remarkPlugins: [math],
      rehypePlugins: [[katex, { trust: false, strict: "error" }]],
    }),
    shikiConfig: { themes: { light: "github-light", dark: "github-dark" } },
  },
});
