import type { UserPreferences } from "@/domain/types";
import { browserStorage, type StorageAdapter } from "./storageAdapter";

const PREFS_KEY = "hfg:userPreferences";

export async function getUserPreferences(storage: StorageAdapter = browserStorage): Promise<UserPreferences | null> {
  return storage.get<UserPreferences>(PREFS_KEY);
}

export async function saveUserPreferences(
  prefs: Omit<UserPreferences, "lastSelectedAt" | "noEquipment" | "smallSpace"> & { lastSelectedAt?: string },
  storage: StorageAdapter = browserStorage,
): Promise<UserPreferences> {
  const value: UserPreferences = {
    goal: prefs.goal,
    durationMinutes: prefs.durationMinutes,
    noEquipment: true,
    smallSpace: true,
    lastSelectedAt: prefs.lastSelectedAt ?? new Date().toISOString(),
    martialArtsStyle: prefs.goal === "martial_arts_basics" ? (prefs.martialArtsStyle ?? "boxing") : undefined,
    basketballStyle: prefs.goal === "basketball_workout" ? (prefs.basketballStyle ?? "basketball_fundamentals") : undefined,
  };
  await storage.set(PREFS_KEY, value);
  return value;
}

export async function clearUserPreferences(storage: StorageAdapter = browserStorage): Promise<void> {
  await storage.remove(PREFS_KEY);
}
