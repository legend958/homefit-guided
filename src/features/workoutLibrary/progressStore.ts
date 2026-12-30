import type { MasterExercise } from "./masterExercises";

const STORAGE_KEY = "hfg:libraryProgress";

export interface CompletedExerciseEntry {
  exerciseId: string;
  name: string;
  category: string;
  level: string;
  completedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  createdAt: string;
}

export interface LibraryProgress {
  personalizedIds: string[];
  completed: CompletedExerciseEntry[];
  goals: Goal[];
  activeDays: string[];
}

export interface CategoryProgress {
  category: string;
  total: number;
  completedIds: string[];
  percent: number;
  personalizedCount: number;
}

export interface ExerciseProgress {
  exerciseId: string;
  count: number;
  lastCompletedAt: string | null;
  percent: number;
}

export interface BodyZoneImpact {
  zone: string;
  label: string;
  percent: number;
  sessions: number;
}

export function emptyProgress(): LibraryProgress {
  return { personalizedIds: [], completed: [], goals: [], activeDays: [] };
}

export function loadLibraryProgress(storage: Storage = window.localStorage): LibraryProgress {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<LibraryProgress>;
    return {
      personalizedIds: Array.isArray(parsed.personalizedIds) ? parsed.personalizedIds.filter((v): v is string => typeof v === "string") : [],
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      activeDays: Array.isArray(parsed.activeDays) ? parsed.activeDays : [],
    };
  } catch {
    return emptyProgress();
  }
}

export function saveLibraryProgress(progress: LibraryProgress, storage: Storage = window.localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable/full: keep the app usable.
  }
}

export function togglePersonalized(progress: LibraryProgress, exerciseId: string): LibraryProgress {
  const personalizedIds = progress.personalizedIds.includes(exerciseId)
    ? progress.personalizedIds.filter((id) => id !== exerciseId)
    : [...progress.personalizedIds, exerciseId];
  return { ...progress, personalizedIds };
}

export function recordCompletedExercise(
  progress: LibraryProgress,
  exercise: MasterExercise,
  at: Date = new Date(),
): LibraryProgress {
  const dayKey = formatLocalDay(at);
  return {
    ...progress,
    completed: [
      ...progress.completed,
      {
        exerciseId: exercise.id,
        name: exercise.name,
        category: exercise.category,
        level: exercise.level,
        completedAt: at.toISOString(),
      },
    ],
    activeDays: progress.activeDays.includes(dayKey)
      ? progress.activeDays
      : [...progress.activeDays, dayKey].sort(),
  };
}

export function addGoal(progress: LibraryProgress, title: string, target: number, at: Date = new Date()): LibraryProgress {
  const trimmed = title.trim();
  if (!trimmed || target <= 0) return progress;
  return {
    ...progress,
    goals: [
      ...progress.goals,
      { id: `goal-${at.getTime()}-${progress.goals.length}`, title: trimmed, target: Math.floor(target), createdAt: at.toISOString() },
    ],
  };
}

export function removeGoal(progress: LibraryProgress, goalId: string): LibraryProgress {
  return { ...progress, goals: progress.goals.filter((g) => g.id !== goalId) };
}

function percent(part: number, total: number): number {
  return total > 0 ? Math.min(100, Math.round((part / total) * 100)) : 0;
}

export function getExerciseProgress(progress: LibraryProgress, exercises: MasterExercise[]): ExerciseProgress[] {
  const counts = new Map<string, number>();
  const last = new Map<string, string>();
  for (const entry of progress.completed) {
    counts.set(entry.exerciseId, (counts.get(entry.exerciseId) ?? 0) + 1);
    last.set(entry.exerciseId, entry.completedAt);
  }
  return exercises.map((ex) => {
    const count = counts.get(ex.id) ?? 0;
    return {
      exerciseId: ex.id,
      count,
      lastCompletedAt: last.get(ex.id) ?? null,
      percent: count > 0 ? 100 : 0,
    };
  });
}

