// Dynamic loader for ./master_exercises.json (and its sibling ./vector_gifs/ folder).
// Exercise data lives only in the JSON file; nothing is hardcoded here.

const LIBRARY_BASE = new URL(
  "workout_complete_vector_library_93/",
  new URL(import.meta.env.BASE_URL || "./", typeof window === "undefined" ? "http://localhost/" : window.location.origin),
).href;

export const MASTER_EXERCISES_URL = new URL("./master_exercises.json", LIBRARY_BASE).href;

export const LEVEL_TIERS = [
  { level: "Easy", tier: "Beginner" },
  { level: "Moderate", tier: "Intermediate" },
  { level: "Difficult", tier: "Expert" },
];

let memoryCache = null;
let pending = null;

/** Fetches ./master_exercises.json once; falls back to the Service Worker cache offline. */
export async function loadExerciseData(fetcher = fetch, sourceUrl = MASTER_EXERCISES_URL) {
  const shared = fetcher === fetch && sourceUrl === MASTER_EXERCISES_URL;
  if (shared && memoryCache) return memoryCache;
  if (shared && pending) return pending;

  const load = async () => {
    let response = null;
    try {
      response = await fetcher(sourceUrl);
    } catch {
      // Offline: try SW cache below.
    }
    if (!response || !response.ok) {
      const cached = typeof caches !== "undefined" ? await caches.match(sourceUrl) : null;
      if (cached) response = cached;
    }
    if (!response || !response.ok) throw new Error("Could not load ./master_exercises.json.");

    const json = await response.json();
    if (!Array.isArray(json.exercises)) throw new Error("./master_exercises.json is missing exercises.");

    const exercises = json.exercises.map((e) => ({
      id: e.id,
      name: e.name,
      category: e.category,
      level: e.level,
      tier: e.tier,
      mode: e.mode,
      target_value: e.target_value,
      unit: e.unit,
      rest_sec: e.rest_sec,
      form_cue: e.form_cue,
      gif_path: e.gif_path,
      focus_tags: e.focus_tags,
      gifUrl: new URL(e.gif_path, sourceUrl).href,
    }));
    const categories = Array.isArray(json.categories)
      ? json.categories
      : [...new Set(exercises.map((e) => e.category))];
    const levels = json.difficulty_tiers && typeof json.difficulty_tiers === "object"
      ? Object.keys(json.difficulty_tiers)
      : [...new Set(exercises.map((e) => e.level))];

    const result = { sourceUrl, exercises, categories, levels };
    if (shared) memoryCache = result;
    return result;
  };

  const task = load();
  if (shared) {
    pending = task;
    void task.finally(() => { pending = null; });
  }
  return task;
}

export async function loadExercises(fetcher = fetch, sourceUrl = MASTER_EXERCISES_URL) {
  return (await loadExerciseData(fetcher, sourceUrl)).exercises;
}
