import { getCompletedSessions } from "@/services/storage/sessionStorage";
import { getWorkoutHistory } from "@/utils/storage.js";
import { formatLocalDay, loadLibraryProgress, type LibraryProgress } from "./progressStore";

/** Active days from library completions, generated session history, and legacy workout history. */
export function getProgressActiveDayKeys(progress: LibraryProgress): Set<string> {
  const days = new Set<string>(progress.activeDays);
  for (const entry of progress.completed) {
    const date = new Date(entry.completedAt);
    if (!Number.isNaN(date.getTime())) days.add(formatLocalDay(date));
  }
  return days;
}

export async function getUnifiedActiveDayKeys(progress?: LibraryProgress): Promise<Set<string>> {
  const current = getProgressActiveDayKeys(progress ?? loadLibraryProgress());
  const [sessions, history] = await Promise.all([
    getCompletedSessions().catch(() => []),
    Promise.resolve().then(() => getWorkoutHistory()),
  ]);
  for (const session of sessions) {
    const date = new Date(session.completedAt ?? session.startedAt);
    if (!Number.isNaN(date.getTime())) current.add(formatLocalDay(date));
  }
  for (const entry of history) {
    const date = new Date(entry.date);
    if (!Number.isNaN(date.getTime())) current.add(formatLocalDay(date));
  }
  return current;
}