/** A personalized exercise counts as activity toward its own category goal. */
export function getCategoryProgress(progress: LibraryProgress, exercises: MasterExercise[], categories: string[]): CategoryProgress[] {
  const byCategory = new Map<string, MasterExercise[]>();
  for (const ex of exercises) {
    const list = byCategory.get(ex.category) ?? [];
    list.push(ex);
    byCategory.set(ex.category, list);
  }
  const completedInCategory = new Map<string, Set<string>>();
  const personalizedInCategory = new Map<string, Set<string>>();
  for (const entry of progress.completed) {
    const set = completedInCategory.get(entry.category) ?? new Set<string>();
    set.add(entry.exerciseId);
    completedInCategory.set(entry.category, set);
  }
  for (const id of progress.personalizedIds) {
    const ex = exercises.find((e) => e.id === id);
    if (!ex) continue;
    const set = personalizedInCategory.get(ex.category) ?? new Set<string>();
    set.add(ex.id);
    personalizedInCategory.set(ex.category, set);
  }
  return categories.map((category) => {
    const total = byCategory.get(category)?.length ?? 0;
    const done = new Set([...(completedInCategory.get(category) ?? []), ...(personalizedInCategory.get(category) ?? [])]);
    const completedIds = [...done].filter((id) => byCategory.get(category)?.some((e) => e.id === id));
    return {
      category,
      total,
      completedIds,
      percent: percent(completedIds.length, total),
      personalizedCount: personalizedInCategory.get(category)?.size ?? 0,
    };
  });
}

const BODY_ZONE_TAGS: Record<string, string[]> = {
  "Upper Body": ["upper_body", "strength", "posture", "boxing", "shadow_boxing"],
  "Lower Body": ["lower_body", "footwork", "agility", "balance"],
  Core: ["core", "stability", "balance", "endurance"],
  "Cardio & Stamina": ["cardio", "stamina", "weight_loss", "full_body"],
  "Mobility & Recovery": ["mobility", "flexibility", "stretching", "warm_up", "recovery"],
};

function matchesZone(exercise: MasterExercise, tags: string[]): boolean {
  const haystack = [exercise.category, ...(exercise.focus_tags ?? [])].join(" ").toLowerCase();
  return tags.some((tag) => haystack.includes(tag));
}

/** Maps performed/personalized exercise tags onto body-chart zones. */
export function getBodyZoneImpacts(progress: LibraryProgress, exercises: MasterExercise[]): BodyZoneImpact[] {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const activeIds = new Set([
    ...progress.completed.map((c) => c.exerciseId),
    ...progress.personalizedIds,
  ]);
  return Object.entries(BODY_ZONE_TAGS).map(([zone, tags]) => {
    const zoneExercises = exercises.filter((ex) => matchesZone(ex, tags));
    const activeInZone = zoneExercises.filter((ex) => activeIds.has(ex.id));
    return {
      zone,
      label: zone,
      percent: percent(activeInZone.length, zoneExercises.length),
      sessions: progress.completed.filter((c) => {
        const ex = byId.get(c.exerciseId);
        return ex ? matchesZone(ex, tags) : false;
      }).length,
    };
  });
}

/** Consecutive days with at least one completed exercise, counting today or yesterday as the anchor. */
export function getStreakDays(activeDays: string[], now: Date = new Date()): number {
  const days = new Set(activeDays);
  if (days.size === 0) return 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = formatLocalDay(cursor);
  if (!days.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(formatLocalDay(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(formatLocalDay(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatLocalDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getGoalProgress(progress: LibraryProgress, now: Date = new Date()) {
  const dayKey = formatLocalDay(now);
  const uniqueDays = new Set([
    ...progress.activeDays,
    ...progress.completed.map((c) => {
      const d = new Date(c.completedAt);
      return Number.isNaN(d.getTime()) ? "" : formatLocalDay(d);
    }),
  ]);
  uniqueDays.delete("");
  const todayCount = progress.completed.filter((c) => formatLocalDay(new Date(c.completedAt)) === dayKey).length;
  return progress.goals.map((goal) => {
    const current = goal.title.toLowerCase().includes("day") || goal.title.toLowerCase().includes("streak")
      ? uniqueDays.size
      : todayCount;
    return { ...goal, current, percent: percent(current, goal.target), met: current >= goal.target };
  });
}
