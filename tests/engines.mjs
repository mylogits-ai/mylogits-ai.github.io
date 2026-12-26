import { firefox, webkit, chromium } from "@playwright/test";
import { serve } from "./server.mjs";
import assert from "node:assert/strict";
const servers = [serve("dist", 4145), serve("dist-fixtures", 4146)];
let failed = false;
for (const engine of [chromium, firefox, webkit]) {
  let browser;
  try {
    browser = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    const errors = [];
    for (const width of [390, 1440]) {
      const p = await browser.newPage({ viewport: { width, height: 860 } });
      p.on("pageerror", (e) => errors.push(e.message));
      for (const url of [
        "http://127.0.0.1:4145/",
        "http://127.0.0.1:4146/articles/layout-check/",
      ]) {
        await p.goto(url);
        for (const theme of ["light", "dark"]) {
          if (theme === "dark") {
            await p.click(".theme");
            await p.reload();
          }
          assert.equal(await p.getAttribute("html", "data-theme"), theme);
          await p.evaluate(() => document.fonts.ready);
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (url.includes("layout-check")) {
            assert((await p.locator(".katex").count()) >= 3);
            await p.locator("#demo-factor-a").press("Home");
            await p.locator("#demo-factor-a").press("ArrowRight");
            assert.equal(
              await p.locator("output").first().innerText(),
              "2 × 3 = 6",
            );
            await p.locator("#demo-factor-a").press("ArrowLeft");
            assert.equal(
              await p.locator("output").first().innerText(),
              "1 × 3 = 3",
            );
          } else if (width === 390) {
            await p.click(".menu");
            await p.click("summary");
            assert(await p.isVisible(".drop"));
          }
        }
      }
      await p.close();
    }
    const plain = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 360, height: 800 },
    });
    await plain.goto("http://127.0.0.1:4146/articles/layout-check/");
    assert.equal(await plain.locator(".demo p:visible").count(), 2);
    assert(await plain.isVisible(".katex-display"));
    assert(
      await plain.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "home and MDX, 390/1440, light/dark, fallback without JS passed",
    );
  } catch (e) {
    failed = true;
    console.error(engine.name(), e.message);
  } finally {
    await browser?.close();
  }
}
servers.forEach((s) => s.close());
if (failed) process.exitCode = 1;
