import { describe, expect, it } from "vitest";
import { validateWorkoutPlan } from "@/domain/validation";
import { fallbackPlans } from "@/content/index";

describe("fallback plans", () => {
  it("all fallback plans pass validation", () => {
    for (const plan of fallbackPlans) {
      const result = validateWorkoutPlan(plan);
      expect(result.ok, JSON.stringify(result.issues, null, 2)).toBe(true);
    }
  });

  it("every exercise includes cues, common mistake, and modification", () => {
    for (const plan of fallbackPlans) {
      for (const ex of plan.exercises) {
        expect(ex.cues.length).toBeGreaterThanOrEqual(2);
        expect(ex.commonMistake.trim().length).toBeGreaterThan(0);
        expect(ex.modifications.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
