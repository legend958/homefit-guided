import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { WorkoutPlan } from "@/domain/types";
import { validateWorkoutPlan } from "@/domain/validation";
import { createMemoryStorage } from "@/services/storage/storageAdapter";
import {
  buildPlanCacheKey,
  getCachedPlan,
  getCachedPlanById,
  getTodayPlan,
  saveCachedPlan,
  saveTodayPlanRef,
} from "@/services/storage/planCacheStorage";
import { PLAN_SCHEMA_VERSION } from "@/domain/types";
import { ALL_MOTIONS } from "./catalog.mjs";
import {
  enrichPlanVisuals,
  getWorkoutMontageItems,
  resolveExerciseMedia,
} from "./index";
import { getFallbackPlans } from "@/content/index";

function makePlan(): WorkoutPlan {
  return {
    id: "plan-art-1",
    goal: "martial_arts_basics",
    martialArtsStyle: "boxing",
    durationMinutes: 20,
    title: "Shadow Basics",
    level: "beginner",
    equipment: "none",
    environment: "indoor_small_space",
    estimatedDurationMinutes: 20,
    rounds: 2,
    restBetweenExercisesSec: 20,
    schemaVersion: PLAN_SCHEMA_VERSION,
    exercises: [
      {
        exerciseId: "boxing-stance-guard",
        order: 1,
        workType: "timed",
        workSeconds: 40,
        restSeconds: 20,
        name: "Stance and Guard",
        bodyArea: "Full body",
        visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "placeholder" },
        cues: ["Feet shoulder width", "Hands up"],
        commonMistake: "Locked knees",
        modifications: ["Higher stance"],
      },
      {
        exerciseId: "custom-999",
        order: 2,
        workType: "reps",
        reps: 12,
        restSeconds: 20,
        name: "Wall Push-Up",
        bodyArea: "Chest",
        visual: { type: "image", src: "/media/exercises/missing-model-file.svg", alt: "push" },
        cues: ["Hands on wall", "Straight body"],
        commonMistake: "Hips sag",
        modifications: ["Step closer"],
      },
      {
        exerciseId: "march-in-place",
        order: 3,
        workType: "timed",
        workSeconds: 30,
        restSeconds: 20,
        name: "March in Place",
        bodyArea: "Full body",
        visual: { type: "illustration", src: "/media/exercises/placeholder.svg", alt: "march" },
        cues: ["Tall posture", "Steady rhythm"],
        commonMistake: "Leaning back",
        modifications: ["Slower march"],
      },
    ],
  };
}

