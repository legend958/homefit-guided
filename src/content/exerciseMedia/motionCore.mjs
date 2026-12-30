// Pure-JS vector motion engine shared by the React player, SMIL SVG generator, and GIF rasterizer.
export const VIEW_W = 320;
export const VIEW_H = 256;
export const GROUND_Y = 226;

export const DIM = {
  thigh: 48,
  shin: 48,
  foot: 20,
  torso: 60,
  shoulderHalfW: 19,
  hipHalfW: 12,
  upperArm: 31,
  foreArm: 29,
  headR: 13,
};

export const PALETTE = {
  skin: "#F5C6A0",
  skinDark: "#DDA37E",
  shirt: "#FF5A36",
  shirtDark: "#D94324",
  pants: "#2B3A4E",
  pantsDark: "#1E293B",
  shoe: "#FFFFFF",
  shoeEdge: "#94A3B8",
  hair: "#334155",
  line: "#1E293B",
  glove: "#E11D48",
  gloveDark: "#9F1239",
  mat: "#CCFBF1",
  matEdge: "#5EEAD4",
  teal: "#0F9F73",
  coral: "#E24A2A",
  bg: "#FFF7F5",
};

const DEG = Math.PI / 180;
export function dir(deg) {
  const r = deg * DEG;
  return { x: Math.sin(r), y: Math.cos(r) };
}
export function angleOf(dx, dy) {
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}
function add(a, b, scale = 1) {
  return { x: a.x + b.x * scale, y: a.y + b.y * scale };
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function smoothstep(t) {
  return t * t * (3 - 2 * t);
}
function easeValue(t, ease) {
  if (ease === "snap") return 1 - Math.pow(1 - t, 3);
  if (ease === "linear") return t;
  return smoothstep(t);
}
function lerpAngle(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return a + diff * t;
}
function r1(n) {
  return Math.round(n * 10) / 10;
}

export function solveIK(origin, target, l1, l2, bendSign = 1) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = clamp(rawD, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.05);
  const base = angleOf(dx, dy);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const a = Math.acos(cosA) / DEG;
  const seg1 = base + bendSign * a;
  const mid = add(origin, dir(seg1), l1);
  const end =
    rawD <= l1 + l2
      ? { x: target.x, y: target.y }
      : add(mid, dir(angleOf(target.x - mid.x, target.y - mid.y)), l2);
  return { mid, end };
}

export const BASE_DEFAULTS = {
  px: 158, py: 120, lean: 4, headTilt: 4,
  arm1: 10, fore1: 24, arm2: 14, fore2: 30,
  leg1: -4, shin1: 2, foot1: 58, leg2: 6, shin2: 0, foot2: 58,
  hand1: null, hand2: null, footTarget1: null, footTarget2: null,
};

const normCache = new WeakMap();
function getNormalized(motion) {
  let n = normCache.get(motion);
  if (!n) {
    n = motion.keyframes.map((kf) => ({
      t: kf.t,
      ease: kf.ease || motion.ease || "smooth",
      p: { ...BASE_DEFAULTS, ...(motion.defaults || {}), ...(kf.p || {}) },
    }));
    normCache.set(motion, n);
  }
  return n;
}

export function sampleParams(motion, timeMs) {
  const kfs = getNormalized(motion);
  const dur = motion.durationMs || 2400;
  const u = (((timeMs % dur) + dur) % dur) / dur;
  let i0 = kfs.length - 1;
  for (let i = 0; i < kfs.length; i++) {
    if (kfs[i].t <= u) i0 = i;
  }
  const i1 = (i0 + 1) % kfs.length;
  const k0 = kfs[i0];
  const k1 = kfs[i1];
  const t0 = k0.t;
  let t1 = k1.t;
  if (i1 === 0) t1 += 1;
  const uu = u < t0 ? u + 1 : u;
  const rawT = t1 === t0 ? 1 : clamp((uu - t0) / (t1 - t0), 0, 1);
  const s = easeValue(rawT, k0.ease);
  const out = {};
  for (const key of Object.keys(BASE_DEFAULTS)) {
    const a = k0.p[key];
    const b = k1.p[key];
    if (Array.isArray(a) && Array.isArray(b)) {
      out[key] = [lerp(a[0], b[0], s), lerp(a[1], b[1], s)];
    } else if (Array.isArray(a) || Array.isArray(b)) {
      out[key] = rawT < 0.5 ? (Array.isArray(a) ? [...a] : null) : Array.isArray(b) ? [...b] : null;
    } else {
      out[key] = typeof a === "number" && typeof b === "number" ? lerpAngle(a, b, s) : s < 0.5 ? a : b;
    }
  }
  return out;
}

