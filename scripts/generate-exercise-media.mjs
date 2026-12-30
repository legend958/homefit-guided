// Generates animated vector SVGs (SMIL) and looping GIFs for every exercise motion.
// All GIFs share ONE global 256-color palette so playback never flickers.
//
// Usage: node scripts/generate-exercise-media.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as gifencModule from "gifenc";
import { ALL_MOTIONS, MOTION_BY_SLUG } from "../src/content/exerciseMedia/catalog.mjs";
import { buildScene, buildAnimatedSvg, VIEW_W, VIEW_H } from "../src/content/exerciseMedia/motionCore.mjs";
import { renderSceneToRgba, buildPaletteLookup, mapRgbaToPaletteIndices } from "../src/content/exerciseMedia/raster.mjs";

const { GIFEncoder, quantize } = gifencModule.default?.GIFEncoder ? gifencModule.default : gifencModule;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../public/media/exercises");
fs.mkdirSync(OUT_DIR, { recursive: true });

// Legacy non-slug filenames referenced by bundled fallback plans.
const EXTRA_ALIASES = {
  "calf-raise": "standing-calf-raise",
  "side-bends": "standing-side-bends",
  "high-knees": "high-knees-march",
  placeholder: "march-in-place",
};

console.log(`Generating exercise media for ${ALL_MOTIONS.length} motions...`);
const startedAt = Date.now();

// 1. Collect representative RGB samples across all motions to learn one global palette.
const samples = [];
for (const motion of ALL_MOTIONS) {
  const dur = motion.durationMs || 2400;
  for (const frac of [0, 0.25, 0.5, 0.75]) {
    const items = buildScene(motion, frac * dur);
    const { data } = renderSceneToRgba(items, VIEW_W, VIEW_H, { supersample: 1 });
    for (let i = 0; i < data.length; i += 128) {
      samples.push(data[i], data[i + 1], data[i + 2]);
    }
  }
}
const globalPalette = quantize(new Uint8Array(samples), 256, { format: "rgb444" });
// Pad to exactly 256 entries with background-ish color so every GIF has an identical GCT size.
while (globalPalette.length < 256) globalPalette.push([255, 247, 245]);
const lut = buildPaletteLookup(globalPalette);
console.log(`Built shared ${globalPalette.length}-color palette (${samples.length / 3} samples) in ${Date.now() - startedAt}ms.`);

const written = new Set();

function writeSvg(slug, content) {
  fs.writeFileSync(path.join(OUT_DIR, `${slug}.svg`), content, "utf8");
  written.add(`${slug}.svg`);
}

function writeGif(motion, slug) {
  const durMs = motion.durationMs || 2400;
  const delayCs = durMs >= 3600 ? 8 : 7; // 80ms or 70ms per frame -> ~12-14fps
  const frameCount = Math.max(20, Math.round(durMs / (delayCs * 10)));
  const loopMs = delayCs * 10 * frameCount;

  const gif = GIFEncoder();
  let indexBuf = null;
  for (let f = 0; f < frameCount; f++) {
    const timeMs = (f / frameCount) * loopMs;
    const items = buildScene(motion, timeMs);
    const { data } = renderSceneToRgba(items, VIEW_W, VIEW_H, { supersample: 2 });
    indexBuf = mapRgbaToPaletteIndices(data, lut, indexBuf);
    if (f === 0) {
      gif.writeFrame(indexBuf, VIEW_W, VIEW_H, {
        palette: globalPalette,
        delay: delayCs * 10,
        repeat: 0,
        dispose: 1,
        colorDepth: 8,
      });
    } else {
      gif.writeFrame(indexBuf, VIEW_W, VIEW_H, {
        delay: delayCs * 10,
        dispose: 1,
      });
    }
  }
  gif.finish();
  const bytes = Buffer.from(gif.bytesView());
  fs.writeFileSync(path.join(OUT_DIR, `${slug}.gif`), bytes);
  written.add(`${slug}.gif`);
  return { bytes: bytes.length, frameCount };
}

let totalGifBytes = 0;
let maxGif = { slug: "", bytes: 0 };
for (const motion of ALL_MOTIONS) {
  writeSvg(motion.slug, buildAnimatedSvg(motion, 48));
  const info = writeGif(motion, motion.slug);
  totalGifBytes += info.bytes;
  if (info.bytes > maxGif.bytes) maxGif = { slug: motion.slug, bytes: info.bytes };
}

for (const [alias, targetSlug] of Object.entries(EXTRA_ALIASES)) {
  const motion = MOTION_BY_SLUG[targetSlug];
  if (!motion) throw new Error(`Missing target motion for alias ${alias} -> ${targetSlug}`);
  writeSvg(alias, buildAnimatedSvg(motion, 48));
  fs.copyFileSync(path.join(OUT_DIR, `${targetSlug}.gif`), path.join(OUT_DIR, `${alias}.gif`));
  written.add(`${alias}.gif`);
}

// Remove any stale files left over from earlier placeholder packs.
for (const file of fs.readdirSync(OUT_DIR)) {
  if (/\.(svg|gif)$/.test(file) && !written.has(file)) {
    fs.unlinkSync(path.join(OUT_DIR, file));
    console.log(`Removed stale media file: ${file}`);
  }
}

const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
console.log(
  `Wrote ${ALL_MOTIONS.length} SVGs + ${ALL_MOTIONS.length + Object.keys(EXTRA_ALIASES).length} GIFs in ${elapsed}s. ` +
    `Avg GIF ${(totalGifBytes / ALL_MOTIONS.length / 1024).toFixed(1)} KB, largest ${maxGif.slug} ${(maxGif.bytes / 1024).toFixed(1)} KB.`,
);
