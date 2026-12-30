import { PLAN_SCHEMA_VERSION } from "./types";

export { PLAN_SCHEMA_VERSION };

export const WORKOUT_PLAN_JSON_SCHEMA = {
  type: "object",
  required: [
    "id",
    "goal",
    "durationMinutes",
    "title",
    "level",
    "equipment",
    "environment",
    "estimatedDurationMinutes",
    "rounds",
    "restBetweenExercisesSec",
    "exercises",
    "schemaVersion",
  ],
  properties: {
    id: { type: "string" },
    goal: { enum: ["fat_loss", "strength", "stamina", "endurance", "martial_arts_basics", "basketball_workout"] },
    durationMinutes: { enum: [15, 20, 30] },
    title: { type: "string" },
    level: { const: "beginner" },
    equipment: { const: "none" },
    environment: { const: "indoor_small_space" },
    estimatedDurationMinutes: { type: "number", minimum: 5, maximum: 45 },
    rounds: { type: "number", minimum: 1, maximum: 6 },
    restBetweenExercisesSec: { type: "number", minimum: 0, maximum: 120 },
    schemaVersion: { const: PLAN_SCHEMA_VERSION },
    martialArtsStyle: { enum: ["boxing", "muay_thai"] },
    basketballStyle: { enum: ["basketball_fundamentals", "basketball_speed"] },
    focus: { type: "string" },
    exercises: {
      type: "array",
      minItems: 3,
      items: {
        type: "object",
        required: [
          "exerciseId",
          "order",
          "workType",
          "restSeconds",
          "name",
          "bodyArea",
          "visual",
          "cues",
          "commonMistake",
          "modifications",
        ],
        properties: {
          exerciseId: { type: "string" },
          order: { type: "number" },
          workType: { enum: ["timed", "reps"] },
          workSeconds: { type: "number", minimum: 10, maximum: 120 },
          reps: { type: "number", minimum: 4, maximum: 60 },
          restSeconds: { type: "number", minimum: 0, maximum: 90 },
          name: { type: "string" },
          bodyArea: { type: "string" },
          visual: {
            type: "object",
            required: ["type", "src", "alt"],
            properties: {
              type: { enum: ["illustration", "animation", "image"] },
              src: { type: "string" },
              alt: { type: "string" },
            },
          },
          cues: { type: "array", minItems: 2, items: { type: "string" } },
          commonMistake: { type: "string" },
          modifications: { type: "array", minItems: 1, items: { type: "string" } },
          safetyNotes: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
} as const;

export const WORKOUT_GENERATION_CONTRACT = `
Return JSON only (no markdown). The JSON must match this contract:
- goal: one of "fat_loss", "strength", "stamina", "endurance", "martial_arts_basics", "basketball_workout"
- durationMinutes: 15, 20, or 30
- level: "beginner"
- equipment: "none"
- environment: "indoor_small_space"
- martialArtsStyle: required when goal is "martial_arts_basics" ("boxing" or "muay_thai"); omit otherwise
- basketballStyle: required when goal is "basketball_workout" ("basketball_fundamentals" or "basketball_speed"); omit otherwise
- exercises: 3+ items, ordered, each with workType ("timed" or "reps"), restSeconds, cues (>=2), commonMistake, modifications (>=1), visual {type,src,alt}
- no equipment, no running/outdoor-only drills, small-space safe
- for martial_arts_basics: no-contact shadow practice only (no sparring, no partner, no bag), beginner-safe, clear guard/stance/balance cues
- for basketball_workout: bodyweight-only home basketball athletic development (no ball, no hoop, no cones, no weights) covering footwork & balance, strength training, acceleration (first step), and deceleration (braking & re-acceleration); quiet and small-space safe
- never use the words "run", "running", "jog", or equipment terms (dumbbell, barbell, kettlebell, band, treadmill, bike, jump rope) in exercise text fields; use "first-step drive", "quick steps", "march in place" instead
- habit-focused language, no weight-loss guarantees
- schemaVersion: "${PLAN_SCHEMA_VERSION}"
`.trim();
