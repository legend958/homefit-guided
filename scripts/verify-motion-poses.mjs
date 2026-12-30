// ASCII stick-figure renderer + numeric pose invariant checks (no image vision needed).
import { ALL_MOTIONS, MOTION_BY_SLUG } from "../src/content/exerciseMedia/catalog.mjs";
import { computeSkeleton, sampleParams, VIEW_W, VIEW_H, GROUND_Y, DIM, dir } from "../src/content/exerciseMedia/motionCore.mjs";

export function renderAscii(motion, timeMs, cols = 48, rows = 24) {
  const p = sampleParams(motion, timeMs);
  const s = computeSkeleton(motion, p);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => " "));
  const prio = Array.from({ length: rows }, () => Array.from({ length: cols }, () => -1));
  const sx = (x) => (x / VIEW_W) * (cols - 1);
  const sy = (y) => (y / VIEW_H) * (rows - 1);

  const put = (x, y, ch, pr = 1) => {
    const c = Math.round(sx(x));
    const r = Math.round(sy(y));
    if (c >= 0 && c < cols && r >= 0 && r < rows) {
      if (pr >= prio[r][c]) {
        grid[r][c] = ch;
        prio[r][c] = pr;
      }
    }
  };
  const drawLine = (a, b, pr, ch = "-") => {
    const steps = Math.ceil(Math.max(Math.abs(sx(b.x) - sx(a.x)), Math.abs(sy(b.y) - sy(a.y))) * 3) + 1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      put(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, ch, pr);
    }
  };

  // Floor / props
  const flip = motion.facing === "left" ? (x) => VIEW_W - x : (x) => x;
  for (const prop of motion.props || []) {
    if (prop.kind === "mat" || prop.kind === "floor") {
      const x0 = flip(prop.x ?? 34);
      const x1 = flip((prop.x ?? 34) + (prop.w ?? 252));
      const y = prop.y ?? GROUND_Y - 2;
      drawLine({ x: x0, y }, { x: x1, y }, 0, "_");
    } else if (prop.kind === "wall") {
      const x0 = flip(prop.x);
      drawLine({ x: x0, y: 24 }, { x: x0, y: 228 }, 0, ":");
    } else if (prop.kind === "chair") {
      const cx = flip(prop.x);
      drawLine({ x: cx - 30, y: prop.seatY }, { x: cx + 30, y: prop.seatY }, 0, "=");
      drawLine({ x: cx - 30, y: prop.seatY - 40 }, { x: cx - 30, y: prop.seatY }, 0, "|");
    }
  }
  drawLine({ x: 40, y: 230 }, { x: 280, y: 230 }, 0, ".");

  // Far limbs (light chars)
  drawLine(s.hip1, s.knee1, 1, ":");
  drawLine(s.knee1, s.ankle1, 1, ":");
  drawLine(s.ankle1, s.toe1, 1, "-");
  drawLine(s.shoulder1, s.elbow1, 2, "-");
  drawLine(s.elbow1, s.wrist1, 2, ".");

  // Torso & neck
  drawLine(s.pelvis, s.neck, 3, "T");
  drawLine(s.neck, s.head, 4, "|");

  // Near limbs
  drawLine(s.hip2, s.knee2, 4, "#");
  drawLine(s.knee2, s.ankle2, 4, "+");
  drawLine(s.ankle2, s.toe2, 4, "_");
  drawLine(s.shoulder2, s.elbow2, 4, "o");
  drawLine(s.elbow2, s.wrist2, 4, "=");

  // Hands / gloves
  for (const slot of [1, 2]) {
    const wr = s[`wrist${slot}`];
    if (motion.gloves) {
      put(wr.x, wr.y, "G", 6);
      put(wr.x + 6, wr.y, "G", 6);
      put(wr.x - 6, wr.y, "G", 6);
    } else {
      put(wr.x, wr.y, slot === 1 ? "x" : "o", 6);
    }
  }

  // Head circle
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2;
    put(s.head.x + Math.cos(a) * 12, s.head.y + Math.sin(a) * 12, "O", 7);
  }
  put(s.head.x, s.head.y, "@", 7);
  void dir;
  return grid.map((row) => row.join(""));
}

