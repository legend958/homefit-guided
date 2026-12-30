import { describe, expect, it } from "vitest";
import { validateWorkoutPlan } from "@/domain/validation";

const validPlan = {
  id: "p1",
  goal: "stamina",
  durationMinutes: 15,
  title: "Test Plan",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 15,
  rounds: 1,
  restBetweenExercisesSec: 15,
  schemaVersion: "v1",
  exercises: [
    {
      exerciseId: "march",
      order: 1,
      workType: "timed",
      workSeconds: 30,
      restSeconds: 15,
      name: "March in Place",
      bodyArea: "Full body",
      visual: { type: "illustration", src: "/m.svg", alt: "march" },
      cues: ["Stand tall", "Move arms"],
      commonMistake: "Slouching",
      modifications: ["Slow down"],
    },
    {
      exerciseId: "squat",
      order: 2,
      workType: "reps",
      reps: 10,
      restSeconds: 15,
      name: "Squat",
      bodyArea: "Legs",
      visual: { type: "illustration", src: "/s.svg", alt: "squat" },
      cues: ["Sit back", "Heels down"],
      commonMistake: "Knees cave in",
      modifications: ["Use chair"],
    },
    {
      exerciseId: "bridge",
      order: 3,
      workType: "reps",
      reps: 10,
      restSeconds: 15,
      name: "Bridge",
      bodyArea: "Glutes",
      visual: { type: "illustration", src: "/b.svg", alt: "bridge" },
      cues: ["Press heels", "Lift hips"],
      commonMistake: "Arch back",
      modifications: ["Smaller lift"],
    },
  ],
};

describe("validateWorkoutPlan", () => {
  it("accepts a valid plan", () => {
    expect(validateWorkoutPlan(validPlan)).toEqual({ ok: true, issues: [] });
  });

  it("rejects missing required fields and constraint violations", () => {
    const bad = {
      ...validPlan,
      equipment: "dumbbells",
      environment: "outdoor",
      exercises: [{ ...validPlan.exercises[0], cues: ["only one"], commonMistake: "", modifications: [] }],
    };
    const result = validateWorkoutPlan(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.path === "$.equipment")).toBe(true);
      expect(result.issues.some((i) => i.path.includes("cues"))).toBe(true);
      expect(result.issues.some((i) => i.path.includes("modifications"))).toBe(true);
    }
  });
});
