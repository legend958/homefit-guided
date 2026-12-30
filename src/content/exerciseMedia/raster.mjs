// Pure-JS 2D software rasterizer for exercise motion scenes.
// Renders the same SceneItem[] produced by buildScene() into an RGBA buffer,
// with 2x supersampling for clean anti-aliased vector edges in generated GIFs.
import { PALETTE } from "./motionCore.mjs";

const colorCache = new Map();
export function parseColor(input) {
  const key = String(input || "");
  if (colorCache.has(key)) return colorCache.get(key);
  let out = [0, 0, 0, 1];
  const s = key.trim();
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      out = [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), 1];
    } else if (hex.length >= 6) {
      out = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
    }
  } else if (s.startsWith("rgb")) {
    const nums = s.slice(s.indexOf("(") + 1, s.indexOf(")")).split(",").map((v) => Number(v.trim()));
    out = [nums[0] || 0, nums[1] || 0, nums[2] || 0, nums.length > 3 && Number.isFinite(nums[3]) ? nums[3] : 1];
  }
  colorCache.set(key, out);
  return out;
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  if (a >= 1) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
    return;
  }
  const inv = 1 - a;
  buf[idx] = r * a + buf[idx] * inv;
  buf[idx + 1] = g * a + buf[idx + 1] * inv;
  buf[idx + 2] = b * a + buf[idx + 2] * inv;
  buf[idx + 3] = Math.min(255, a * 255 + buf[idx + 3] * inv);
}

function clampInt(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function fillRectRaw(buf, bw, bh, x, y, w, h, rx, r, g, b, a) {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const x0 = clampInt(Math.floor(x), 0, bw - 1);
  const x1 = clampInt(Math.ceil(x + w), 0, bw);
  const y0 = clampInt(Math.floor(y), 0, bh - 1);
  const y1 = clampInt(Math.ceil(y + h), 0, bh);
  const rad = Math.max(0, Math.min(rx, w / 2, h / 2));
  for (let py = y0; py < y1; py++) {
    const cy = py + 0.5;
    for (let px = x0; px < x1; px++) {
      const cx = px + 0.5;
      if (cx < x || cx > x + w || cy < y || cy > y + h) continue;
      if (rad > 0) {
        if (cx < x + rad && cy < y + rad) {
          if ((cx - (x + rad)) ** 2 + (cy - (y + rad)) ** 2 > rad * rad) continue;
        } else if (cx > x + w - rad && cy < y + rad) {
          if ((cx - (x + w - rad)) ** 2 + (cy - (y + rad)) ** 2 > rad * rad) continue;
        } else if (cx < x + rad && cy > y + h - rad) {
          if ((cx - (x + rad)) ** 2 + (cy - (y + h - rad)) ** 2 > rad * rad) continue;
        } else if (cx > x + w - rad && cy > y + h - rad) {
          if ((cx - (x + w - rad)) ** 2 + (cy - (y + h - rad)) ** 2 > rad * rad) continue;
        }
      }
      blendPixel(buf, (py * bw + px) * 4, r, g, b, a);
    }
  }
}

function fillEllipseRaw(buf, bw, bh, cx, cy, rx, ry, r, g, b, a) {
  if (rx <= 0 || ry <= 0 || a <= 0) return;
  const x0 = clampInt(Math.floor(cx - rx), 0, bw - 1);
  const x1 = clampInt(Math.ceil(cx + rx), 0, bw);
  const y0 = clampInt(Math.floor(cy - ry), 0, bh - 1);
  const y1 = clampInt(Math.ceil(cy + ry), 0, bh);
  const invRx2 = 1 / (rx * rx);
  const invRy2 = 1 / (ry * ry);
  for (let py = y0; py < y1; py++) {
    const dy = py + 0.5 - cy;
    for (let px = x0; px < x1; px++) {
      const dx = px + 0.5 - cx;
      if (dx * dx * invRx2 + dy * dy * invRy2 <= 1) {
        blendPixel(buf, (py * bw + px) * 4, r, g, b, a);
      }
    }
  }
}

function capsuleRaw(buf, bw, bh, x1, y1, x2, y2, halfW, r, g, b, a) {
  if (a <= 0 || halfW <= 0) return;
  const x0 = clampInt(Math.floor(Math.min(x1, x2) - halfW - 1), 0, bw - 1);
  const x1c = clampInt(Math.ceil(Math.max(x1, x2) + halfW + 1), 0, bw);
  const y0 = clampInt(Math.floor(Math.min(y1, y2) - halfW - 1), 0, bh - 1);
  const y1c = clampInt(Math.ceil(Math.max(y1, y2) + halfW + 1), 0, bh);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  const hw2 = halfW * halfW;
  for (let py = y0; py < y1c; py++) {
    const pyOff = py + 0.5 - y1;
    for (let px = x0; px < x1c; px++) {
      const pxOff = px + 0.5 - x1;
      let t = l2 > 1e-6 ? (pxOff * dx + pyOff * dy) / l2 : 0;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const ex = pxOff - t * dx;
      const ey = pyOff - t * dy;
      if (ex * ex + ey * ey <= hw2) {
        blendPixel(buf, (py * bw + px) * 4, r, g, b, a);
      }
    }
  }
}

function strokePolylineRaw(buf, bw, bh, pts, halfW, col, alpha, dash) {
  const [r, g, b, ca] = col;
  const a = alpha * ca;
  if (!dash || dash.length < 2 || dash[0] <= 0) {
    for (let i = 0; i < pts.length - 1; i++) {
      capsuleRaw(buf, bw, bh, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], halfW, r, g, b, a);
    }
    return;
  }
  // Walk pattern across polyline length so dashes stay continuous around curves.
  let patIdx = 0;
  let patLeft = dash[0];
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const ay = pts[i][1];
    const bx = pts[i + 1][0];
    const by = pts[i + 1][1];
    const segLen = Math.hypot(bx - ax, by - ay);
    if (segLen < 1e-6) continue;
    let pos = 0;
    while (pos < segLen - 1e-6) {
      const step = Math.min(patLeft, segLen - pos);
      if (patIdx % 2 === 0 && step > 0) {
        const t0 = pos / segLen;
        const t1 = (pos + step) / segLen;
        capsuleRaw(buf, bw, bh, ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, halfW, r, g, b, a);
      }
      pos += step;
      patLeft -= step;
      if (patLeft <= 1e-6) {
        patIdx = (patIdx + 1) % dash.length;
        patLeft = dash[patIdx];
      }
    }
  }
}

