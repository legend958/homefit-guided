import { createId } from "@/utils/id";
import {
  PLAN_SCHEMA_VERSION,
  type BasketballStyle,
  type DurationMinutes,
  type Goal,
  type MartialArtsStyle,
  type WorkoutPlan,
} from "@/domain/types";
import { WORKOUT_GENERATION_CONTRACT } from "@/domain/workoutSchema";
import { validateWorkoutPlan } from "@/domain/validation";
import { martialArtsStyleLabel } from "@/utils/labels";
import { enrichPlanVisuals } from "@/content/exerciseMedia";

export interface WorkoutGenerationInput {
  goal: Goal;
  durationMinutes: DurationMinutes;
  noEquipment: true;
  smallSpace: true;
  martialArtsStyle?: MartialArtsStyle;
  basketballStyle?: BasketballStyle;
}

type GroqChatResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

function goalLabel(goal: Goal, style?: MartialArtsStyle): string {
  switch (goal) {
    case "fat_loss":
      return "Fat loss (habit-focused, no weight-loss guarantees)";
    case "strength":
      return "Strength";
    case "stamina":
      return "Stamina";
    case "endurance":
      return "Endurance";
    case "martial_arts_basics":
      return `Martial arts basics (shadow practice) - ${martialArtsStyleLabel(style ?? "boxing")}`;
    case "basketball_workout":
      return "Basketball workout";
  }
}

const SAFE_TEXT_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\brun\s+in\s+place\b/gi, "march in place"],
  [/\brunning\b/gi, "quick-footwork"],
  [/\bruns?\b/gi, "drive"],
  [/\bjogging\b/gi, "marching"],
  [/\bjogs?\b/gi, "march"],
  [/\bjump\s*rope\b/gi, "low-impact step"],
  [/\bpull[\s-]?up\s+bar\b/gi, "bodyweight"],
  [/\b(?:punching|heavy|speed)\s+bag\b/gi, "shadow drill"],
  [/\bsparring\b/gi, "shadow practice"],
  [/\bpartners?\b/gi, "solo"],
  [/\btreadmill\b/gi, "in-place step"],
  [/\bbikes?\b/gi, "step"],
  [/\b\w*band\w*/gi, "bodyweight"],
  [/\bdumbbells?\b/gi, "bodyweight"],
  [/\bbarbells?\b/gi, "bodyweight"],
  [/\bkettlebells?\b/gi, "bodyweight"],
];