function floorYOf(motion) {
  // top surface of mat/floor prop or ground line
  for (const pr of motion.props || []) {
    if (pr.kind === "mat" || pr.kind === "floor") return (pr.y ?? GROUND_Y - 2) + (pr.h ?? 9);
  }
  return GROUND_Y + 4;
}

export function checkMotionGeometry(motion, samples = 24) {
  const issues = [];
  const dur = motion.durationMs || 2400;
  const floorTop = (() => {
    for (const pr of motion.props || []) {
      if (pr.kind === "mat" || pr.kind === "floor") return pr.y ?? GROUND_Y - 2;
    }
    for (const pr of motion.props || []) {
      if (pr.kind === "chair") return GROUND_Y + 4;
    }
    for (const pr of motion.props || []) {
      if (pr.kind === "wall") return GROUND_Y + 4;
    }
    return GROUND_Y + 4;
  })();
  const matBottom = (() => {
    for (const pr of motion.props || []) {
      if (pr.kind === "mat") return (pr.y ?? GROUND_Y - 2) + (pr.h ?? 9);
    }
    return GROUND_Y + 4;
  })();
  const isFloorExercise = (motion.props || []).some((pr) => pr.kind === "mat");

  let minAnkle = Infinity, maxAnkle = -Infinity, minKnee = Infinity, minHandHead = Infinity, maxToeY = -Infinity, minFootY = Infinity;

  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * dur;
    const p = sampleParams(motion, t);
    const s = computeSkeleton(motion, p);
    const label = `t=${(t / 1000).toFixed(2)}s`;

    // Bone lengths
    for (const slot of [1, 2]) {
      const ua = Math.hypot(s[`elbow${slot}`].x - s[`shoulder${slot}`].x, s[`elbow${slot}`].y - s[`shoulder${slot}`].y);
      const fa = Math.hypot(s[`wrist${slot}`].x - s[`elbow${slot}`].x, s[`wrist${slot}`].y - s[`elbow${slot}`].y);
      const th = Math.hypot(s[`knee${slot}`].x - s[`hip${slot}`].x, s[`knee${slot}`].y - s[`hip${slot}`].y);
      const sh = Math.hypot(s[`ankle${slot}`].x - s[`knee${slot}`].x, s[`ankle${slot}`].y - s[`knee${slot}`].y);
      if (Math.abs(ua - DIM.upperArm) > 1.5) issues.push(`${label}: slot ${slot} upperArm len ${ua.toFixed(1)}`);
      if (Math.abs(fa - DIM.foreArm) > 1.5) issues.push(`${label}: slot ${slot} foreArm len ${fa.toFixed(1)}`);
      if (Math.abs(th - DIM.thigh) > 1.5) issues.push(`${label}: slot ${slot} thigh len ${th.toFixed(1)}`);
      if (Math.abs(sh - DIM.shin) > 1.5) issues.push(`${label}: slot ${slot} shin len ${sh.toFixed(1)}`);

      const wr = s[`wrist${slot}`];
      const headDist = Math.hypot(wr.x - s.head.x, wr.y - s.head.y);
      minHandHead = Math.min(minHandHead, headDist);
      if (headDist < DIM.headR + 2) issues.push(`${label}: hand ${slot} overlaps head (dist ${headDist.toFixed(1)})`);

      const kn = s[`knee${slot}`], an = s[`ankle${slot}`], to = s[`toe${slot}`];
      if (kn.y > matBottom + 3) issues.push(`${label}: knee ${slot} below floor/mat bottom (y=${kn.y.toFixed(1)} > ${matBottom.toFixed(1)})`);
      if (an.y > matBottom + 6) issues.push(`${label}: ankle ${slot} below floor/mat bottom (y=${an.y.toFixed(1)})`);
      if (to.y > matBottom + 7) issues.push(`${label}: toe ${slot} below floor (y=${to.y.toFixed(1)})`);
      if (wr.y > matBottom + 3) issues.push(`${label}: wrist ${slot} below mat/floor (y=${wr.y.toFixed(1)} > ${matBottom.toFixed(1)})`);

      minAnkle = Math.min(minAnkle, an.y);
      maxAnkle = Math.max(maxAnkle, an.y);
      minKnee = Math.min(minKnee, kn.y);
      maxToeY = Math.max(maxToeY, to.y);
      minFootY = Math.min(minFootY, to.y);
    }
    if (s.head.y + DIM.headR > matBottom + 4) {
      issues.push(`${label}: head below mat/floor (bottom y=${(s.head.y + DIM.headR).toFixed(1)} > ${matBottom.toFixed(1)})`);
    }
    if (s.pelvis.y > matBottom - 6) {
      issues.push(`${label}: pelvis at/below floor (y=${s.pelvis.y.toFixed(1)})`);
    }
    void floorTop;
  }

  if (!isFloorExercise) {
    // Standing: at least one ankle must be reasonably close to ground throughout (no floating)
    for (let i = 0; i < samples; i++) {
      const t = (i / samples) * dur;
      const s = computeSkeleton(motion, sampleParams(motion, t));
      const bestAnkleY = Math.max(s.ankle1.y, s.ankle2.y); // lower foot on screen = larger y
      if (bestAnkleY < floorYOf(motion) - 26) {
        issues.push(`t=${(t / 1000).toFixed(2)}s: feet floating (lower ankle y=${bestAnkleY.toFixed(1)}, ground ~${floorYOf(motion).toFixed(1)})`);
      }
    }
  }

  return {
    slug: motion.slug,
    issues: [...new Set(issues)].slice(0, 8),
    issueCount: issues.length,
    stats: {
      minAnkleY: Math.round(minAnkle),
      maxLowerAnkleNote: Math.round(maxAnkle),
      minKneeY: Math.round(minKnee),
      minHandHeadDist: Math.round(minHandHead),
      maxToeY: Math.round(maxToeY),
    },
  };
}

