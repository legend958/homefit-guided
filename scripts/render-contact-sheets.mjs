// Renders contact sheets of keyframes for all motions so poses can be visually inspected with Playwright.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { ALL_MOTIONS } from "../src/content/exerciseMedia/catalog.mjs";
import { sceneToStaticSvg } from "../src/content/exerciseMedia/motionCore.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../.media-preview");
fs.mkdirSync(outDir, { recursive: true });

const times = [0.05, 0.25, 0.5, 0.8];
const perSheet = 6;
const sheets = [];

for (let s = 0; s < Math.ceil(ALL_MOTIONS.length / perSheet); s++) {
  const batch = ALL_MOTIONS.slice(s * perSheet, (s + 1) * perSheet);
  const rows = batch
    .map((m) => {
      const dur = m.durationMs || 2400;
      const cells = times
        .map((t, idx) => {
          // Sample mid-window of each quarter to hit extended poses
          const sampleT = [0.0, 0.24, 0.5, 0.74][idx] * dur;
          const svg = sceneToStaticSvg(m, sampleT, { showLabel: true });
          return `<div class="cell">${svg}<div class="t">u=${((sampleT / dur) % 1).toFixed(2)}</div></div>`;
        })
        .join("");
      return `<div class="row"><div class="meta"><strong>${m.slug}</strong><span>${m.view || "side"}${m.facing === "left" ? " (flip L)" : ""}${m.gloves ? " gloves" : ""}</span><span>${m.durationMs}ms</span></div><div class="frames">${cells}</div></div>`;
    })
    .join("\n");

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin: 0; padding: 12px; background: #f1f5f9; font-family: Arial, sans-serif; }
  .row { margin-bottom: 10px; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
  .meta { display: flex; gap: 16px; padding: 6px 10px; background: #0f172a; color: #fff; font-size: 13px; }
  .frames { display: grid; grid-template-columns: repeat(4, 320px); gap: 4px; padding: 4px; }
  .cell svg { display: block; width: 320px; height: 256px; }
  .t { font-size: 10px; color: #64748b; text-align: center; }
  </style></head><body>${rows}</body></html>`;
  const file = path.join(outDir, `sheet-${s + 1}.html`);
  fs.writeFileSync(file, html, "utf8");
  sheets.push({ file, png: path.join(outDir, `sheet-${s + 1}.png`) });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1340, height: 1700 } });
for (const s of sheets) {
  await page.goto(pathToFileURL(s.file).href);
  await page.screenshot({ path: s.png, fullPage: true });
  console.log("Wrote", s.png);
}
await browser.close();
console.log(`Total motions: ${ALL_MOTIONS.length}, sheets: ${sheets.length}`);