function sanitizePlanText(value: unknown, fallback = ""): string {
  let text = typeof value === "string" ? value : fallback;
  for (const [pattern, replacement] of SAFE_TEXT_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.trim() || fallback;
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function buildWorkoutPrompt(input: WorkoutGenerationInput): string {
  const isBasketball = input.goal === "basketball_workout";
  const styleLine = isBasketball
    ? `Style focus: Basketball workout — ${
        input.basketballStyle === "basketball_speed"
          ? "emphasize Acceleration (first step) and Deceleration (braking & re-acceleration), while still including footwork & balance and bodyweight strength."
          : "emphasize footwork & balance and bodyweight strength, while still including Acceleration (first step) and Deceleration (braking & re-acceleration)."
      } Every Basketball workout MUST include all four categories: (1) footwork and balance, (2) strength training, (3) Acceleration (first step), (4) Deceleration (braking & re-acceleration).`
    : input.goal === "martial_arts_basics"
      ? `Style focus: ${martialArtsStyleLabel(input.martialArtsStyle ?? "boxing")}. Teach fundamentals only (stance, guard, footwork, basic strikes/defenses) as no-contact shadow practice.`
      : "Focus on general beginner fitness fundamentals.";

  return [
    "You are a certified beginner fitness coach creating safe home workout plans.",
    `Create a ${input.durationMinutes}-minute beginner workout for goal: ${goalLabel(input.goal, input.martialArtsStyle)}.`,
    isBasketball
      ? "Constraints: no equipment (bodyweight only — no ball, no hoop, no weights, no bands, no cones, no furniture), indoor small space only, beginner-friendly, quiet low-impact options; stay in place or within arm's length. No outdoor running."
      : "Constraints: no equipment, indoor small space only, low-impact friendly options, no running, no jumping required.",
    styleLine,
    isBasketball
      ? "For basketball_workout: teach athletic home basketball movement mechanics — defensive stance and slides, closeouts, pivots, single-leg balance, squat/lunge/calf/bridge strength, crisp first-step drives, and controlled braking plus re-acceleration. No ball, no hoop, no contact, no partner drills."
      : "For martial arts basics: no sparring, no partner drills, no bag work, no contact. Prioritize balance, control, and clear technique cues.",
    "Focus on clear form cues, pacing/rest, and confidence-building. Use habit-focused language and do not promise weight-loss results.",
    "WORDING RULE (automated safety validation): never write the words 'run', 'running', 'jog', 'dumbbell', 'barbell', 'kettlebell', 'band', 'treadmill', 'bike', 'jump rope', 'sparring', 'partner', 'punching bag', 'heavy bag', or 'speed bag' in any exercise name, bodyArea, cues, commonMistake, or modifications. Use 'first-step drive', 'quick feet in place', 'short controlled steps', 'march in place', or 'bodyweight' instead.",
    "Output requirements:",
    WORKOUT_GENERATION_CONTRACT,
    "Also include a short motivating title and use realistic durations so total estimatedDurationMinutes is close to the requested duration.",
    isBasketball
      ? "Use specific basketball exercise names that map to the animated demos (e.g. 'Basketball Athletic Stance', 'Defensive Slide', 'Closeout Footwork', 'Pivot Jab Step', 'Single-Leg Balance Reach', 'Drop Step Turn', 'Basketball Squat to Calf Raise', 'Split Squat Drive', 'Basketball Lateral Lunge', 'Ankle Stiffness Bounce', 'Glute Bridge Hip Drive', 'First Step Drive', 'Staggered Start Steps', 'Lateral First Step Push', 'Deceleration Stick', 'Jump Stop Balance', 'Brake and Re-Accelerate'). The app assigns animated visual art automatically; still include visual {type: 'animation', src: '/media/exercises/<descriptive-move-name>.gif', alt: '<exercise name> animated demonstration'} and never use placeholder.svg."
      : "Use clear, specific exercise names (e.g. 'Wall Push-Up', 'Glute Bridge', 'Jab Cross Shadow') so each move maps to the right demonstration. The app assigns animated visual art automatically; still include visual {type: 'animation', src: '/media/exercises/<descriptive-move-name>.gif', alt: '<exercise name> animated demonstration'} and never use placeholder.svg.",
  ].join("\n");
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model response was not valid JSON.");
  }
}

function normalizePlan(raw: unknown, input: WorkoutGenerationInput): WorkoutPlan {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const style = input.goal === "martial_arts_basics" ? (input.martialArtsStyle ?? "boxing") : undefined;
  const bStyle = input.goal === "basketball_workout" ? (input.basketballStyle ?? "basketball_fundamentals") : undefined;
  const minEstimate = Math.max(5, input.durationMinutes - 5);
  const maxEstimate = Math.min(45, input.durationMinutes + 5);
  const plan: WorkoutPlan = {
    id: typeof obj.id === "string" && obj.id.trim() ? obj.id : createId("plan"),
    goal: input.goal,
    durationMinutes: input.durationMinutes,
    title: sanitizePlanText(obj.title, "Today's Home Workout"),
    level: "beginner",
    equipment: "none",
    environment: "indoor_small_space",
    estimatedDurationMinutes: clamp(obj.estimatedDurationMinutes, minEstimate, maxEstimate, input.durationMinutes),
    rounds: clamp(obj.rounds, 1, 6, 1),
    restBetweenExercisesSec: clamp(obj.restBetweenExercisesSec, 0, 120, 20),
    schemaVersion: PLAN_SCHEMA_VERSION,
    source: "generated",
    createdAt: new Date().toISOString(),
    martialArtsStyle: style,
    basketballStyle: bStyle,
    focus:
      input.goal === "martial_arts_basics"
        ? `${style}_shadow_basics`
        : input.goal === "basketball_workout"
          ? `${bStyle}_home`
          : undefined,
    exercises: Array.isArray(obj.exercises)
      ? obj.exercises.map((ex, index) => {
          const e = (ex && typeof ex === "object" ? ex : {}) as Record<string, unknown>;
          const visual = (e.visual && typeof e.visual === "object" ? e.visual : {}) as Record<string, unknown>;
          const workType = e.workType === "reps" ? "reps" : "timed";
          const name = sanitizePlanText(e.name, `Exercise ${index + 1}`);
          return {
            exerciseId: typeof e.exerciseId === "string" && e.exerciseId.trim() ? e.exerciseId : `ex-${index + 1}`,
            order: index + 1,
            workType,
            workSeconds: workType === "timed" ? clamp(e.workSeconds, 10, 120, 30) : undefined,
            reps: workType === "reps" ? clamp(e.reps, 4, 60, 10) : undefined,
            restSeconds: clamp(e.restSeconds, 0, 90, 20),
            name,
            bodyArea: sanitizePlanText(e.bodyArea, "Full body"),
            visual: {
              type:
                visual.type === "animation" || visual.type === "image" || visual.type === "illustration"
                  ? visual.type
                  : "illustration",
              src:
                typeof visual.src === "string" && visual.src.trim()
                  ? visual.src
                  : "/media/exercises/placeholder.svg",
              alt: sanitizePlanText(visual.alt, `${name} illustration`),
            },
            cues: Array.isArray(e.cues) ? e.cues.map((c) => sanitizePlanText(c)).filter(Boolean) : [],
            commonMistake: sanitizePlanText(e.commonMistake),
            modifications: Array.isArray(e.modifications)
              ? e.modifications.map((m) => sanitizePlanText(m)).filter(Boolean)
              : [],
            safetyNotes: Array.isArray(e.safetyNotes)
              ? e.safetyNotes.map((n) => sanitizePlanText(n)).filter(Boolean)
              : undefined,
          };
        })
      : [],
  };
  return enrichPlanVisuals(plan);
}

export async function generateWorkoutPlanWithGroq(
  input: WorkoutGenerationInput,
  options?: { signal?: AbortSignal; model?: string },
): Promise<WorkoutPlan> {
  const model = options?.model || import.meta.env.VITE_GROQ_MODEL || "llama-3.1-8b-instant";
  const response = await fetch("/api/groq/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You generate safe beginner home workout plans. Return JSON only." },
        { role: "user", content: buildWorkoutPrompt(input) },
      ],
    }),
    signal: options?.signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Groq request failed (${response.status}). ${text.slice(0, 160)}`.trim());
  }

  const data = (await response.json()) as GroqChatResponse;
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Groq returned an empty response.");

  const parsed = extractJsonObject(content);
  const normalized = normalizePlan(parsed, input);
  const validation = validateWorkoutPlan(normalized);
  if (!validation.ok) {
    throw new Error(`Generated plan failed validation: ${validation.issues[0]?.path} ${validation.issues[0]?.message}`);
  }
  return normalized;
}