function drawSideBySide(a, b) {
  const out = [];
  for (let r = 0; r < a.length; r++) out.push(`${a[r]}   ${b[r]}`);
  return out.join("\n");
}

if (process.argv.includes("--dump")) {
  const fs = await import("node:fs");
  const lines = [];
  for (const m of ALL_MOTIONS) {
    const dur = m.durationMs || 2400;
    lines.push(`================ ${m.slug} (${m.view || "side"}${m.facing === "left" ? ", flipL" : ""}) ================`);
    lines.push("u=0.00                                           u=0.50");
    lines.push(drawSideBySide(renderAscii(m, 0), renderAscii(m, 0.5 * dur)));
    lines.push("u=0.25                                           u=0.75");
    lines.push(drawSideBySide(renderAscii(m, 0.25 * dur), renderAscii(m, 0.75 * dur)));
    lines.push("");
  }
  fs.writeFileSync(".media-preview/ascii-poses.txt", lines.join("\n"), "utf8");
  console.log("Wrote .media-preview/ascii-poses.txt with", ALL_MOTIONS.length, "motions");
  process.exit(0);
}

const args = process.argv.slice(2);
if (args.includes("--check-all")) {
  let bad = 0;
  for (const m of ALL_MOTIONS) {
    const res = checkMotionGeometry(m, 32);
    if (res.issueCount) {
      bad++;
      console.log(`\n[${res.slug}] ${res.issueCount} issue(s) — stats ${JSON.stringify(res.stats)}`);
      for (const iss of res.issues) console.log("  -", iss);
    }
  }
  console.log(`\nChecked ${ALL_MOTIONS.length} motions: ${bad} with issues, ${ALL_MOTIONS.length - bad} clean.`);
} else {
  const start = Number(args[0] ?? 0);
  const count = Number(args[1] ?? 6);
  const slice = args[0] && Number.isNaN(start)
    ? args.map((s) => MOTION_BY_SLUG[s]).filter(Boolean)
    : ALL_MOTIONS.slice(start, start + count);
  for (const m of slice) {
    const dur = m.durationMs || 2400;
    const tA = 0 * dur;
    const tB = 0.5 * dur;
    const tC = 0.22 * dur;
    const tD = 0.74 * dur;
    console.log(`\n================ ${m.slug} (${m.view || "side"}${m.facing === "left" ? ", flipL" : ""}) ================`);
    console.log(`t=0.00                                         t=0.50`);
    console.log(drawSideBySide(renderAscii(m, tA), renderAscii(m, tB)));
    console.log(`t=0.22                                         t=0.74`);
    console.log(drawSideBySide(renderAscii(m, tC), renderAscii(m, tD)));
  }
}
