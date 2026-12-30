import { STANDING_MOTIONS } from "./motionsStanding.mjs";
import { STRENGTH_MOTIONS } from "./motionsStrength.mjs";
import { FLOOR_MOTIONS } from "./motionsFloor.mjs";
import { MARTIAL_MOTIONS } from "./motionsMartial.mjs";
import { BASKETBALL_MOTIONS } from "./motionsBasketball.mjs";

export const ALL_MOTIONS = [
  ...STANDING_MOTIONS,
  ...STRENGTH_MOTIONS,
  ...FLOOR_MOTIONS,
  ...MARTIAL_MOTIONS,
  ...BASKETBALL_MOTIONS,
];

export const MOTION_BY_SLUG = Object.fromEntries(ALL_MOTIONS.map((m) => [m.slug, m]));

export const ALIAS_TO_SLUG = {
  "pushup": "push-up",
  "push-ups": "push-up",
  "pushups": "push-up",
  "floor-push-up": "push-up",
  "floor-pushup": "push-up",
  "standard-push-up": "push-up",
  "wall-push-up": "wall-pushup",
  "wall-push-ups": "wall-pushup",
  "incline-pushup": "wall-pushup",
  "incline-push-up": "wall-pushup",
  "knee-push-ups": "knee-pushup",
  "knee-push-up": "knee-pushup",
  "calf-raise": "standing-calf-raise",
  "calf-raises": "standing-calf-raise",
  "heel-raises": "standing-calf-raise",
  "side-bends": "standing-side-bends",
  "side-bend": "standing-side-bends",
  "high-knees": "high-knees-march",
  "high-knee-march": "high-knees-march",
  "march-cooldown": "march-in-place",
  "cooldown-march": "march-in-place",
  "easy-march": "march-in-place",
  "marching-in-place": "march-in-place",
  "step-jack": "step-jacks",
  "step-touch": "step-touches",
  "side-step-touch": "step-touches",
  "jumping-jacks": "jumping-jacks-low-impact",
  "jumping-jack": "jumping-jacks-low-impact",
  "low-impact-jumping-jacks": "jumping-jacks-low-impact",
  "squat": "bodyweight-squat",
  "squats": "bodyweight-squat",
  "air-squat": "bodyweight-squat",
  "air-squats": "bodyweight-squat",
  "chair-squats": "chair-squat",
  "box-squat": "chair-squat",
  "box-squats": "chair-squat",
  "sit-to-stands": "sit-to-stand",
  "sit-to-stand-squat": "sit-to-stand",
  "reverse-lunges": "reverse-lunge",
  "back-lunge": "reverse-lunge",
  "back-lunges": "reverse-lunge",
  "lunges": "forward-lunge",
  "lunge": "forward-lunge",
  "forward-lunges": "forward-lunge",
  "static-lunge": "forward-lunge",
  "lateral-lunges": "lateral-lunge",
  "side-lunges": "lateral-lunge",
  "side-lunge": "lateral-lunge",
  "sumo-squats": "sumo-squat",
  "wide-squat": "sumo-squat",
  "glute-bridges": "glute-bridge",
  "hip-bridge": "glute-bridge",
  "hip-bridges": "glute-bridge",
  "hip-thrust": "glute-bridge",
  "bird-dogs": "bird-dog",
  "quadruped-opposite-reach": "bird-dog",
  "dead-bugs": "dead-bug",
  "plank-hold": "plank",
  "high-plank": "plank",
  "high-plank-hold": "plank",
  "front-plank": "forearm-plank",
  "elbow-plank": "forearm-plank",
  "plank-on-elbows": "forearm-plank",
  "plank-shoulder-taps": "forearm-plank",
  "shoulder-taps": "forearm-plank",
  "mountain-climber": "mountain-climbers",
  "slow-mountain-climbers": "mountain-climbers",
  "crunch": "crunches",
  "ab-crunch": "crunches",
  "ab-crunches": "crunches",
  "sit-up": "crunches",
  "sit-ups": "crunches",
  "reverse-crunch": "lying-knee-tucks",
  "reverse-crunches": "lying-knee-tucks",
  "knee-tucks": "lying-knee-tucks",
  "knee-to-chest": "lying-knee-tucks",
  "superman-hold": "superman",
  "supermans": "superman",
  "good-morning": "hip-hinge",
  "good-mornings": "hip-hinge",
  "bodyweight-good-morning": "hip-hinge",
  "bodyweight-deadlift": "hip-hinge",
  "romanian-deadlift": "hip-hinge",
  "deadlift": "hip-hinge",
  "hip-hinge-good-morning": "hip-hinge",
  "standing-knee-to-elbow": "standing-knee-taps",
  "knee-taps": "standing-knee-taps",
  "standing-marches": "march-in-place",
  "heel-tap": "heel-taps",
  "arm-circle": "arm-circles",
  "shoulder-roll": "shoulder-rolls",
  "shoulder-rolls-and-neck-stretch": "shoulder-rolls",
  "neck-shoulder-stretch": "shoulder-rolls",
  "torso-twists": "torso-twist",
  "standing-twist": "torso-twist",
  "standing-rotation": "torso-twist",
  "seated-twist": "russian-twist",
  "seated-torso-twist": "russian-twist",
  "standing-hamstring-stretch": "hamstring-stretch",
  "hamstring-stretch-standing": "hamstring-stretch",
  "quad-stretch-standing": "quad-stretch",
  "standing-quad-stretch": "quad-stretch",
  "hip-flexor-stretch": "hip-flexor-stretch",
  "low-lunge-stretch": "hip-flexor-stretch",
  "half-kneeling-hip-flexor-stretch": "hip-flexor-stretch",
  "cat-cow-stretch": "cat-cow",
  "cat-cow-flow": "cat-cow",
  "childs-pose": "child-pose",
  "child-pose-breathing": "child-pose",
  "cobra": "cobra-stretch",
  "cobra-pose": "cobra-stretch",
  "standing-cooldown-stretch": "standing-stretch",
  "cooldown-stretch": "standing-stretch",
  "overhead-reach-stretch": "standing-stretch",
  "standing-forward-fold": "standing-stretch",
  "forward-fold": "standing-stretch",
  "breathing-stretch": "standing-stretch",
  "boxing-guard": "boxing-stance-guard",
  "stance-and-guard": "boxing-stance-guard",
  "boxing-stance-and-guard": "boxing-stance-guard",
  "guard-stance": "boxing-stance-guard",
  "jab-cross": "jab-cross-shadow",
  "jab-cross-combo": "jab-cross-shadow",
  "jab-cross-combination": "jab-cross-shadow",
  "jab-and-cross": "jab-cross-shadow",
  "straight-punches-shadow": "jab-cross-shadow",
  "jab-shadow": "standing-punches",
  "jabs": "standing-punches",
  "hook-uppercut": "hook-uppercut-shadow",
  "hooks-and-uppercuts": "hook-uppercut-shadow",
  "hook-and-uppercut-shadow": "hook-uppercut-shadow",
  "hooks-and-uppercuts-shadow": "hook-uppercut-shadow",
  "hook-uppercut-combo": "hook-uppercut-shadow",
  "step-and-pivot-footwork": "boxing-footwork-step",
  "boxing-step-drag": "boxing-footwork-step",
  "boxing-footwork": "boxing-footwork-step",
  "footwork-step-drag": "boxing-footwork-step",
  "step-pivot": "boxing-footwork-step",
  "pivot-footwork": "boxing-footwork-step",
  "slip-and-roll": "slip-roll-shadow",
  "slip-roll": "slip-roll-shadow",
  "slip-and-roll-no-contact": "slip-roll-shadow",
  "slip-roll-defense": "slip-roll-shadow",
  "slips": "slip-roll-shadow",
  "slip-defense": "slip-roll-shadow",
  "shadow-boxing": "shadow-boxing-flow",
  "easy-shadow-boxing-flow": "shadow-boxing-flow",
  "shadow-boxing-combinations": "shadow-boxing-flow",
  "boxing-shadow-flow": "shadow-boxing-flow",
  "free-shadow-boxing": "shadow-boxing-flow",
  "muay-thai-stance-and-guard": "muay-thai-stance",
  "thai-stance": "muay-thai-stance",
  "muay-thai-guard": "muay-thai-stance",
  "jab-cross-elbow": "jab-cross-elbow-shadow",
  "jab-cross-elbow-combo": "jab-cross-elbow-shadow",
  "jab-cross-elbow-shadow-combo": "jab-cross-elbow-shadow",
  "elbow-strike-shadow": "jab-cross-elbow-shadow",
  "elbow-slice-shadow": "jab-cross-elbow-shadow",
  "teep-balance-drill": "teep-balance",
  "teep-kick-shadow": "teep-balance",
  "teep": "teep-balance",
  "push-kick-shadow": "teep-balance",
  "push-kick-balance": "teep-balance",
  "knee-and-guard-reset": "knee-guard-shadow",
  "knee-and-guard-reset-shadow": "knee-guard-shadow",
  "knee-shadow": "knee-guard-shadow",
  "knee-strike-shadow": "knee-guard-shadow",
  "knees-shadow": "knee-guard-shadow",
  "clinch-knee-shadow": "knee-guard-shadow",
  "forward-back-footwork": "muay-thai-footwork",
  "muay-thai-footwork-step": "muay-thai-footwork",
  "thai-footwork": "muay-thai-footwork",
  "rhythm-step-check": "muay-thai-footwork",
  "muay-thai-rhythm-step": "muay-thai-footwork",
  "easy-muay-thai-shadow-flow": "muay-thai-shadow-flow",
  "muay-thai-shadow": "muay-thai-shadow-flow",
  "thai-shadow-flow": "muay-thai-shadow-flow",
  "muay-thai-combinations-shadow": "muay-thai-shadow-flow",

  // Basketball (no-equipment home athletic development)
  "basketball-athletic-stance": "basketball-athletic-stance",
  "athletic-stance": "basketball-athletic-stance",
  "triple-threat-stance": "basketball-athletic-stance",
  "triple-threat": "basketball-athletic-stance",
  "basketball-stance": "basketball-athletic-stance",
  "basketball-ready-stance": "basketball-athletic-stance",
  "defensive-slide": "defensive-slide",
  "defensive-slides": "defensive-slide",
  "lateral-defensive-slide": "defensive-slide",
  "slide-step": "defensive-slide",
  "closeout-footwork": "closeout-footwork",
  "closeout": "closeout-footwork",
  "closeout-steps": "closeout-footwork",
  "close-out-footwork": "closeout-footwork",
  "pivot-jab-step": "pivot-jab-step",
  "pivot-and-jab-step": "pivot-jab-step",
  "jab-step": "pivot-jab-step",
  "jab-step-drive": "pivot-jab-step",
  "pivot-step": "pivot-jab-step",
  "single-leg-balance-reach": "single-leg-balance-reach",
  "single-leg-balance": "single-leg-balance-reach",
  "balance-reach": "single-leg-balance-reach",
  "drop-step-turn": "drop-step-turn",
  "drop-step": "drop-step-turn",
  "drop-step-and-hip-turn": "drop-step-turn",
  "basketball-squat-calf-raise": "basketball-squat-calf-raise",
  "basketball-squat": "basketball-squat-calf-raise",
  "squat-to-calf-raise": "basketball-squat-calf-raise",
  "split-squat-drive": "split-squat-drive",
  "basketball-split-squat": "split-squat-drive",
  "basketball-lateral-lunge": "basketball-lateral-lunge",
  "ankle-stiffness-bounce": "ankle-stiffness-bounce",
  "ankle-bounce": "ankle-stiffness-bounce",
  "first-step-drive": "first-step-drive",
  "first-step-acceleration": "first-step-drive",
  "acceleration-first-step": "first-step-drive",
  "staggered-start-steps": "staggered-start-steps",
  "staggered-start": "staggered-start-steps",
  "lateral-first-step-push": "lateral-first-step-push",
  "lateral-first-step": "lateral-first-step-push",
  "deceleration-stick": "deceleration-stick",
  "deceleration-and-stick": "deceleration-stick",
  "brake-and-stick": "deceleration-stick",
  "jump-stop-balance": "jump-stop-balance",
  "jump-stop": "jump-stop-balance",
  "brake-reaccelerate-cut": "brake-reaccelerate-cut",
  "brake-and-re-accelerate": "brake-reaccelerate-cut",
  "brake-and-reaccelerate": "brake-reaccelerate-cut",
  "re-acceleration-drill": "brake-reaccelerate-cut",
  "glute-bridge-hip-drive": "glute-bridge",
  "basketball-plank": "plank",
};

