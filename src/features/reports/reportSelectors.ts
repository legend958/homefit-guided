import type { SessionRecord } from "@/domain/types";
import { addDays, formatDateKey, parseDateKey, startOfWeekMonday } from "@/utils/date";

export interface WeekDayStatus {
  dateKey: string;
  label: string;
  isToday: boolean;
  isActive: boolean;
}

export interface WeeklyReportSummary {
  weekStartKey: string;
  weekEndKey: string;
  totalWorkouts: number;
  completedWorkouts: number;
  totalMinutes: number;
  activeDaysCount: number;
  activeDaysTarget: number;
  consistencyPercent: number;
  streakDays: number;
  weekDays: WeekDayStatus[];
  recentSessions: SessionRecord[];
}

function toLocalDateKeyFromIso(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return formatDateKey(d);
}

function sessionDateKey(record: SessionRecord): string | null {
  return toLocalDateKeyFromIso(record.completedAt ?? record.startedAt);
}

export function getCompletedSessionRecords(records: SessionRecord[]): SessionRecord[] {
  return records
    .filter((r) => r.status === "completed")
    .sort((a, b) => {
      const ad = new Date(a.completedAt ?? a.startedAt).getTime();
      const bd = new Date(b.completedAt ?? b.startedAt).getTime();
      return bd - ad;
    });
}

export function getWeekDateKeys(referenceDate = new Date()): string[] {
  const start = startOfWeekMonday(referenceDate);
  return Array.from({ length: 7 }, (_, i) => formatDateKey(addDays(start, i)));
}

export function getActiveDayKeys(records: SessionRecord[], referenceDate = new Date()): Set<string> {
  const weekKeys = new Set(getWeekDateKeys(referenceDate));
  const keys = new Set<string>();
  for (const record of getCompletedSessionRecords(records)) {
    const key = sessionDateKey(record);
    if (key && weekKeys.has(key)) keys.add(key);
  }
  return keys;
}

export function calculateStreakFromDayKeys(active: Set<string>, referenceDate = new Date()): number {
  if (active.size === 0) return 0;

  let cursor = new Date(referenceDate);
  cursor.setHours(0, 0, 0, 0);
  let cursorKey = formatDateKey(cursor);

  // If no workout today, allow streak to continue from yesterday.
  if (!active.has(cursorKey)) {
    const yesterday = addDays(cursor, -1);
    const yKey = formatDateKey(yesterday);
    if (!active.has(yKey)) return 0;
    cursor = yesterday;
    cursorKey = yKey;
  }

  let streak = 0;
  while (active.has(cursorKey)) {
    streak += 1;
    cursor = addDays(cursor, -1);
    cursorKey = formatDateKey(cursor);
  }
  return streak;
}

export function calculateStreakDays(records: SessionRecord[], referenceDate = new Date(), extraActiveDayKeys: Iterable<string> = []): number {
  const active = new Set<string>(extraActiveDayKeys);
  for (const r of getCompletedSessionRecords(records)) {
    const key = sessionDateKey(r);
    if (key) active.add(key);
  }
  return calculateStreakFromDayKeys(active, referenceDate);
}

export function getWeeklyConsistency(
  records: SessionRecord[],
  referenceDate = new Date(),
  targetDays = 7,
  extraActiveDayKeys: Iterable<string> = [],
) {
  const weekKeys = new Set(getWeekDateKeys(referenceDate));
  const active = getActiveDayKeys(records, referenceDate);
  for (const key of extraActiveDayKeys) {
    if (weekKeys.has(key)) active.add(key);
  }
  const activeDaysCount = active.size;
  const activeDaysTarget = Math.max(1, targetDays);
  return {
    activeDaysCount,
    activeDaysTarget,
    consistencyPercent: Math.min(100, Math.round((activeDaysCount / activeDaysTarget) * 100)),
  };
}

export function getRecentCompletedSessions(records: SessionRecord[], limit = 7): SessionRecord[] {
  return getCompletedSessionRecords(records).slice(0, limit);
}

export function getWeeklyReportSummary(
  records: SessionRecord[],
  referenceDate = new Date(),
  extraActiveDayKeys: Iterable<string> = [],
): WeeklyReportSummary {
  const weekKeys = getWeekDateKeys(referenceDate);
  const weekStart = parseDateKey(weekKeys[0]);
  const weekEnd = parseDateKey(weekKeys[6]);
  const completed = getCompletedSessionRecords(records);
  const activeKeys = getActiveDayKeys(records, referenceDate);
  for (const key of extraActiveDayKeys) {
    if (key >= weekKeys[0] && key <= weekKeys[6]) activeKeys.add(key);
  }
  const inWeek = completed.filter((r) => {
    const key = sessionDateKey(r);
    return key ? activeKeys.has(key) || (key >= weekKeys[0] && key <= weekKeys[6]) : false;
  });
  const totalMinutes = inWeek.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
  const consistency = getWeeklyConsistency(records, referenceDate, 7, extraActiveDayKeys);
  const todayKey = formatDateKey(referenceDate);

  return {
    weekStartKey: formatDateKey(weekStart),
    weekEndKey: formatDateKey(weekEnd),
    totalWorkouts: inWeek.length,
    completedWorkouts: inWeek.length,
    totalMinutes,
    activeDaysCount: consistency.activeDaysCount,
    activeDaysTarget: consistency.activeDaysTarget,
    consistencyPercent: consistency.consistencyPercent,
    streakDays: calculateStreakDays(records, referenceDate, extraActiveDayKeys),
    weekDays: weekKeys.map((dateKey) => {
      const d = parseDateKey(dateKey);
      return {
        dateKey,
        label: d.toLocaleDateString(undefined, { weekday: "narrow" }),
        isToday: dateKey === todayKey,
        isActive: activeKeys.has(dateKey),
      };
    }),
    recentSessions: getRecentCompletedSessions(records, 7),
  };
}