function fillPolygonRaw(buf, bw, bh, pts, col, alpha) {
  const n = pts.length;
  if (n < 3) return;
  const [r, g, b, ca] = col;
  const a = alpha * ca;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const y0 = clampInt(Math.floor(minY), 0, bh - 1);
  const y1 = clampInt(Math.ceil(maxY), 0, bh);
  const xs = new Array(n);
  for (let py = y0; py < y1; py++) {
    const sy = py + 0.5;
    let count = 0;
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const yA = p1[1];
      const yB = p2[1];
      if ((yA <= sy && yB > sy) || (yB <= sy && yA > sy)) {
        xs[count++] = p1[0] + ((sy - yA) * (p2[0] - p1[0])) / (yB - yA);
      }
    }
    if (count < 2) continue;
    const arr = xs.slice(0, count).sort((u, v) => u - v);
    for (let k = 0; k + 1 < arr.length; k += 2) {
      const sx = clampInt(Math.ceil(arr[k] - 0.5), 0, bw);
      const ex = clampInt(Math.ceil(arr[k + 1] - 0.5), 0, bw);
      for (let px = sx; px < ex; px++) {
        blendPixel(buf, (py * bw + px) * 4, r, g, b, a);
      }
    }
  }
}

function parsePoints(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return [x, y];
    });
}

// 5x7 bitmap font (rows top-to-bottom).
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "'": ["00100", "00100", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
};

