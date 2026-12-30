import { describe, expect, it } from "vitest";
import type { MasterExercise } from "./masterExercises";
import {
  addGoal,
  emptyProgress,
  getBodyZoneImpacts,
  getCategoryProgress,
  getExerciseProgress,
  getGoalProgress,
  getStreakDays,
  recordCompletedExercise,
  togglePersonalized,
} from "./progressStore";

const exercises: MasterExercise[] = [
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
    focus_tags: ["footwork", "lower_body", "agility"],
  },
  {
    id: "bb-fw-02",
    name: "Closeout Steps",
    category: "Basketball - Footwork",
    level: "Moderate",
    mode: "timer",
    target_value: 30,
    rest_sec: 15,
    gif_path: "./vector_gifs/bb-fw-02.gif",
    focus_tags: ["footwork", "lower_body"],
  },
  {
    id: "st-01",
    name: "Wall Push",
    category: "Strength",
    level: "Easy",
    mode: "reps",
    target_value: 12,
    rest_sec: 20,
    gif_path: "./vector_gifs/st-01.gif",
    focus_tags: ["upper_body", "strength"],
  },
];
const categories = ["Basketball - Footwork", "Strength"];

describe("library progress", () => {
  it("personalizing an exercise updates its own category circle and body chart zones", () => {
    const progress = togglePersonalized(emptyProgress(), "bb-fw-01");
    const cats = getCategoryProgress(progress, exercises, categories);
    expect(cats.find((c) => c.category === "Basketball - Footwork")).toMatchObject({
      percent: 50,
      completedIds: ["bb-fw-01"],
      personalizedCount: 1,
    });
    expect(cats.find((c) => c.category === "Strength")).toMatchObject({ percent: 0, completedIds: [] });

    const zones = getBodyZoneImpacts(progress, exercises);
    expect(zones.find((z) => z.zone === "Lower Body")?.percent).toBeGreaterThan(0);
    expect(zones.find((z) => z.zone === "Upper Body")?.percent).toBe(0);
    expect(togglePersonalized(progress, "bb-fw-01").personalizedIds).toEqual([]);
  });

  it("records completed exercises and counts them in exercise, category, and body chart progress", () => {
    let progress = emptyProgress();
    progress = recordCompletedExercise(progress, exercises[0], new Date("2026-01-01T10:00:00Z"));
    progress = recordCompletedExercise(progress, exercises[2], new Date("2026-01-02T10:00:00Z"));

    expect(getExerciseProgress(progress, exercises)[0]).toMatchObject({ count: 1, percent: 100 });
    expect(getExerciseProgress(progress, exercises)[1]).toMatchObject({ count: 0, percent: 0 });
    expect(getCategoryProgress(progress, exercises, categories)[0].percent).toBe(50);
    expect(getCategoryProgress(progress, exercises, categories)[1].percent).toBe(100);
    expect(getBodyZoneImpacts(progress, exercises).find((z) => z.zone === "Upper Body")?.sessions).toBe(1);
  });

  it("tracks consecutive-day streak and goals", () => {
    let progress = emptyProgress();
    progress = recordCompletedExercise(progress, exercises[0], new Date("2026-01-01T10:00:00Z"));
    progress = recordCompletedExercise(progress, exercises[0], new Date("2026-01-02T10:00:00Z"));
    progress = addGoal(progress, "Workout 3 days", 3, new Date("2026-01-03T10:00:00Z"));

    expect(getStreakDays(progress.activeDays, new Date("2026-01-03T10:00:00Z"))).toBe(2);
    expect(getStreakDays(progress.activeDays, new Date("2026-01-05T10:00:00Z"))).toBe(0);
    const goal = getGoalProgress(progress, new Date("2026-01-03T10:00:00Z"))[0];
    expect(goal).toMatchObject({ current: 2, target: 3, percent: 67, met: false });
    progress = recordCompletedExercise(progress, exercises[0], new Date("2026-01-03T10:00:00Z"));
    expect(getGoalProgress(progress, new Date("2026-01-03T10:00:00Z"))[0].met).toBe(true);
    expect(getStreakDays(progress.activeDays, new Date("2026-01-03T10:00:00Z"))).toBe(3);
  });
});
