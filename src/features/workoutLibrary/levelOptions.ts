import { loadProfile } from "@/utils/storage.js";

export const LEVEL_STORAGE_KEY = "workout_selected_level";

export const LEVEL_OPTIONS = [
  { value: "All", label: "All" },
  { value: "Easy", label: "Easy (Beginner)" },
  { value: "Moderate", label: "Moderate (Intermediate)" },
  { value: "Difficult", label: "Difficult (Expert)" },
] as const;

export type SelectedLevel = (typeof LEVEL_OPTIONS)[number]["value"];

function isSelectedLevel(value: unknown): value is SelectedLevel {
  return LEVEL_OPTIONS.some((o) => o.value === value);
}

/** Explicit persisted choice, if any. */
export function getStoredLevel(): SelectedLevel | null {
  try {
    const value = localStorage.getItem(LEVEL_STORAGE_KEY);
    return isSelectedLevel(value) ? value : null;
  } catch {
    return null;
  }
}

/** Saved profile level, else explicit choice, else "Easy" for new users. */
export function getInitialLevel(): SelectedLevel {
  const stored = getStoredLevel();
  if (stored) return stored;
  try {
    const profileLevel = (loadProfile() as Record<string, unknown>).level;
    if (isSelectedLevel(profileLevel)) return profileLevel;
  } catch {
    // ignore
  }
  return "Easy";
}

export function saveSelectedLevel(level: SelectedLevel): void {
  try {
    localStorage.setItem(LEVEL_STORAGE_KEY, level);
  } catch {
    // ignore
  }
}