export function getPhase(motion, timeMs) {
  const dur = motion.durationMs || 2400;
  const u = (((timeMs % dur) + dur) % dur) / dur;
  const phases = motion.phases || [{ start: 0, end: 1, label: motion.label || "Follow the motion" }];
  for (let i = 0; i < phases.length; i++) {
    const ph = phases[i];
    const end = ph.end ?? (i + 1 < phases.length ? phases[i + 1].start : 1);
    if (u >= ph.start && u < end) return { label: ph.label, index: i, u };
  }
  return { label: phases[0].label, index: 0, u };
}

export function computeSkeleton(motion, p) {
  const view = motion.view || "side";
  const flip = motion.facing === "left";
  const mx = (x) => (flip ? VIEW_W - x : x);
  const mirrorPoint = (q) => ({ x: mx(q.x), y: q.y });

  const px = p.px;
  const py = p.py;
  const T = 180 - p.lean;
  const uTorso = dir(T);
  const uRight = { x: -uTorso.y, y: uTorso.x };
  const pelvis = { x: px, y: py };
  const neck = add(pelvis, uTorso, DIM.torso);
  const shoulderCenter = add(pelvis, uTorso, DIM.torso - 9);
  const head = add(neck, dir(T - (p.headTilt || 0)), 18);

  const s = {
    pelvis: mirrorPoint(pelvis),
    neck: mirrorPoint(neck),
    shoulderCenter: mirrorPoint(shoulderCenter),
    head: mirrorPoint(head),
    uTorso: { x: flip ? -uTorso.x : uTorso.x, y: uTorso.y },
    uRight: { x: flip ? -uRight.x : uRight.x, y: uRight.y },
    p,
  };
  for (const slot of [1, 2]) {
    const lateral = view === "front" ? (slot === 1 ? -1 : 1) : slot === 1 ? -0.22 : 0.22;
    const shoulder = add(shoulderCenter, uRight, DIM.shoulderHalfW * lateral);
    const hip = add(pelvis, uRight, DIM.hipHalfW * lateral);
    let elbow, wrist, knee, ankle;
    const ht = p[`hand${slot}`];
    if (Array.isArray(ht)) {
      const r = solveIK(shoulder, { x: ht[0], y: ht[1] }, DIM.upperArm, DIM.foreArm, motion[`armBend${slot}`] ?? motion.armBend ?? -1);
      elbow = r.mid;
      wrist = r.end;
    } else {
      elbow = add(shoulder, dir(p[`arm${slot}`]), DIM.upperArm);
      wrist = add(elbow, dir(p[`fore${slot}`]), DIM.foreArm);
    }
    const ft = p[`footTarget${slot}`];
    if (Array.isArray(ft)) {
      const r = solveIK(hip, { x: ft[0], y: ft[1] }, DIM.thigh, DIM.shin, motion[`legBend${slot}`] ?? motion.legBend ?? 1);
      knee = r.mid;
      ankle = r.end;
    } else {
      knee = add(hip, dir(p[`leg${slot}`]), DIM.thigh);
      ankle = add(knee, dir(p[`shin${slot}`]), DIM.shin);
    }
    const toe = add(ankle, dir(p[`foot${slot}`]), DIM.foot);
    s[`shoulder${slot}`] = mirrorPoint(shoulder);
    s[`elbow${slot}`] = mirrorPoint(elbow);
    s[`wrist${slot}`] = mirrorPoint(wrist);
    s[`hip${slot}`] = mirrorPoint(hip);
    s[`knee${slot}`] = mirrorPoint(knee);
    s[`ankle${slot}`] = mirrorPoint(ankle);
    s[`toe${slot}`] = mirrorPoint(toe);
  }
  return s;
}

