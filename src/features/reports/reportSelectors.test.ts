import { describe, expect, it } from "vitest";
import type { SessionRecord } from "@/domain/types";
import { calculateStreakDays, getWeeklyConsistency, getWeeklyReportSummary } from "./reportSelectors";

function makeRecord(partial: Partial<SessionRecord>): SessionRecord {
  return {
    id: partial.id ?? "s1",
    planId: partial.planId ?? "p1",
    goal: partial.goal ?? "stamina",
    durationMinutes: partial.durationMinutes ?? 15,
    startedAt: partial.startedAt ?? "2026-12-21T10:00:00.000Z",
    completedAt: partial.completedAt,
    status: partial.status ?? "completed",
    effortRating: partial.effortRating,
    exerciseProgress: partial.exerciseProgress ?? [],
  };
}

describe("reportSelectors", () => {
  it("computes weekly consistency from active days in the current week", () => {
    const records = [
      makeRecord({ id: "a", startedAt: "2026-12-21T10:00:00.000Z", completedAt: "2026-12-21T10:15:00.000Z" }), // Mon
      makeRecord({ id: "b", startedAt: "2026-12-23T10:00:00.000Z", completedAt: "2026-12-23T10:20:00.000Z" }), // Wed
      makeRecord({ id: "c", startedAt: "2026-12-23T18:00:00.000Z", completedAt: "2026-12-23T18:20:00.000Z" }), // same day
      makeRecord({ id: "d", startedAt: "2026-12-20T10:00:00.000Z", completedAt: "2026-12-20T10:20:00.000Z" }), // previous week
      makeRecord({ id: "e", status: "abandoned", startedAt: "2026-12-24T10:00:00.000Z" }),
    ];
    const ref = new Date("2026-12-24T12:00:00.000Z"); // Thu
    const consistency = getWeeklyConsistency(records, ref, 7);
    expect(consistency.activeDaysCount).toBe(2);
    expect(consistency.activeDaysTarget).toBe(7);
    expect(consistency.consistencyPercent).toBe(29);
  });

  it("calculates streak including today or continuing from yesterday", () => {
    const records = [
      makeRecord({ id: "1", completedAt: "2026-12-29T10:00:00.000Z", startedAt: "2026-12-29T09:45:00.000Z" }),
      makeRecord({ id: "2", completedAt: "2026-12-28T10:00:00.000Z", startedAt: "2026-12-28T09:45:00.000Z" }),
      makeRecord({ id: "3", completedAt: "2026-12-27T10:00:00.000Z", startedAt: "2026-12-27T09:45:00.000Z" }),
      makeRecord({ id: "gap", completedAt: "2026-12-25T10:00:00.000Z", startedAt: "2026-12-25T09:45:00.000Z" }),
    ];
    expect(calculateStreakDays(records, new Date("2026-12-29T12:00:00.000Z"))).toBe(3);
    expect(calculateStreakDays(records, new Date("2026-12-30T12:00:00.000Z"))).toBe(3); // no workout today, but yesterday continues
    expect(calculateStreakDays(records, new Date("2026-12-31T12:00:00.000Z"))).toBe(0);
  });

  it("includes unified library active days in streak and weekly dots", () => {
    const ref = new Date("2026-12-29T12:00:00.000Z");
    const summary = getWeeklyReportSummary([], ref, ["2026-12-28", "2026-12-29"]);
    expect(summary.streakDays).toBe(2);
    expect(summary.activeDaysCount).toBe(2);
    expect(summary.weekDays.filter((d) => d.isActive).map((d) => d.dateKey)).toEqual(["2026-12-28", "2026-12-29"]);
  });

  it("builds weekly summary with totals and recent sessions", () => {
    const records = [
      makeRecord({ id: "r1", durationMinutes: 15, completedAt: "2026-12-28T10:15:00.000Z", startedAt: "2026-12-28T10:00:00.000Z" }),
      makeRecord({ id: "r2", durationMinutes: 20, completedAt: "2026-12-29T10:20:00.000Z", startedAt: "2026-12-29T10:00:00.000Z" }),
      makeRecord({ id: "old", durationMinutes: 30, completedAt: "2026-12-10T10:20:00.000Z", startedAt: "2026-12-10T10:00:00.000Z" }),
    ];
    const summary = getWeeklyReportSummary(records, new Date("2026-12-29T12:00:00.000Z"));
    expect(summary.totalWorkouts).toBe(2);
    expect(summary.totalMinutes).toBe(35);
    expect(summary.activeDaysCount).toBe(2);
    expect(summary.recentSessions[0].id).toBe("r2");
    expect(summary.weekDays).toHaveLength(7);
  });
});
