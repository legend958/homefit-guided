import { describe, expect, it, vi } from "vitest";
import { loadExerciseData, loadExercises, MASTER_EXERCISES_URL } from "./data.js";
import { getInitialLevel, getStoredLevel, LEVEL_STORAGE_KEY, saveSelectedLevel } from "./levelOptions";
import { buildSmartSession } from "./sessionBuilder.js";

const json = {
  categories: ["Warm Up", "Strength", "Stretching"],
  difficulty_tiers: { Easy: "Beginner", Moderate: "Intermediate", Difficult: "Expert" },
  exercises: [
    { id: "wu-1", name: "March", category: "Warm Up", level: "Easy", mode: "timer", target_value: 30, unit: "sec", rest_sec: 10, form_cue: "Tall", gif_path: "./vector_gifs/wu-1.gif" },
    { id: "wu-2", name: "Arms", category: "Warm Up", level: "Easy", mode: "timer", target_value: 20, unit: "sec", rest_sec: 10, form_cue: "Loose", gif_path: "./vector_gifs/wu-2.gif" },
    { id: "st-e1", name: "Squat", category: "Strength", level: "Easy", mode: "reps", target_value: 10, unit: "reps", rest_sec: 20, form_cue: "Chest up", gif_path: "./vector_gifs/st-e1.gif" },
    { id: "st-e2", name: "Push", category: "Strength", level: "Easy", mode: "reps", target_value: 8, unit: "reps", rest_sec: 20, form_cue: "Straight", gif_path: "./vector_gifs/st-e2.gif" },
    { id: "st-m1", name: "Lunge", category: "Strength", level: "Moderate", mode: "reps", target_value: 12, unit: "reps", rest_sec: 20, form_cue: "Steady", gif_path: "./vector_gifs/st-m1.gif" },
    { id: "st-m2", name: "Bridge", category: "Strength", level: "Moderate", mode: "timer", target_value: 30, unit: "sec", rest_sec: 15, form_cue: "Hips up", gif_path: "./vector_gifs/st-m2.gif" },
    { id: "st-d1", name: "Plank", category: "Strength", level: "Difficult", mode: "timer", target_value: 40, unit: "sec", rest_sec: 25, form_cue: "Brace", gif_path: "./vector_gifs/st-d1.gif" },
    { id: "st-d2", name: "Hold", category: "Strength", level: "Difficult", mode: "timer", target_value: 35, unit: "sec", rest_sec: 25, form_cue: "Still", gif_path: "./vector_gifs/st-d2.gif" },
    { id: "cd-1", name: "Stretch", category: "Stretching", level: "Easy", mode: "timer", target_value: 30, unit: "sec", rest_sec: 5, form_cue: "Breathe", gif_path: "./vector_gifs/cd-1.gif" },
    { id: "cd-2", name: "Reach", category: "Flexibility", level: "Easy", mode: "timer", target_value: 30, unit: "sec", rest_sec: 5, form_cue: "Soft", gif_path: "./vector_gifs/cd-2.gif" },
  ],
};

const fetcher = vi.fn(async () => ({ ok: true, json: async () => json })) as unknown as typeof fetch;

describe("four high-impact library updates", () => {
  it("loads JSON once, reads every field, resolves gif_path, and falls back to SW cache", async () => {
    const data = await loadExerciseData(fetcher, MASTER_EXERCISES_URL);
    const ex = data.exercises[0];
    expect(ex).toMatchObject({ category: "Warm Up", level: "Easy", tier: undefined, mode: "timer", target_value: 30, unit: "sec", rest_sec: 10, form_cue: "Tall", gif_path: "./vector_gifs/wu-1.gif" });
    expect(ex.gifUrl).toMatch(/\/vector_gifs\/wu-1\.gif$/);
    expect(data.categories).toEqual(json.categories);
    expect(data.levels).toEqual(["Easy", "Moderate", "Difficult"]);

    vi.stubGlobal("caches", { match: vi.fn(async () => ({ ok: true, json: async () => json })) });
    const offline = await loadExercises(vi.fn(async () => { throw new Error("offline"); }) as unknown as typeof fetch, MASTER_EXERCISES_URL);
    expect(offline).toHaveLength(json.exercises.length);
    vi.unstubAllGlobals();
  });

  it("assembles 2 warm up + 6 main (adjacent fallback) + 2 cool down with skip toggles", async () => {
    const exercises = (await loadExerciseData(fetcher, MASTER_EXERCISES_URL)).exercises;
    const full = buildSmartSession(exercises, { category: "Strength", level: "Easy" });
    expect(full.map((e) => e.id)).toEqual(["wu-1", "wu-2", "st-e1", "st-e2", "st-m1", "st-m2", "st-d1", "st-d2", "cd-1", "cd-2"]);
    expect(buildSmartSession(exercises, { category: "Strength", level: "Easy", skipWarmUp: true, skipCoolDown: true })).toHaveLength(6);
  });

  it("defaults to Easy and persists workout_selected_level", () => {
    localStorage.removeItem(LEVEL_STORAGE_KEY);
    expect(getInitialLevel()).toBe("Easy");
    saveSelectedLevel("Moderate");
    expect(localStorage.getItem(LEVEL_STORAGE_KEY)).toBe("Moderate");
    expect(getStoredLevel()).toBe("Moderate");
    expect(getInitialLevel()).toBe("Moderate");
    localStorage.removeItem(LEVEL_STORAGE_KEY);
  });
});