function drawBitmapText(buf, bw, bh, text, centerX, baselineY, col, alpha) {
  const clean = String(text || "")
    .toUpperCase()
    .replace(/[—–−]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[•●]/g, "·")
    .replace(/[^A-Z0-9 .,\-&/:+()'?!%·]/g, " ");
  const sx = Math.max(0.7, Math.min(1.35, 234 / Math.max(1, clean.length * 6)));
  const totalW = clean.length * 6 * sx - sx;
  const startX = centerX - totalW / 2;
  const topY = baselineY - 7 * sx;
  const [r, g, b, ca] = col;
  const a = alpha * ca;
  for (let ci = 0; ci < clean.length; ci++) {
    const glyph = FONT[clean[ci]] || FONT[" "];
    const gx = startX + ci * 6 * sx;
    for (let row = 0; row < 7; row++) {
      const line = glyph[row];
      for (let c = 0; c < 5; c++) {
        if (line[c] === "1") {
          fillRectRaw(buf, bw, bh, gx + c * sx, topY + row * sx, sx + 0.06, sx + 0.06, 0, r, g, b, a);
        }
      }
    }
  }
}

export function renderSceneToRgba(items, width, height, opts = {}) {
  const ss = opts.supersample ?? 2;
  const bw = width * ss;
  const bh = height * ss;
  const buf = new Uint8ClampedArray(bw * bh * 4);
  const bg = opts.transparentBg ? [255, 255, 255, 0] : parseColor(PALETTE.bg);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = bg[0];
    buf[i + 1] = bg[1];
    buf[i + 2] = bg[2];
    buf[i + 3] = bg[3];
  }

  for (const item of items) {
    const a = item.attrs;
    const op = a.opacity !== undefined ? Number(a.opacity) : 1;
    if (!(op > 0)) continue;
    if (item.el === "rect") {
      const x = Number(a.x) * ss;
      const y = Number(a.y) * ss;
      const w = Number(a.width) * ss;
      const h = Number(a.height) * ss;
      if (w <= 0 || h <= 0) continue;
      const rx = Number(a.rx || 0) * ss;
      const fillCol = parseColor(a.fill || "#FFFFFF");
      fillRectRaw(buf, bw, bh, x, y, w, h, rx, fillCol[0], fillCol[1], fillCol[2], fillCol[3] * op);
      if (a.stroke) {
        const sw = Number(a["stroke-width"] || 1) * ss;
        const sc = parseColor(a.stroke);
        const sa = sc[3] * op;
        // Stroke centered on edge: outer border minus inner cutout is approximated with 4 thin rounded bars.
        fillRectRaw(buf, bw, bh, x - sw / 2, y - sw / 2, w + sw, sw, 0, sc[0], sc[1], sc[2], sa);
        fillRectRaw(buf, bw, bh, x - sw / 2, y + h - sw / 2, w + sw, sw, 0, sc[0], sc[1], sc[2], sa);
        fillRectRaw(buf, bw, bh, x - sw / 2, y, sw, h, 0, sc[0], sc[1], sc[2], sa);
        fillRectRaw(buf, bw, bh, x + w - sw / 2, y, sw, h, 0, sc[0], sc[1], sc[2], sa);
      }
    } else if (item.el === "circle") {
      const cx = Number(a.cx) * ss;
      const cy = Number(a.cy) * ss;
      const r = Number(a.r) * ss;
      if (a.fill && a.fill !== "none") {
        const fc = parseColor(a.fill);
        fillEllipseRaw(buf, bw, bh, cx, cy, r, r, fc[0], fc[1], fc[2], fc[3] * op);
      }
      if (a.stroke) {
        const sw = Number(a["stroke-width"] || 1) * ss;
        const sc = parseColor(a.stroke);
        strokePolylineRaw(
          buf, bw, bh,
          Array.from({ length: 25 }, (_, k) => [cx + Math.cos((k / 24) * Math.PI * 2) * (r - sw / 2), cy + Math.sin((k / 24) * Math.PI * 2) * (r - sw / 2)]),
          sw / 2, sc, op, null,
        );
      }
    } else if (item.el === "ellipse") {
      const cx = Number(a.cx) * ss;
      const cy = Number(a.cy) * ss;
      const rx = Number(a.rx) * ss;
      const ry = Number(a.ry) * ss;
      const fc = parseColor(a.fill || "#000000");
      fillEllipseRaw(buf, bw, bh, cx, cy, rx, ry, fc[0], fc[1], fc[2], fc[3] * op);
    } else if (item.el === "line") {
      const sc = parseColor(a.stroke || "#000000");
      const sw = Number(a["stroke-width"] ?? a.width ?? 2) * ss;
      capsuleRaw(buf, bw, bh, Number(a.x1) * ss, Number(a.y1) * ss, Number(a.x2) * ss, Number(a.y2) * ss, sw / 2, sc[0], sc[1], sc[2], sc[3] * op);
    } else if (item.el === "poly" || item.el === "polygon") {
      const pts = parsePoints(a.points).map(([x, y]) => [x * ss, y * ss]);
      if (a.fill && a.fill !== "none") {
        fillPolygonRaw(buf, bw, bh, pts, parseColor(a.fill), op);
      }
      if (a.stroke) {
        const sw = Number(a["stroke-width"] || 1) * ss;
        strokePolylineRaw(buf, bw, bh, [...pts, pts[0]], sw / 2, parseColor(a.stroke), op, null);
      }
    } else if (item.el === "polyline") {
      const pts = parsePoints(a.points).map(([x, y]) => [x * ss, y * ss]);
      const sw = Number(a["stroke-width"] || 2) * ss;
      const dash = a["stroke-dasharray"]
        ? String(a["stroke-dasharray"]).split(/[\s,]+/).filter(Boolean).map((v) => Number(v) * ss)
        : null;
      strokePolylineRaw(buf, bw, bh, pts, sw / 2, parseColor(a.stroke || "#000000"), op, dash);
    } else if (item.el === "text") {
      drawBitmapText(buf, bw, bh, a.text, Number(a.x) * ss, Number(a.y) * ss, parseColor(a.fill || "#334155"), op);
    }
  }

  if (ss === 1) return { width, height, data: new Uint8Array(buf.buffer.slice(0)) };

  // 2x2 (or ss x ss) box downsample.
  const out = new Uint8Array(width * height * 4);
  const samples = ss * ss;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < ss; sy++) {
        const rowBase = ((y * ss + sy) * bw + x * ss) * 4;
        for (let sx = 0; sx < ss; sx++) {
          const idx = rowBase + sx * 4;
          r += buf[idx];
          g += buf[idx + 1];
          b += buf[idx + 2];
        }
      }
      const o = (y * width + x) * 4;
      out[o] = Math.round(r / samples);
      out[o + 1] = Math.round(g / samples);
      out[o + 2] = Math.round(b / samples);
      out[o + 3] = 255;
    }
  }
  return { width, height, data: out };
}