// Expand static props once into canonical (facing-right) primitives.
export function expandProps(motion) {
  const out = [];
  const props = motion.props || [];
  let hasGround = false;
  for (const prop of props) {
    if (prop.kind === "wall") {
      out.push({ el: "rect", attrs: { x: prop.x, y: prop.y ?? 20, width: prop.w, height: prop.h ?? 206, rx: 3, fill: "#E2E8F0" } });
      out.push({ el: "line", attrs: { x1: prop.x, y1: prop.y ?? 20, x2: prop.x, y2: (prop.y ?? 20) + (prop.h ?? 206), stroke: "#CBD5E1", "stroke-width": 2 } });
    } else if (prop.kind === "chair") {
      const left = prop.x - prop.w / 2;
      out.push({ el: "rect", attrs: { x: left, y: prop.seatY, width: prop.w, height: 7, rx: 3, fill: "#E2E8F0", stroke: "#CBD5E1" } });
      out.push({ el: "rect", attrs: { x: left, y: prop.seatY - (prop.backH || 42), width: 7, height: (prop.backH || 42) + 7, rx: 3, fill: "#E2E8F0" } });
      out.push({ el: "line", attrs: { x1: left + 7, y1: prop.seatY + 7, x2: left + 7, y2: GROUND_Y + 4, stroke: "#CBD5E1", "stroke-width": 5, "stroke-linecap": "round" } });
      out.push({ el: "line", attrs: { x1: left + prop.w - 7, y1: prop.seatY + 7, x2: left + prop.w - 7, y2: GROUND_Y + 4, stroke: "#CBD5E1", "stroke-width": 5, "stroke-linecap": "round" } });
      hasGround = true;
    } else if (prop.kind === "mat" || prop.kind === "floor") {
      out.push({
        el: "rect",
        attrs: {
          x: prop.x ?? 34,
          y: prop.y ?? GROUND_Y - 2,
          width: prop.w ?? 252,
          height: prop.h ?? 9,
          rx: 4.5,
          fill: prop.color || (prop.kind === "mat" ? PALETTE.mat : "#F1F5F9"),
          stroke: prop.edge || (prop.kind === "mat" ? PALETTE.matEdge : "#CBD5E1"),
          "stroke-width": 1.5,
        },
      });
      hasGround = true;
    }
  }
  if (!hasGround) {
    out.push({ el: "line", attrs: { x1: 40, y1: GROUND_Y + 4, x2: 280, y2: GROUND_Y + 4, stroke: "#E2E8F0", "stroke-width": 3, "stroke-linecap": "round" } });
  }
  return out;
}

const propCache = new WeakMap();
function getProps(motion) {
  let p = propCache.get(motion);
  if (!p) {
    p = expandProps(motion);
    propCache.set(motion, p);
  }
  return p;
}

function mirrorAttrs(el, attrs, flip) {
  if (!flip) return attrs;
  const out = { ...attrs };
  if (el === "rect") {
    out.x = r1(VIEW_W - attrs.x - (attrs.width || 0));
  } else if (el === "circle" || el === "ellipse") {
    out.cx = r1(VIEW_W - attrs.cx);
  } else if (el === "line") {
    out.x1 = r1(VIEW_W - attrs.x1);
    out.x2 = r1(VIEW_W - attrs.x2);
  } else if (el === "poly" || el === "polyline" || el === "pathPts") {
    out.points = attrs.points
      .split(" ")
      .map((pair) => {
        const [x, y] = pair.split(",");
        return `${r1(VIEW_W - Number(x))},${y}`;
      })
      .join(" ");
  }
  return out;
}

function quadPoints(x1, y1, cx, cy, x2, y2, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    pts.push({ x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2, y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2 });
  }
  return pts;
}
function arrowHead(tip, prev, size = 11) {
  const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
  return [
    tip,
    { x: tip.x - Math.cos(ang - 0.45) * size, y: tip.y - Math.sin(ang - 0.45) * size },
    { x: tip.x - Math.cos(ang + 0.45) * size, y: tip.y - Math.sin(ang + 0.45) * size },
  ];
}

function polyStr(pts) {
  return pts.map((p) => `${r1(p.x)},${r1(p.y)}`).join(" ");
}

