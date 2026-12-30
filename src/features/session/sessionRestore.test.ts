import { describe, expect, it } from "vitest";
import type { WorkoutPlan } from "@/domain/types";
import type { SessionState } from "@/features/session/sessionTypes";
import { normalizeSessionStateAfterRestore } from "./sessionRestore";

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
  exercises: [],
};

const base: SessionState = {
  status: "work_active",
  plan,
  currentExerciseIndex: 0,
  phase: "work",
  pausedFrom: null,
  phaseDurationMs: 20000,
  phaseEndsAtMs: 5000,
  phaseRemainingMs: 20000,
  exerciseStatuses: [],
  startedAtMs: 0,
  elapsedOffsetMs: 0,
  runningSinceMs: 0,
  completedAtMs: null,
};

describe("normalizeSessionStateAfterRestore", () => {
  it("clamps expired active phases so tick can advance safely", () => {
    const restored = normalizeSessionStateAfterRestore(base, 10000);
    expect(restored.phaseRemainingMs).toBe(0);
    expect(restored.phaseEndsAtMs).toBe(10000);
  });

  it("clears running timestamps on paused snapshots", () => {
    const restored = normalizeSessionStateAfterRestore({ ...base, status: "paused", pausedFrom: "work_active", phaseEndsAtMs: null, phaseRemainingMs: 8000, runningSinceMs: 123 }, 10000);
    expect(restored.runningSinceMs).toBeNull();
    expect(restored.phaseEndsAtMs).toBeNull();
    expect(restored.phaseRemainingMs).toBe(8000);
  });
});