function normalizeSlug(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function lookupSlug(raw) {
  const s = normalizeSlug(raw);
  if (!s) return null;
  if (MOTION_BY_SLUG[s]) return s;
  if (ALIAS_TO_SLUG[s] && MOTION_BY_SLUG[ALIAS_TO_SLUG[s]]) return ALIAS_TO_SLUG[s];
  // strip common numeric suffixes like "-1", "-2", "-set-2"
  const stripped = s.replace(/-(\d+|set-\d+|variation-\d+|v\d+)$/, "");
  if (stripped !== s) {
    if (MOTION_BY_SLUG[stripped]) return stripped;
    if (ALIAS_TO_SLUG[stripped]) return ALIAS_TO_SLUG[stripped];
  }
  return null;
}

// Basketball-specific rules run before generic footwork/pivot/squat rules so
// basketball drills never resolve to boxing or generic martial art animations.
const BASKETBALL_PRIMARY_RULES = [
  [/deceleration.*stick|\bstick\b/, "deceleration-stick"],
  [/jump[\s-]?stop/, "jump-stop-balance"],
  [/brak(e|ing).*(re[\s-]?accelerat|cut)|re[\s-]?accelerat|decelerat/, "brake-reaccelerate-cut"],
  [/lateral.*first[\s-]?step/, "lateral-first-step-push"],
  [/staggered start/, "staggered-start-steps"],
  [/first[\s-]?step|accelerat/, "first-step-drive"],
  [/ankle.*(bounce|stiffness)/, "ankle-stiffness-bounce"],
  [/split[\s-]?squat/, "split-squat-drive"],
  [/squat.*calf|calf.*raise/, "basketball-squat-calf-raise"],
  [/lateral[\s-]?lunge|side[\s-]?lunge/, "basketball-lateral-lunge"],
  [/drop[\s-]?step/, "drop-step-turn"],
  [/single[\s-]?leg.*(balance|reach)|balance reach/, "single-leg-balance-reach"],
  [/jab[\s-]?step|pivot/, "pivot-jab-step"],
  [/close[\s-]?out/, "closeout-footwork"],
  [/defensive slide|lateral slide|slide step/, "defensive-slide"],
  [/athletic stance|triple[\s-]?threat/, "basketball-athletic-stance"],
  [/glute bridge|hip bridge/, "glute-bridge"],
  [/\bplank\b/, "plank"],
  [/squat/, "basketball-squat-calf-raise"],
  [/lunge/, "basketball-lateral-lunge"],
];

// Ordered [slug, [regex patterns]] — first matching pattern wins on primary text (name + id).
const PRIMARY_RULES = [
  ["teep-balance", [/\bteep\b/, /push[\s-]?kick/]],
  ["knee-guard-shadow", [/knee.*guard/, /guard.*knee/, /clinch.*knee/, /knee (strike|drive|shadow)/, /muay thai knee/]],
  ["jab-cross-elbow-shadow", [/elbow (slice|strike|slash|shadow)/, /jab.*cross.*elbow/, /cross.*elbow/, /muay thai.*elbow/]],
  ["jab-cross-shadow", [/jab.*cross/, /cross.*jab/, /1[\s–-]?2 (combo|combination|shadow|drill|punch)/, /straight punch.*shadow/]],
  ["hook-uppercut-shadow", [/hook/, /uppercut/]],
  ["slip-roll-shadow", [/\bslip/, /\broll under/, /slip.*roll/, /duck.*weave/]],
  ["boxing-footwork-step", [/boxing.*footwork/, /footwork/, /step and pivot/, /step.*drag/, /pivot/]],
  ["muay-thai-footwork", [/thai.*footwork/, /rhythm step/, /step.*check/, /check.*step/]],
  ["boxing-stance-guard", [/boxing.*(stance|guard)/, /stance and guard/, /stance.*guard/, /\bguard stance/, /orthodox stance/]],
  ["muay-thai-stance", [/thai.*(stance|guard)/, /high guard/]],
  ["shadow-boxing-flow", [/shadow box/, /shadow boxing flow/, /boxing combination/, /freestyle shadow/]],
  ["muay-thai-shadow-flow", [/muay thai shadow/, /thai.*shadow.*flow/, /shadow flow/]],
  ["shadow-boxing-flow", [/\bshadow practice/, /shadow drill/]],

  ["sit-to-stand", [/sit[\s-]?to[\s-]?stand/, /stand up.*(sit|chair)/, /chair stand/, /stand to sit/]],
  ["chair-squat", [/chair squat/, /box squat/, /squat to chair/, /chair.*squat/, /squat.*chair/]],
  ["sumo-squat", [/sumo/, /wide (stance )?squat/]],
  ["bodyweight-squat", [/squat/]],
  ["wall-sit", [/wall sit/, /wall squat/]],
  ["wall-pushup", [/wall push/, /incline push/, /counter push/, /push.*against wall/, /wall press/]],
  ["knee-pushup", [/knee push/, /push.*from knees/, /modified push/]],
  ["push-up", [/push[\s-]?up/, /\bpress up\b/]],
  ["glute-bridge", [/glute bridge/, /hip bridge/, /bridge pose/, /hip thrust/, /\bbridge\b/]],
  ["hip-flexor-stretch", [/hip flexor/, /kneeling lunge stretch/, /low lunge stretch/]],
  ["reverse-lunge", [/reverse lunge/, /backward lunge/, /back lunge/, /reverse step lunge/]],
  ["lateral-lunge", [/lateral lunge/, /side lunge/, /side-to-side lunge/]],
  ["forward-lunge", [/lunge/]],
  ["standing-calf-raise", [/calf raise/, /heel raise/, /calf press/, /toe raise/, /calf/]],
  ["hip-hinge", [/hip hinge/, /good morning/, /deadlift/, /hinge forward/]],
  ["standing-calf-raise", [/ankle/]],

  ["dead-bug", [/dead bug/]],
  ["bird-dog", [/bird dog/, /bird-dog/, /quadruped/, /opposite arm and leg/, /all fours reach/]],
  ["superman", [/superman/, /back extension.*prone/, /prone back/]],
  ["cat-cow", [/cat[\s-]cow/, /cat stretch/, /cow stretch/]],
  ["child-pose", [/child.*pose/, /rest pose/, /kneeling stretch/]],
  ["cobra-stretch", [/cobra/, /prone press/, /upward.*stretch/]],
  ["mountain-climbers", [/mountain climber/]],
  ["forearm-plank", [/forearm plank/, /elbow plank/, /low plank/, /plank on elbows/]],
  ["plank", [/\bplank\b/, /plank hold/, /plank shoulder/]],
  ["lying-knee-tucks", [/reverse crunch/, /knee tuck/, /knees to chest/, /knee-to-chest/, /supine knee/]],
  ["crunches", [/crunch/, /sit[\s-]?up/, /ab curl/, /curl[\s-]?up/, /abdominal crunch/]],
  ["russian-twist", [/russian twist/, /seated twist/, /seated.*rotation/, /seated rotation/]],

  ["hamstring-stretch", [/hamstring/]],
  ["quad-stretch", [/quad stretch/, /quadriceps stretch/, /standing stretch.*quad/, /heel to glute/]],
  ["standing-stretch", [/stretch/, /cool[\s-]?down stretch/, /forward fold/, /toe touch/, /reach.*breath/, /breathing exercise/, /breathwork/]],

  ["standing-side-bends", [/side bend/, /lateral bend/, /side reach/, /standing side/]],
  ["arm-circles", [/arm circle/, /arm swing.*circle/, /shoulder circle/]],
  ["shoulder-rolls", [/shoulder roll/, /neck stretch/, /neck roll/, /shoulder shrug/, /shrug/]],
  ["torso-twist", [/torso twist/, /standing twist/, /waist twist/, /trunk rotation/, /standing rotation/]],
  ["step-jacks", [/step jack/, /jumping jack/, /low impact jack/, /star jack/, /jack step/, /no[\s-]?jump jack/]],
  ["step-touches", [/step touch/, /side step/, /lateral step/, /grapevine/, /side-to-side step/]],
  ["standing-knee-taps", [/knee tap/, /opposite knee/, /knee to elbow/, /cross body knee/, /standing crunch/, /knee touch/]],
  ["heel-taps", [/heel tap/, /heel dig/, /front tap/]],
  ["high-knees-march", [/high knee/, /knee drive/]],
  ["standing-punches", [/standing punch/, /punch/, /boxing.*cardio/, /shadow punch/]],
  ["march-in-place", [/march/, /walking in place/, /walk in place/, /step in place/, /marching/]],
];

const BODY_AREA_FALLBACKS = [
  [/calf|ankle|lower leg/, "standing-calf-raise"],
  [/glute|hip|hamstring/, "glute-bridge"],
  [/quad|leg|lower body/, "bodyweight-squat"],
  [/chest|push|tricep|arm/, "wall-pushup"],
  [/shoulder/, "standing-punches"],
  [/back|posture/, "bird-dog"],
  [/core|ab|oblique|waist/, "dead-bug"],
  [/mobility|flexib|stretch/, "standing-stretch"],
  [/warm[\s-]?up/, "march-in-place"],
  [/cardio|stamina|endurance|full body|conditioning/, "step-touches"],
];

export function resolveMotionSlug(exercise = {}) {
  const byId = lookupSlug(exercise.exerciseId);
  if (byId) return byId;
  const byName = lookupSlug(exercise.name);
  if (byName) return byName;

  const primary = `${exercise.name || ""} ${exercise.exerciseId || ""}`.toLowerCase();
  const isBasketball =
    exercise.goal === "basketball_workout" ||
    /basketball|defensive slide|close[\s-]?out|first[\s-]?step|re[\s-]?accelerat|decelerat|athletic stance|triple[\s-]?threat|drop[\s-]?step/.test(
      primary,
    );
  if (isBasketball) {
    for (const [pattern, slug] of BASKETBALL_PRIMARY_RULES) {
      if (pattern.test(primary)) return slug;
    }
  }
  for (const [slug, patterns] of PRIMARY_RULES) {
    if (patterns.some((re) => re.test(primary))) return slug;
  }

  // Secondary search in cues only for strong disambiguating phrases (e.g. "on the wall", "on forearms").
  const cueText = Array.isArray(exercise.cues) ? exercise.cues.join(" ").toLowerCase() : "";
  if (/wall/.test(cueText) && /push|press/.test(primary)) return "wall-pushup";
  if (/forearm|elbow/.test(cueText) && /plank/.test(primary)) return "forearm-plank";
  if (/chair|seat/.test(cueText) && /squat|stand/.test(primary)) return "chair-squat";

  const area = String(exercise.bodyArea || "").toLowerCase();
  for (const [re, slug] of BODY_AREA_FALLBACKS) {
    if (re.test(area)) return slug;
  }

  if (exercise.goal === "martial_arts_basics") {
    return exercise.martialArtsStyle === "muay_thai" ? "muay-thai-shadow-flow" : "shadow-boxing-flow";
  }
  if (exercise.goal === "basketball_workout") {
    return "basketball-athletic-stance";
  }
  return "march-in-place";
}

export function getMotionBySlug(slug) {
  return MOTION_BY_SLUG[slug] || MOTION_BY_SLUG["march-in-place"];
}
