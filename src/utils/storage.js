/**
 * Local-first JSON persistence helper (localStorage).
 * Keys and record shapes are stable so a cloud sync backend can be added later
 * without changing the schema; every history entry stays `synced: false` until then.
 */

export const STORAGE_KEYS = Object.freeze({
  profile: "workout_profile",
  history: "workout_history",
  activeSession: "workout_active_session",
});

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
function readJSON(key, fallback) {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    return raw ? /** @type {T} */ (JSON.parse(raw)) : fallback;
  } catch {
    return fallback;
  }
}

/** @param {string} key @param {unknown} value */
function writeJSON(key, value) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Full or unavailable storage: keep the app running without throwing.
  }
}

/**
 * @typedef {{ name: string, photo: string | null, age: number | null, height: number | null, weight: number | null, units: "metric" | "imperial", goal: string }} WorkoutProfile
 * @typedef {{ id: string, date: string, category: string, workoutTitle: string, durationMin: number, exercisesCompleted: number, totalExercises: number, effort: string | null, synced: false }} WorkoutHistoryEntry
 * @typedef {{ planId: string, savedAtMs: number, state: unknown }} ActiveSessionSnapshot
 */

/** @returns {WorkoutProfile} */
export function loadProfile() {
  return readJSON(STORAGE_KEYS.profile, {
    name: "",
    photo: null,
    age: null,
    height: null,
    weight: null,
    units: "metric",
    goal: "",
  });
}

/** @param {Partial<WorkoutProfile>} profile @returns {WorkoutProfile} */
export function saveProfile(profile) {
  const next = { ...loadProfile(), ...profile };
  writeJSON(STORAGE_KEYS.profile, next);
  return next;
}

/** @returns {WorkoutHistoryEntry[]} */
export function getWorkoutHistory() {
  const entries = readJSON(STORAGE_KEYS.history, []);
  return Array.isArray(entries) ? entries : [];
}

/**
 * Insert or update a history record by id, always marking it unsynced.
 * @param {Omit<WorkoutHistoryEntry, "synced">} entry
 * @returns {WorkoutHistoryEntry}
 */
export function addHistoryEntry(entry) {
  const record = { ...entry, synced: false };
  const rest = getWorkoutHistory().filter((item) => item.id !== record.id);
  writeJSON(STORAGE_KEYS.history, [record, ...rest].slice(0, 50));
  return record;
}

/** @param {ActiveSessionSnapshot} snapshot */
export function saveActiveSession(snapshot) {
  writeJSON(STORAGE_KEYS.activeSession, snapshot);
}

/** @returns {ActiveSessionSnapshot | null} */
export function loadActiveSession() {
  return readJSON(STORAGE_KEYS.activeSession, null);
}

export function clearActiveSession() {
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(STORAGE_KEYS.activeSession);
  } catch {
    // ignore
  }
}
