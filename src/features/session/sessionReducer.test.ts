import { describe, expect, it } from "vitest";
import type { WorkoutPlan } from "@/domain/types";
import { initialSessionState } from "./sessionTypes";
import { sessionReducer } from "./sessionReducer";
import { formatSeconds, getElapsedSeconds, getPhaseRemainingSeconds } from "./sessionSelectors";

const plan: WorkoutPlan = {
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
    { exerciseId: "e1", order: 1, workType: "timed", workSeconds: 20, restSeconds: 10, name: "March", bodyArea: "Full body", visual: { type: "illustration", src: "/m.svg", alt: "m" }, cues: ["c1", "c2"], commonMistake: "x", modifications: ["m"] },
    { exerciseId: "e2", order: 2, workType: "reps", reps: 8, restSeconds: 10, name: "Squat", bodyArea: "Legs", visual: { type: "illustration", src: "/s.svg", alt: "s" }, cues: ["c1", "c2"], commonMistake: "x", modifications: ["m"] },
    { exerciseId: "e3", order: 3, workType: "timed", workSeconds: 15, restSeconds: 0, name: "Bridge", bodyArea: "Core", visual: { type: "illustration", src: "/b.svg", alt: "b" }, cues: ["c1", "c2"], commonMistake: "x", modifications: ["m"] },
  ],
};

describe("sessionReducer", () => {
  it("starts a session in work_active with timer end timestamp", () => {
    const state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 1000 });
    expect(state.status).toBe("work_active");
    expect(state.currentExerciseIndex).toBe(0);
    expect(state.phaseEndsAtMs).toBe(21000);
    expect(state.phaseRemainingMs).toBe(20000);
  });

  it("pause/resume preserves remaining time using timestamps", () => {
    let state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 1000 });
    state = sessionReducer(state, { type: "TICK", nowMs: 6000 }); // 15s left
    state = sessionReducer(state, { type: "PAUSE", nowMs: 6000 });
    expect(state.status).toBe("paused");
    expect(state.phaseRemainingMs).toBe(15000);
    expect(state.phaseEndsAtMs).toBeNull();

    state = sessionReducer(state, { type: "RESUME", nowMs: 9000 });
    expect(state.status).toBe("work_active");
    expect(state.phaseEndsAtMs).toBe(24000); // 9000 + 15000
    expect(state.phaseRemainingMs).toBe(15000);
  });

  it("completing timed work moves to rest then next exercise", () => {
    let state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 0 });
    state = sessionReducer(state, { type: "TICK", nowMs: 20000 }); // work ends
    expect(state.status).toBe("rest_active");
    expect(state.exerciseStatuses[0]).toBe("completed");
    expect(state.currentExerciseIndex).toBe(0);
    expect(state.phaseRemainingMs).toBe(10000);

    state = sessionReducer(state, { type: "TICK", nowMs: 30000 }); // rest ends
    expect(state.status).toBe("work_active");
    expect(state.currentExerciseIndex).toBe(1);
    expect(state.phaseEndsAtMs).toBeNull(); // reps exercise
  });

  it("mark done on reps exercise advances to rest", () => {
    let state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 0 });
    state = sessionReducer(state, { type: "NEXT_EXERCISE", nowMs: 5000 }); // finish first -> rest
    state = sessionReducer(state, { type: "SKIP_REST", nowMs: 6000 }); // to reps exercise 2
    expect(state.currentExerciseIndex).toBe(1);
    expect(state.status).toBe("work_active");
    expect(state.phaseEndsAtMs).toBeNull();

    state = sessionReducer(state, { type: "MARK_DONE", nowMs: 10000 });
    expect(state.exerciseStatuses[1]).toBe("completed");
    expect(state.status).toBe("rest_active");
    expect(state.currentExerciseIndex).toBe(1);
  });

  it("finishes session when last exercise completes with no rest", () => {
    let state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 0 });
    state = sessionReducer(state, { type: "NEXT_EXERCISE", nowMs: 1000 }); // e1 -> rest
    state = sessionReducer(state, { type: "SKIP_REST", nowMs: 2000 }); // e2
    state = sessionReducer(state, { type: "MARK_DONE", nowMs: 3000 }); // e2 done -> rest
    state = sessionReducer(state, { type: "SKIP_REST", nowMs: 4000 }); // e3
    state = sessionReducer(state, { type: "TICK", nowMs: 19000 }); // e3 timed ends, no rest
    expect(state.status).toBe("completed");
    expect(state.completedAtMs).toBe(19000);
    expect(state.exerciseStatuses.every((s) => s === "completed")).toBe(true);
  });

  it("selectors compute remaining/elapsed/formatting from timestamps", () => {
    let state = sessionReducer(initialSessionState, { type: "START_SESSION", plan, nowMs: 1000 });
    state = sessionReducer(state, { type: "TICK", nowMs: 6000 });
    expect(getPhaseRemainingSeconds(state, 6000)).toBe(15);
    expect(getElapsedSeconds(state, 6000)).toBe(5);
    expect(formatSeconds(65)).toBe("01:05");
  });
});
