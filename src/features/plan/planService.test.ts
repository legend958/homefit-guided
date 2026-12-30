import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMemoryStorage } from "@/services/storage/storageAdapter";
import { getOrCreateTodayPlan } from "@/features/plan/planService";
import { saveCachedPlan, buildPlanCacheKey } from "@/services/storage/planCacheStorage";
import { PLAN_SCHEMA_VERSION, type WorkoutPlan } from "@/domain/types";

const samplePlan: WorkoutPlan = {
  id: "plan-cached-1",
  goal: "strength",
  durationMinutes: 20,
  title: "Cached Strength",
  level: "beginner",
  equipment: "none",
  environment: "indoor_small_space",
  estimatedDurationMinutes: 20,
  rounds: 1,
  restBetweenExercisesSec: 20,
  schemaVersion: "v1",
  source: "generated",
  exercises: [
    { exerciseId: "a", order: 1, workType: "timed", workSeconds: 30, restSeconds: 15, name: "A", bodyArea: "Full body", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "a" }, cues: ["c1", "c2"], commonMistake: "m", modifications: ["mod"] },
    { exerciseId: "b", order: 2, workType: "reps", reps: 10, restSeconds: 15, name: "B", bodyArea: "Legs", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "b" }, cues: ["c1", "c2"], commonMistake: "m", modifications: ["mod"] },
    { exerciseId: "c", order: 3, workType: "reps", reps: 10, restSeconds: 15, name: "C", bodyArea: "Core", visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "c" }, cues: ["c1", "c2"], commonMistake: "m", modifications: ["mod"] },
  ],
};

describe("planService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("reuses cached plan for same inputs/date (no LLM call)", async () => {
    const storage = createMemoryStorage();
    const cacheKey = buildPlanCacheKey({ goal: "strength", durationMinutes: 20, noEquipment: true, smallSpace: true, schemaVersion: PLAN_SCHEMA_VERSION });
    await saveCachedPlan(cacheKey, samplePlan, storage);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("should not be called"));

    const result = await getOrCreateTodayPlan({ goal: "strength", durationMinutes: 20, dateKey: "2026-12-29" }, storage);

    expect(result.reused).toBe(true);
    expect(result.source).toBe("cache");
    expect(result.plan.id).toBe("plan-cached-1");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("falls back when generation fails and no cache exists", async () => {
    const storage = createMemoryStorage();
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    const result = await getOrCreateTodayPlan({ goal: "stamina", durationMinutes: 15, dateKey: "2026-12-29" }, storage);

    expect(result.source).toBe("fallback");
    expect(result.plan.goal).toBe("stamina");
    expect(result.plan.durationMinutes).toBe(15);
    expect(result.notice).toMatch(/offline plan/i);
  });

  it("uses a different cache key for martial arts styles (boxing vs muay thai)", async () => {
    const boxingKey = buildPlanCacheKey({ goal: "martial_arts_basics", durationMinutes: 20, noEquipment: true, smallSpace: true, schemaVersion: PLAN_SCHEMA_VERSION, martialArtsStyle: "boxing" });
    const muayThaiKey = buildPlanCacheKey({ goal: "martial_arts_basics", durationMinutes: 20, noEquipment: true, smallSpace: true, schemaVersion: PLAN_SCHEMA_VERSION, martialArtsStyle: "muay_thai" });
    expect(boxingKey).not.toBe(muayThaiKey);
  });
});
