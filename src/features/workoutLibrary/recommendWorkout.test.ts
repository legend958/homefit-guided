import { describe, expect, it, vi } from "vitest";
import type { MasterExercise } from "./masterExercises";
import { emptyProgress, getCategoryProgress } from "./progressStore";
import {
  buildRecommendationPrompt,
  recommendLocally,
  recommendWorkoutFromLibrary,
} from "./recommendWorkout";

const exercises: MasterExercise[] = [
  { id: "bb-fw-01", name: "Defensive Slide Mirror", category: "Basketball - Footwork", level: "Easy", mode: "timer", target_value: 30, rest_sec: 15, gif_path: "./vector_gifs/bb-fw-01.gif", focus_tags: ["footwork", "lower_body"] },
  { id: "core-01", name: "Dead Bug", category: "Endurance & Core", level: "Easy", mode: "timer", target_value: 30, rest_sec: 10, gif_path: "./vector_gifs/core-01.gif", focus_tags: ["core"] },
  { id: "st-01", name: "Wall Push", category: "Strength", level: "Moderate", mode: "reps", target_value: 12, rest_sec: 20, gif_path: "./vector_gifs/st-01.gif", focus_tags: ["upper_body", "strength"] },
];
const categories = ["Basketball - Footwork", "Endurance & Core", "Strength"];

describe("library recommendations", () => {
  it("includes the open-ended request and the full library catalog in the prompt", () => {
    const progress = { ...emptyProgress(), personalizedIds: ["core-01"] };
    const prompt = buildRecommendationPrompt(
      "Improve basketball footwork and core balance",
      exercises,
      progress,
      getCategoryProgress(progress, exercises, categories),
    );
    expect(prompt).toContain("Improve basketball footwork and core balance");
    expect(prompt).toContain("bb-fw-01|Defensive Slide Mirror");
    expect(prompt).toContain("Personalized IDs: core-01");
    expect(prompt).toContain("Return JSON only");
  });

  it("recommends relevant library exercises locally", () => {
    const rec = recommendLocally("basketball footwork", exercises, emptyProgress(), getCategoryProgress(emptyProgress(), exercises, categories));
    expect(rec.exerciseIds).toContain("bb-fw-01");
    expect(rec.exerciseIds.length).toBeGreaterThan(0);
    expect(rec.mode).toBe("local");
  });

  it("uses LLM JSON recommendations restricted to existing library IDs", async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ title: "Footwork Focus", rationale: "Great for your goal.", exerciseIds: ["bb-fw-01", "not-in-library"] }) } }],
      }),
    })) as unknown as typeof fetch;
    const rec = await recommendWorkoutFromLibrary(
      "footwork",
      exercises,
      emptyProgress(),
      getCategoryProgress(emptyProgress(), exercises, categories),
      { fetcher },
    );
    expect(rec).toMatchObject({ title: "Footwork Focus", exerciseIds: ["bb-fw-01"], mode: "llm" });
  });

  it("falls back locally when the LLM is unavailable", async () => {
    const fetcher = vi.fn(async () => ({ ok: false })) as unknown as typeof fetch;
    const rec = await recommendWorkoutFromLibrary(
      "core",
      exercises,
      emptyProgress(),
      getCategoryProgress(emptyProgress(), exercises, categories),
      { fetcher },
    );
    expect(rec.mode).toBe("local");
    expect(rec.exerciseIds.length).toBeGreaterThan(0);
  });
});
