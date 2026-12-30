import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "./storageAdapter";
import { buildSessionRecordFromState, getCompletedSessions, saveActiveSessionSnapshot, getActiveSessionSnapshot, saveCompletedSession, clearActiveSessionSnapshot } from "./sessionStorage";
import type { WorkoutPlan } from "@/domain/types";
import type { SessionState } from "@/features/session/sessionTypes";

const plan: WorkoutPlan = {
  id: "plan-1",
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
    { exerciseId: "e1", order: 1, workType: "timed", workSeconds: 20, restSeconds: 10, name: "A", bodyArea: "Full", visual: { type: "illustration", src: "/a.svg", alt: "a" }, cues: ["c1", "c2"], commonMistake: "m", modifications: ["mod"] },
    { exerciseId: "e2", order: 2, workType: "reps", reps: 8, restSeconds: 10, name: "B", bodyArea: "Legs", visual: { type: "illustration", src: "/b.svg", alt: "b" }, cues: ["c1", "c2"], commonMistake: "m", modifications: ["mod"] },
  ],
};

const state: SessionState = {
  status: "completed",
  plan,
  currentExerciseIndex: 1,
  phase: "work",
  pausedFrom: null,
  phaseDurationMs: 0,
  phaseEndsAtMs: null,
  phaseRemainingMs: 0,
  exerciseStatuses: ["completed", "completed"],
  startedAtMs: 1000,
  elapsedOffsetMs: 120000,
  runningSinceMs: null,
  completedAtMs: 121000,
};

describe("sessionStorage", () => {
  it("saves and loads active snapshot", async () => {
    const storage = createMemoryStorage();
    await saveActiveSessionSnapshot({ version: 1, savedAtMs: 123, planId: plan.id, plan, state }, storage);
    const loaded = await getActiveSessionSnapshot(storage);
    expect(loaded?.planId).toBe("plan-1");
    await clearActiveSessionSnapshot(storage);
    expect(await getActiveSessionSnapshot(storage)).toBeNull();
  });

  it("saves completed session records", async () => {
    const storage = createMemoryStorage();
    const record = buildSessionRecordFromState({ state, plan, status: "completed", nowMs: 121000 });
    await saveCompletedSession(record, storage);
    const sessions = await getCompletedSessions(storage);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].status).toBe("completed");
    expect(sessions[0].exerciseProgress).toHaveLength(2);
  });
});