export function buildScene(motion, timeMs, opts = {}) {
  const flip = motion.facing === "left";
  const p = sampleParams(motion, timeMs);
  const s = computeSkeleton(motion, p);
  const view = motion.view || "side";
  const side = view === "side";
  const items = [];
  const push = (el, attrs, animKeys = null) => items.push({ el, attrs, animKeys });
  const line = (a, b, color, width, extra = {}) => ({
    el: "line",
    attrs: { x1: r1(a.x), y1: r1(a.y), x2: r1(b.x), y2: r1(b.y), stroke: color, "stroke-width": width, "stroke-linecap": "round", ...extra },
  });
  const circle = (c, r, fill, extra = {}) => ({
    el: "circle",
    attrs: { cx: r1(c.x), cy: r1(c.y), r, fill, ...extra },
  });
  const pushPrim = (pr, keys) => push(pr.el, pr.attrs, keys);

  if (!opts.transparentBg) {
    push("rect", { x: 0, y: 0, width: VIEW_W, height: VIEW_H, rx: 20, fill: PALETTE.bg });
  }
  push("circle", { cx: flip ? VIEW_W - 160 : 160, cy: 122, r: 86, fill: "#FFEDE9", opacity: 0.5 });
  push("ellipse", {
    cx: flip ? VIEW_W - (motion.shadowX ?? 158) : motion.shadowX ?? 158,
    cy: GROUND_Y + 2,
    rx: motion.shadowRx ?? 70,
    ry: 6,
    fill: "#0F172A",
    opacity: 0.06,
  });

  for (const pr of getProps(motion)) {
    push(pr.el, mirrorAttrs(pr.el, pr.attrs, flip));
  }

  // Guide arrows (2 fixed slots)
  const arrows = motion.arrows || [];
  const phase = getPhase(motion, timeMs);
  for (let i = 0; i < 2; i++) {
    const a = arrows[i];
    let alpha = 0;
    if (a) {
      for (const win of a.windows || [[a.start ?? 0, a.end ?? 1]]) {
        const [ws, we] = win;
        if (phase.u >= ws && phase.u <= we) {
          const local = (phase.u - ws) / Math.max(0.01, we - ws);
          alpha = clamp(Math.min(local * 5, (1 - local) * 5, 1), 0, 1);
        }
      }
    }
    alpha = r1(alpha);
    const color = a?.color || PALETTE.teal;
    const x1 = a ? (flip ? VIEW_W - a.x1 : a.x1) : 0;
    const y1 = a ? a.y1 : 0;
    const x2 = a ? (flip ? VIEW_W - a.x2 : a.x2) : 0;
    const y2 = a ? a.y2 : 0;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const curve = (a?.curve || 0) * (flip ? -1 : 1);
    const cx = (x1 + x2) / 2 + nx * curve;
    const cy = (y1 + y2) / 2 + ny * curve;
    const pts = quadPoints(x1, y1, cx, cy, x2, y2);
    push("polyline", {
      points: polyStr(pts),
      fill: "none",
      stroke: color,
      "stroke-width": 3.5,
      "stroke-linecap": "round",
      "stroke-dasharray": "5 4",
      opacity: alpha,
    }, ["points", "opacity"]);
    const headPts = arrowHead(pts[12], pts[11]);
    push("poly", { points: polyStr(headPts), fill: color, opacity: alpha }, ["points", "opacity"]);
  }

  // Figure
  const gloves = !!motion.gloves;
  const skinFar = side ? PALETTE.skinDark : PALETTE.skin;
  const shirtFar = side ? PALETTE.shirtDark : PALETTE.shirt;
  const pantsFar = side ? PALETTE.pantsDark : PALETTE.pants;
  const xyKeys = ["x1", "y1", "x2", "y2"];

  const legLimb = (slot, far) => {
    const pants = far ? pantsFar : PALETTE.pants;
    pushPrim(line(s[`hip${slot}`], s[`knee${slot}`], pants, far ? 18 : 19), xyKeys);
    pushPrim(line(s[`knee${slot}`], s[`ankle${slot}`], pants, far ? 14 : 15), xyKeys);
    pushPrim(line(s[`ankle${slot}`], s[`toe${slot}`], PALETTE.shoeEdge, far ? 12 : 13), xyKeys);
    pushPrim(line(s[`ankle${slot}`], s[`toe${slot}`], far ? "#F1F5F9" : PALETTE.shoe, far ? 8.5 : 9.5), xyKeys);
  };
  const armLimb = (slot, far) => {
    const sh = s[`shoulder${slot}`];
    const el = s[`elbow${slot}`];
    const wr = s[`wrist${slot}`];
    pushPrim(line(sh, el, far ? shirtFar : PALETTE.shirt, 14), xyKeys);
    pushPrim(line(el, wr, far ? skinFar : PALETTE.skin, 10.5), xyKeys);
    if (gloves) {
      const g = add(wr, dir(angleOf(wr.x - el.x, wr.y - el.y)), 4);
      push("circle", { cx: r1(g.x), cy: r1(g.y), r: 10.5, fill: far ? PALETTE.gloveDark : PALETTE.glove, stroke: PALETTE.line, "stroke-width": 1.5 }, ["cx", "cy"]);
    } else {
      pushPrim(circle(wr, 5.6, far ? skinFar : PALETTE.skin), ["cx", "cy"]);
    }
  };

  legLimb(1, true);
  legLimb(2, false);
  if (side) armLimb(1, true);

  // Shorts
  const uR = s.uRight;
  const uT = s.uTorso;
  const hipW = side ? 24 : 34;
  const shortsPoly = [
    add(add(s.pelvis, uT, 9), uR, -hipW / 2),
    add(add(s.pelvis, uT, 9), uR, hipW / 2),
    add(add(s.pelvis, uT, -12), uR, hipW / 2 - 2),
    add(add(s.pelvis, uT, -12), uR, -hipW / 2 + 2),
  ];
  push("poly", { points: polyStr(shortsPoly), fill: PALETTE.pants }, ["points"]);

  // Torso shirt
  const shW = side ? 25 : DIM.shoulderHalfW * 2 + 16;
  const torsoPoly = [
    add(add(s.pelvis, uT, 8), uR, -(hipW - 2) / 2),
    add(add(s.pelvis, uT, 8), uR, (hipW - 2) / 2),
    add(add(s.pelvis, uT, DIM.torso - 4), uR, shW / 2 - 3),
    add(add(s.pelvis, uT, DIM.torso - 4), uR, -shW / 2 + 3),
  ];
  push("poly", { points: polyStr(torsoPoly), fill: PALETTE.shirt, stroke: PALETTE.shirtDark, "stroke-width": 1.5 }, ["points"]);

  if (!side) armLimb(1, false);
  armLimb(2, false);

  // Neck & head
  pushPrim(line(s.neck, add(s.neck, uT, 11), PALETTE.skin, 11), xyKeys);
  pushPrim(circle(s.head, DIM.headR, PALETTE.skin, { stroke: "rgba(15,23,42,0.2)", "stroke-width": 1 }), ["cx", "cy"]);

  // Hair arc on top/back of head
  const topAng = Math.atan2(uT.y, uT.x) + (side ? (flip ? 0.35 : -0.35) : 0);
  const hairPts = [];
  for (let k = 0; k <= 6; k++) {
    const a = topAng - 1.35 + (k / 6) * 2.7;
    hairPts.push({ x: s.head.x + Math.cos(a) * (DIM.headR - 0.5), y: s.head.y + Math.sin(a) * (DIM.headR - 0.5) });
  }
  push("polyline", { points: polyStr(hairPts), fill: "none", stroke: PALETTE.hair, "stroke-width": 5.5, "stroke-linecap": "round" }, ["points"]);

  // Phase pill + label
  const showLabel = opts.showLabel !== false;
  push("rect", {
    x: showLabel ? 34 : 0,
    y: showLabel ? 235 : 0,
    width: showLabel ? 252 : 0,
    height: showLabel ? 17 : 0,
    rx: 8.5,
    fill: "#FFFFFF",
    stroke: "#E2E8F0",
    "stroke-width": 1,
  });
  push("text", {
    x: 160,
    y: 247,
    "text-anchor": "middle",
    "font-family": "Arial, sans-serif",
    "font-size": 10.5,
    "font-weight": 700,
    fill: "#334155",
    opacity: showLabel ? 1 : 0,
    text: phase.label,
  }, ["text", "opacity"]);

  return items;
}

