import { serve } from "./server.mjs";
import { chromium } from "@playwright/test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
for (const dir of ["21/after", "21/reports"])
  fs.mkdirSync("review/" + dir, { recursive: true });
const servers = [serve("dist", 4135), serve("dist-fixtures", 4136)];
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const report = {
  localRequests: 0,
  externalRequests: [],
  axeScans: [],
  browser: browser.version(),
  checks: [],
  violations: [],
  errors: [],
};
try {
  const routes = {
    home: "/",
    listing: "/articles/",
    category: "/categories/mathematics/",
    fixture: "/articles/layout-check/",
    markdown: "/articles/markdown-check/",
    about: "/about/",
    lab: "/research-lab/",
    missing: "/404.html",
  };
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 500 ? 844 : 960 },
      reducedMotion: "reduce",
    });
    await page.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (
        !["http://127.0.0.1:4135", "http://127.0.0.1:4136"].includes(u.origin)
      ) {
        report.externalRequests.push(u.origin);
        return route.abort();
      }
      report.localRequests++;
      return route.continue();
    });
    page.on("pageerror", (e) => report.errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") report.errors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) report.errors.push(r.url());
    });
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.shift += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    for (const theme of ["light", "dark"]) {
      for (const [name, path] of Object.entries(routes)) {
        if (width === 320 && name !== "home") continue;
        if (
          ![390, 1440].includes(width) &&
          ["markdown", "about", "lab", "missing"].includes(name)
        )
          continue;
        const id = name + "-" + width + "-" + theme;
        const shot = (suffix = "") =>
          page.screenshot({
            path: "review/21/after/" + id + suffix + ".png",
            fullPage: true,
          });
        await page.goto(
          "http://127.0.0.1:" +
            (["fixture", "markdown"].includes(name) ? 4136 : 4135) +
            path,
        );
        if (theme === "dark" && ["home", "fixture"].includes(name)) {
          await page.click(".theme");
          await page.reload();
        }
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(80);
        const metrics = await page.evaluate(() => {
          const resources = performance.getEntriesByType("resource");
          const sum = (arr) => arr.reduce((a, b) => a + b.decodedBodySize, 0);
          const logo = document.querySelector(
            ".brand ." + document.documentElement.dataset.theme + " img",
          );
          return {
            theme: document.documentElement.dataset.theme,
            logo: logo.currentSrc,
            rendered: logo.naturalWidth,
            overflow: document.documentElement.scrollWidth - innerWidth,
            shift: window.shift,
            bytes: sum([
              ...resources,
              ...performance.getEntriesByType("navigation"),
            ]),
            fontBytes: sum(resources.filter((r) => r.name.endsWith(".woff2"))),
            inlineJS: [...document.scripts].reduce(
              (n, s) => n + new TextEncoder().encode(s.textContent).length,
              0,
            ),
            motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          };
        });
        report.checks.push({ id, ...metrics });
        assert.equal(metrics.theme, theme);
        assert(
          metrics.rendered &&
            metrics.logo.endsWith(
              (width <= 339 ? "mark-" : "logo-") + theme + ".svg",
            ) &&
            metrics.motion,
          id,
        );
        assert.equal(metrics.overflow, 0, id);
        if ([390, 1440].includes(width) || name === "home") await shot();
        if (name === "fixture") {
          assert((await page.locator(".katex-display").count()) >= 2);
          assert((await page.locator(".astro-code span").count()) > 6);
          assert(
            await page
              .locator(".scroll")
              .evaluateAll((els) =>
                els.some((e) => e.scrollWidth > e.clientWidth),
              ),
          );
          const contents = page.locator(".contents");
          assert.equal(await contents.evaluate((e) => e.open), width > 850);
          if (width <= 850) {
            await contents.locator("summary").press("Enter");
            assert(await contents.locator("a").first().isVisible());
            if (width === 390) await shot("-expanded");
            await contents.locator("summary").press("Space");
            assert.equal(await contents.evaluate((e) => e.open), false);
          }
          assert(
            await page
              .locator(".prose")
              .innerText()
              .then(
                (t) => t.includes("$5 and $12.50") && t.includes("$not_math$"),
              ),
          );
          assert(
            await page
              .locator(".scroll")
              .evaluateAll((boxes) =>
                boxes.every(
                  (b) =>
                    b.scrollWidth > b.clientWidth + 1 ===
                      !b.previousElementSibling.hidden &&
                    b.scrollWidth > b.clientWidth + 1 === (b.tabIndex === 0),
                ),
              ),
          );
          if (width === 390) {
            for (const kind of ["equation", "code", "table"]) {
              const box = page
                .getByLabel("Scrollable " + kind, { exact: true })
                .last();
              assert(await box.isVisible(), kind);
              await box.press("ArrowRight");
              await page.waitForFunction(
                (label) =>
                  [...document.querySelectorAll(".scroll")].some(
                    (b) =>
                      b.getAttribute("aria-label") === label &&
                      b.scrollLeft > 0,
                  ),
                "Scrollable " + kind,
                { timeout: 3000 },
              );
            }
          }
          assert.equal(await page.locator(".demo").count(), 2);
          const outputs = page.locator(".demo output");
          await page.getByLabel("Scale factor A").press("ArrowRight");
          assert.deepEqual(await outputs.allTextContents(), [
            "3 × 3 = 9",
            "2 × 3 = 6",
          ]);
          await page.getByLabel("Scale factor B").press("ArrowLeft");
          assert.deepEqual(await outputs.allTextContents(), [
            "3 × 3 = 9",
            "1 × 3 = 3",
          ]);
          if ([390, 1440].includes(width))
            await page
              .locator(".demo")
              .last()
              .screenshot({ path: "review/21/after/" + id + "-demo.png" });
          const bar = page.locator(".tools").first();
          assert.match(await bar.innerText(), /python/i);
          // Exercise browser events without touching the user's system clipboard.
          await page.evaluate(() =>
            Object.defineProperty(navigator, "clipboard", {
              value: {
                writeText: async (text) => {
                  window.copied = text;
                },
              },
            }),
          );
          await bar.getByRole("button").press("Enter");
          assert.equal(
            await page.evaluate(() => window.copied),
            await page.locator("pre code").first().textContent(),
          );
          assert.equal(await bar.getByRole("status").innerText(), "Copied");
          if (width === 390)
            await page
              .locator(".prose")
              .screenshot({ path: "review/21/after/" + id + "-copy.png" });
          await page.evaluate(() => {
            navigator.clipboard.writeText = async () => {
              throw Error("Denied");
            };
          });
          await bar.getByRole("button").press("Enter");
          assert.match(
            await bar.getByRole("status").innerText(),
            /unavailable/,
          );
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            true,
          );
        }
        if ([390, 1440].includes(width)) {
          await page.addScriptTag({ path: axe });
          const findings = await page.evaluate(async () =>
            (
              await axe.run({
                runOnly: {
                  type: "tag",
                  values: [
                    "wcag2a",
                    "wcag2aa",
                    "wcag21a",
                    "wcag21aa",
                    "wcag22aa",
                  ],
                },
              })
            ).violations.map((v) => [
              v.id,
              v.nodes.map((n) => [n.target, n.failureSummary]),
            ]),
          );
          report.axeScans.push(id);
          if (findings.length) report.violations.push({ id, findings });
        }
        if (name === "home") {
          await page.keyboard.press("Tab");
          assert(await page.locator(".skip:focus-visible").count(), id);
          await page.keyboard.press("Tab");
          if (width <= 800) {
            await page.keyboard.press("Tab");
            await page.keyboard.press("Enter");
            assert(await page.isVisible("nav"));
          }
          await page.keyboard.press("Tab");
          await page.keyboard.press("Tab");
          assert(await page.locator("summary:focus-visible").count(), id);
          await page.keyboard.press("Enter");
          assert(await page.isVisible(".drop"));
          if (width === 390) await shot("-menu");
          await page.keyboard.press("Escape");
          assert(!(await page.isVisible(".drop")));
          if (width <= 800) {
            await page.keyboard.press("Escape");
            assert(!(await page.isVisible("nav")));
          }
        }
      }
    }
    await page.close();
  }
  const p = await browser.newPage({ viewport: { width: 460, height: 200 } });
  await p.goto("http://127.0.0.1:4135/");
  await p.evaluate(
    () =>
      (document.body.innerHTML = ["light", "dark"]
        .map(
          (t) =>
            '<div style="background:' +
            (t === "light" ? "#F7F6F2" : "#0F1216") +
            ';display:flex;align-items:center;justify-content:space-around;height:100px">' +
            [16, 24, 32, 48, 64]
              .map(
                (n) =>
                  '<img width="' +
                  n +
                  '" height="' +
                  n +
                  '" src="/brand/' +
                  (t === "light" ? "favicon-" + n + ".png" : "mark-dark.svg") +
                  '">',
              )
              .join("") +
            "</div>",
        )
        .join("")),
  );
  await p.waitForFunction(() =>
    [...document.images].every((i) => i.naturalWidth),
  );
  await p.screenshot({ path: "review/21/after/favicon.png" });
  if (fs.existsSync("dist/articles/softmax-explained/index.html")) {
    const study = await browser.newPage();
    await study.goto("http://127.0.0.1:4135/articles/softmax-explained/");
    const simplex = study.locator("[data-study=simplex]");
    await simplex.locator("#sm-0").waitFor();
    async function checkOrigin() {
      assert.deepEqual(await simplex.locator("input").evaluateAll(
        fields => fields.map(field => field.valueAsNumber)), [0, 0, 1]);
      assert.deepEqual(await simplex.locator(".bars span").allTextContents(),
        ["0.57143", "0.28571", "0.14286"]);
      assert.match(await simplex.locator(".reading-live").innerText(), /A:B = 2\.0000 to 1/);
      const point = simplex.locator("[data-pos]");
      assert.ok(Math.abs(Number(await point.getAttribute("cx")) - 890 / 7) < 1e-10);
      assert.ok(Math.abs(Number(await point.getAttribute("cy")) - (223 - 200 / 7)) < 1e-10);
    }
    await checkOrigin();
    for (const input of await simplex.locator("input").all()) await input.press("End");
    await simplex.getByText("Reset", { exact: true }).click();
    await checkOrigin();
    await study.close();
  }
  assert.deepEqual(report.externalRequests, []);
  assert.equal(report.violations.length + report.errors.length, 0);
} finally {
  fs.writeFileSync(
    "review/21/reports/browser.json",
    JSON.stringify(report, null, 2),
  );
  console.log(
    report.checks.length,
    "page checks,",
    report.violations.length,
    "pages with violations,",
    report.errors.length,
    "errors",
  );
  await browser.close();
  servers.forEach((s) => s.close());
}