describe("exerciseMedia resolution", () => {
  it("maps well-known exercises to specific movement art, never placeholder", () => {
    const cases: Array<[string, string]> = [
      ["Wall Push-Up", "wall-pushup"],
      ["Glute Bridge", "glute-bridge"],
      ["Bird Dog", "bird-dog"],
      ["Dead Bug", "dead-bug"],
      ["Teep Balance Drill", "teep-balance"],
      ["Jab-Cross Combination", "jab-cross-shadow"],
      ["Standing Hamstring Stretch", "hamstring-stretch"],
    ];
    for (const [name, expectedSlug] of cases) {
      const media = resolveExerciseMedia({ name, exerciseId: `gen-${name}` });
      expect(media.slug).toBe(expectedSlug);
      expect(media.gifSrc).toBe(`/media/exercises/${expectedSlug}.gif`);
      expect(media.svgSrc).toBe(`/media/exercises/${expectedSlug}.svg`);
      expect(media.alt).toContain(name);
      expect(media.focusCue.length).toBeGreaterThan(10);
    }
  });

  it("never returns placeholder art even for unknown names", () => {
    const media = resolveExerciseMedia({ name: "Zorblat Flow 3000", bodyArea: "Core" });
    expect(media.gifSrc).toMatch(/^\/media\/exercises\/[a-z0-9-]+\.gif$/);
    expect(media.svgSrc).toMatch(/^\/media\/exercises\/[a-z0-9-]+\.svg$/);
    expect(media.gifSrc).not.toContain("placeholder");
  });

  it("enriches every exercise in a plan without mutating the input and passes validation", () => {
    const original = makePlan();
    const enriched = enrichPlanVisuals(original);

    expect(original.exercises[0].visual.src).toBe("/media/exercises/placeholder.svg");
    for (const ex of enriched.exercises) {
      expect(ex.visual.type).toBe("animation");
      expect(ex.visual.src).toMatch(/^\/media\/exercises\/[a-z0-9-]+\.gif$/);
      expect(ex.visual.src).not.toContain("placeholder");
      expect(ex.visual.alt.length).toBeGreaterThan(5);
    }
    expect(validateWorkoutPlan(enriched).ok).toBe(true);
  });

  it("enriches already-cached plans on read so IndexedDB plans render art immediately", async () => {
    const storage = createMemoryStorage();
    const cacheKey = buildPlanCacheKey({
      goal: "martial_arts_basics",
      durationMinutes: 20,
      noEquipment: true,
      smallSpace: true,
      schemaVersion: PLAN_SCHEMA_VERSION,
      martialArtsStyle: "boxing",
    });
    // Simulate a legacy cached entry saved before art existed by writing raw state directly.
    await storage.set("hfg:generatedPlanCache", {
      entries: { [cacheKey]: { cacheKey, plan: makePlan(), createdAt: new Date().toISOString() } },
      byId: { "plan-art-1": cacheKey },
    });
    await saveTodayPlanRef(
      "2026-12-29",
      { cacheKey, planId: "plan-art-1", goal: "martial_arts_basics", durationMinutes: 20, martialArtsStyle: "boxing" },
      storage,
    );

    const byKey = await getCachedPlan(cacheKey, storage);
    const byId = await getCachedPlanById("plan-art-1", storage);
    const today = await getTodayPlan("2026-12-29", storage);
    for (const p of [byKey?.plan, byId, today]) {
      expect(p).not.toBeNull();
      for (const ex of p!.exercises) {
        expect(ex.visual.src).toMatch(/^\/media\/exercises\/[a-z0-9-]+\.gif$/);
        expect(ex.visual.src).not.toContain("placeholder");
      }
    }

    // saveCachedPlan also stores enriched visuals.
    await saveCachedPlan(cacheKey, makePlan(), storage);
    const saved = await storage.get<{ entries: Record<string, { plan: WorkoutPlan }> }>("hfg:generatedPlanCache");
    expect(saved?.entries[cacheKey].plan.exercises[0].visual.src).not.toContain("placeholder");
  });

  it("enriches all bundled fallback plans and builds workout montage items", () => {
    for (const p of getFallbackPlans()) {
      for (const ex of p.exercises) {
        expect(ex.visual.src).not.toContain("placeholder");
        expect(ex.visual.src.endsWith(".gif")).toBe(true);
      }
      expect(getWorkoutMontageItems(p).length).toBeGreaterThan(0);
    }
  });

  it("has real generated animated SVG and looping GIF assets on disk for every motion", () => {
    const dir = path.resolve(process.cwd(), "public/media/exercises");
    expect(ALL_MOTIONS.length).toBeGreaterThanOrEqual(50);
    for (const motion of ALL_MOTIONS) {
      const svgPath = path.join(dir, `${motion.slug}.svg`);
      const gifPath = path.join(dir, `${motion.slug}.gif`);
      expect(fs.existsSync(svgPath), `missing ${svgPath}`).toBe(true);
      expect(fs.existsSync(gifPath), `missing ${gifPath}`).toBe(true);

      const svg = fs.readFileSync(svgPath, "utf8");
      expect(svg).toContain('viewBox="0 0 320 256"');
      expect(svg).toContain("<animate ");
      expect(svg).not.toContain("placeholder");

      const gif = fs.readFileSync(gifPath);
      expect(gif.subarray(0, 6).toString("ascii")).toBe("GIF89a");
      expect(gif.length).toBeGreaterThan(15_000);
      // Netscape 2.0 loop extension present (repeat forever).
      expect(gif.includes(Buffer.from("NETSCAPE2.0", "ascii"))).toBe(true);
    }
  });
});
