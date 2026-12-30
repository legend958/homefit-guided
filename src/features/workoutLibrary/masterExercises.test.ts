import { describe, expect, it, vi } from "vitest";
import {
  filterMasterExercises,
  loadMasterExerciseLibrary,
  resolveGifUrl,
  toLibraryPlan,
} from "./masterExercises";

const sampleJson = {
  app: "Workout",
  version: "2.0.0",
  categories: ["Basketball - Footwork", "Strength"],
  difficulty_tiers: { Easy: "Beginner", Difficult: "Expert" },
  exercises: [
    {
      id: "bb-fw-01",
      name: "Defensive Slide Mirror",
      category: "Basketball - Footwork",
      level: "Easy",
      mode: "timer",
      target_value: 30,
      rest_sec: 15,
      form_cue: "Stay low",
      gif_path: "./vector_gifs/bb-fw-01.gif",
    },
    {
      id: "st-01",
      name: "Wall Push",
      category: "Strength",
      level: "Difficult",
      mode: "reps",
      target_value: 12,
      rest_sec: 20,
      form_cue: "Keep chest up",
      gif_path: "./vector_gifs/st-01.gif",
    },
    {
      id: "st-02",
      name: "Squat",
      category: "Strength",
      level: "Easy",
      mode: "timer",
      target_value: 25,
      rest_sec: 10,
      form_cue: "Knees over toes",
      gif_path: "./vector_gifs/st-02.gif",
    },
  ],
};

function mockFetch() {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => sampleJson,
  })) as unknown as typeof fetch;
}

describe("master exercise library", () => {
  it("loads categories and levels from ./master_exercises.json without hardcoded data", async () => {
    const lib = await loadMasterExerciseLibrary(mockFetch());
    expect(lib.sourceUrl).toMatch(/\/workout_complete_vector_library_93\/master_exercises\.json$/);
    expect(lib.exercises).toHaveLength(3);
    expect(lib.categories).toEqual(["Basketball - Footwork", "Strength"]);
    expect(lib.levels).toEqual(["Easy", "Difficult"]);
  });

  it("filters by category and level", async () => {
    const lib = await loadMasterExerciseLibrary(mockFetch());
    expect(filterMasterExercises(lib.exercises, { category: "Strength", level: "Easy" }).map((e) => e.id)).toEqual(["st-02"]);
    expect(filterMasterExercises(lib.exercises, { category: "ALL", level: "Difficult" }).map((e) => e.id)).toEqual(["st-01"]);
    expect(filterMasterExercises(lib.exercises, { category: "Basketball - Footwork", level: "ALL" }).map((e) => e.id)).toEqual(["bb-fw-01"]);
    expect(filterMasterExercises(lib.exercises, {})).toHaveLength(3);
  });

  it("resolves each gif_path into the vector_gifs folder next to the JSON", async () => {
    const lib = await loadMasterExerciseLibrary(mockFetch());
    expect(resolveGifUrl(lib.exercises[0].gif_path, lib.sourceUrl)).toBe(
      new URL("./vector_gifs/bb-fw-01.gif", lib.sourceUrl).href,
    );
    const plan = toLibraryPlan(lib.exercises, lib.sourceUrl);
    expect(plan.exercises.map((e) => e.visual.src)).toEqual(
      lib.exercises.map((ex) => new URL(ex.gif_path, lib.sourceUrl).href),
    );
    expect(plan.exercises.every((e) => e.visual.src.includes("/workout_complete_vector_library_93/vector_gifs/"))).toBe(true);
    expect(plan.exercises[0].workType).toBe("timed");
    expect(plan.exercises[0].workSeconds).toBe(30);
    expect(plan.exercises[0].restSeconds).toBe(15);
    expect(plan.exercises[1].workType).toBe("reps");
    expect(plan.exercises[1].reps).toBe(12);
    expect(plan.exercises[0].cues).toEqual(["Stay low"]);
  });
});
