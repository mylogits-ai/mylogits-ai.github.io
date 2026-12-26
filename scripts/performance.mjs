import { serve } from "../tests/server.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import os from "node:os";
const phase = process.argv[2] ?? "after";
if (!["before", "after"].includes(phase))
  throw Error("Expected before or after");
const runs = [];
fs.mkdirSync("review/21/reports", { recursive: true });
const server = serve("dist", 4147);
const temp = fs.mkdtempSync(os.tmpdir() + "/ml-lh-");
const out = temp + "/run.json";
try {
  for (let i = 0; i < 3; i++) {
    await promisify(execFile)("./node_modules/.bin/lighthouse", [
      "http://127.0.0.1:4147/",
      "--only-categories=performance",
      "--output=json",
      "--output-path=" + out,
      "--chrome-flags=--headless --disable-dev-shm-usage",
      "--quiet",
    ]);
    const r = JSON.parse(fs.readFileSync(out));
    const keys = [
      "first-contentful-paint",
      "largest-contentful-paint",
      "speed-index",
      "total-blocking-time",
      "cumulative-layout-shift",
      "total-byte-weight",
    ];
    const report = {
      version: r.lighthouseVersion,
      form: r.configSettings.formFactor,
      score: r.categories.performance.score,
      metrics: Object.fromEntries(
        keys.map((k) => [k, r.audits[k]?.numericValue]),
      ),
    };
    runs.push({
      ...report,
      chrome: r.userAgent,
      throttling: r.configSettings.throttling,
      method: r.configSettings.throttlingMethod,
      observedSpeedIndex: r.audits.metrics.details.items[0].observedSpeedIndex,
      frames: r.audits["screenshot-thumbnails"].details.items.map(
        (f) => f.timing,
      ),
    });
    console.log(phase, i + 1, report.metrics["speed-index"]);
  }
  const stats = {};
  for (const key of Object.keys(runs[0].metrics)) {
    const values = runs.map((r) => r.metrics[key]).sort((a, b) => a - b);
    stats[key] = {
      min: values[0],
      median: values[1],
      max: values[2],
      range: values[2] - values[0],
    };
  }
  fs.writeFileSync(
    "review/21/reports/lighthouse-" + phase + ".json",
    JSON.stringify({ runs, stats }, null, 2),
  );
} finally {
  server.close();
  fs.rmSync(temp, { recursive: true, force: true });
}