export function sceneToSvgMarkup(items, opts = {}) {
  const parts = [];
  const showBg = opts.includeBackground !== false;
  items.forEach((item, idx) => {
    if (!showBg && idx === 0 && item.el === "rect") return;
    const tag = item.el === "poly" ? "polygon" : item.el;
    const open = attrsToString(item.attrs);
    if (item.el === "text") {
      parts.push(`<${tag} ${open}>${escapeXml(item.attrs.text ?? "")}</${tag}>`);
    } else {
      parts.push(`<${tag} ${open}/>`);
    }
  });
  return parts.join("");
}

export function sceneToStaticSvg(motion, timeMs, opts = {}) {
  const items = buildScene(motion, timeMs, opts);
  const label = opts.labelOverride || motion.name;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW_W}" height="${VIEW_H}" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${escapeXml(label)}">${sceneToSvgMarkup(items, opts)}</svg>`;
}

function escapeXml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function attrsToString(attrs, { includeText = false } = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text" || v === undefined || v === null) continue;
    const name = k === "stroke-width" || k === "stroke-linecap" || k === "stroke-dasharray" || k === "text-anchor" || k === "font-family" || k === "font-size" || k === "font-weight" ? k : k;
    parts.push(`${name}="${escapeXml(v)}"`);
  }
  void includeText;
  return parts.join(" ");
}

const SMIL_ATTR_MAP = {
  "stroke-width": "stroke-width",
  cx: "cx",
  cy: "cy",
  x1: "x1",
  y1: "y1",
  x2: "x2",
  y2: "y2",
  r: "r",
  points: "points",
  opacity: "opacity",
};

export function buildAnimatedSvg(motion, samples = 36) {
  const durMs = motion.durationMs || 2400;
  const frames = [];
  for (let i = 0; i <= samples; i++) {
    frames.push(buildScene(motion, (i / samples) * durMs));
  }
  const keyTimes = Array.from({ length: samples + 1 }, (_, i) => (i / samples).toFixed(4).replace(/0+$/, "").replace(/\.$/, ".0") || "0");
  const out = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW_W}" height="${VIEW_H}" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${escapeXml(motion.name)} animated exercise demonstration">`,
  );
  out.push(`<title>${escapeXml(motion.name)}</title>`);
  const first = frames[0];
  for (let idx = 0; idx < first.length; idx++) {
    const el = first[idx].el;
    const attrs = first[idx].attrs;
    const tag = el === "poly" ? "polygon" : el === "polyline" ? "polyline" : el;
    const openAttrs = attrsToString(attrs);
    const animParts = [];
    const keys = first[idx].animKeys || [];
    for (const k of keys) {
      if (k === "text") continue;
      const vals = frames.map((f) => f[idx].attrs[k]);
      const allSame = vals.every((v) => v === vals[0]);
      if (allSame) continue;
      const target = SMIL_ATTR_MAP[k] || k;
      animParts.push(
        `<animate attributeName="${target}" values="${vals.map(escapeXml).join(";")}" keyTimes="${keyTimes.join(";")}" dur="${durMs}ms" repeatCount="indefinite" calcMode="linear"/>`,
      );
    }
    // Discrete text label switching using stacked texts is complex; use animate on opacity per distinct label.
    if (el === "text") {
      const { opacity: _op, ...textAttrs } = attrs;
      void _op;
      const baseAttrs = attrsToString(textAttrs);
      const labels = [...new Set(frames.map((f) => f[idx].attrs.text))];
      for (const label of labels) {
        const vals = frames.map((f) => (f[idx].attrs.text === label ? "1" : "0"));
        out.push(
          `<text ${baseAttrs} opacity="${vals[0]}">${escapeXml(label)}<animate attributeName="opacity" values="${vals.join(";")}" keyTimes="${keyTimes.join(";")}" dur="${durMs}ms" repeatCount="indefinite" calcMode="discrete"/></text>`,
        );
      }
      continue;
    }
    if (animParts.length) {
      out.push(`<${tag} ${openAttrs}>${animParts.join("")}</${tag}>`);
    } else {
      out.push(`<${tag} ${openAttrs}/>`);
    }
  }
  out.push("</svg>");
  return out.join("\n");
}