// Build an O(1) RGB->palette-index lookup table (32 levels per channel) from a fixed global palette.
// Using one shared palette for every frame of every GIF eliminates palette-flicker completely.
export function buildPaletteLookup(palette) {
  const lut = new Uint8Array(32 * 32 * 32);
  const n = Math.min(256, palette.length);
  for (let ri = 0; ri < 32; ri++) {
    const r = ri * 8 + 4;
    for (let gi = 0; gi < 32; gi++) {
      const g = gi * 8 + 4;
      for (let bi = 0; bi < 32; bi++) {
        const b = bi * 8 + 4;
        let best = 0;
        let bestD = Infinity;
        for (let k = 0; k < n; k++) {
          const c = palette[k];
          // Redmean-weighted Euclidean distance approximates perceptual similarity well.
          const dr = r - c[0];
          const dg = g - c[1];
          const db = b - c[2];
          const rm = (r + c[0]) * 0.5;
          const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
          if (d < bestD) {
            bestD = d;
            best = k;
          }
        }
        lut[(ri << 10) | (gi << 5) | bi] = best;
      }
    }
  }
  return lut;
}

export function mapRgbaToPaletteIndices(rgba, lut, out) {
  const count = rgba.length >> 2;
  const indices = out && out.length === count ? out : new Uint8Array(count);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
    indices[j] = lut[((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3)];
  }
  return indices;
}
