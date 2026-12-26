import fs from "node:fs";
import sharp from "sharp";
import { execFileSync } from "node:child_process";
for (const name of [
  "space-grotesk",
  "jetbrains-mono",
  "source-sans-3",
  "ibm-plex-sans",
]) {
  const dir = "node_modules/@fontsource-variable/" + name;
  const dest = name === "ibm-plex-sans" ? "review/" : "public/fonts/";
  fs.copyFileSync(
    dir + "/files/" + name + "-latin-wght-normal.woff2",
    dest + name + ".woff2",
  );
  fs.copyFileSync(dir + "/LICENSE", dest + name + "-LICENSE.txt");
}
execFileSync("python3", ["scripts/brand.py"], { stdio: "inherit" });
const dir = "public/brand/";
fs.copyFileSync(dir + "mark-light.svg", dir + "favicon.svg");
for (const n of [16, 24, 32, 48, 64])
  await sharp(dir + "favicon.svg")
    .resize(n, n)
    .png()
    .toFile(dir + "favicon-" + n + ".png");
const banner = Buffer.from(
  '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#F7F6F2"/></svg>',
);
await sharp(banner)
  .composite([
    {
      input: await sharp(dir + "logo-light.svg", { density: 288 })
        .resize(850)
        .png()
        .toBuffer(),
    },
  ])
  .png()
  .toFile(dir + "social.png");
