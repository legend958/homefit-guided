import type { MasterExercise } from "./masterExercises";
import type { CategoryProgress, LibraryProgress } from "./progressStore";

export interface LibraryRecommendation {
  title: string;
  rationale: string;
  exerciseIds: string[];
  mode: "llm" | "local";
}

function compactCatalog(exercises: MasterExercise[]): string {
  return exercises
    .map((e) => `${e.id}|${e.name}|${e.category}|${e.level}|${e.mode}:${e.target_value}${e.unit ?? ""}|tags:${(e.focus_tags ?? []).join(",")}`)
    .join("\n");
}

export function buildRecommendationPrompt(
  request: string,
  exercises: MasterExercise[],
  progress: LibraryProgress,
  categories: CategoryProgress[],
): string {
  const weakest = [...categories].sort((a, b) => a.percent - b.percent).slice(0, 5);
  return [
    "You are a supportive beginner home fitness coach. Recommend a safe, equipment-free workout from the exercise library below.",
    `User's open-ended request: ${request.trim()}`,
    "Rules: choose only exercise IDs that exist in the library; keep it low-impact, indoor, no equipment, no running, no partner drills.",
    "Prefer exercises matching the user's request, their personalized exercises, and categories with lower completion rates to motivate well-rounded progress.",
    `Personalized IDs: ${progress.personalizedIds.join(", ") || "(none)"}`,
    `Least-completed categories: ${weakest.map((c) => `${c.category} (${c.percent}%)`).join("; ")}`,
    "Return JSON only: {\"title\": string, \"rationale\": 1-2 encouraging sentences, \"exerciseIds\": string[] of 3-8 library IDs}.",
    "LIBRARY (id|name|category|level|mode:target|tags):",
    compactCatalog(exercises),
  ].join("\n");
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("Model response was not valid JSON.");
  }
}

/** Deterministic fallback so recommendations still work offline / without a Groq key. */
export function recommendLocally(
  request: string,
  exercises: MasterExercise[],
  progress: LibraryProgress,
  categories: CategoryProgress[],
): LibraryRecommendation {
  const query = request.toLowerCase();
  const personalized = new Set(progress.personalizedIds);
  const completed = new Set(progress.completed.map((c) => c.exerciseId));
  const weakCategories = new Set([...categories].sort((a, b) => a.percent - b.percent).slice(0, 3).map((c) => c.category));

  const score = (ex: MasterExercise): number => {
    let points = 0;
    const haystack = [ex.name, ex.category, ...(ex.focus_tags ?? [])].join(" ").toLowerCase();
    for (const word of query.split(/[^a-z0-9]+/i).filter((w) => w.length > 2)) {
      if (haystack.includes(word)) points += 5;
    }
    if (personalized.has(ex.id)) points += 4;
    if (weakCategories.has(ex.category)) points += 3;
    if (!completed.has(ex.id)) points += 2;
    if (ex.level === "Easy") points += 1;
    return points;
  };

  const ranked = [...exercises].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  const chosen: MasterExercise[] = [];
  const usedCategories = new Set<string>();
  for (const ex of ranked) {
    if (chosen.length >= 6) break;
    if (usedCategories.has(ex.category) && chosen.length < 4) continue;
    chosen.push(ex);
    usedCategories.add(ex.category);
  }
  if (chosen.length === 0) chosen.push(...exercises.slice(0, 4));

  return {
    title: `Suggested workout for: ${request.trim() || "your goals"}`,
    rationale:
      "Built from your library with an emphasis on your personalized moves and categories that still need love. Every pick is equipment-free and beginner friendly.",
    exerciseIds: chosen.map((e) => e.id),
    mode: "local",
  };
}

export async function recommendWorkoutFromLibrary(
  request: string,
  exercises: MasterExercise[],
  progress: LibraryProgress,
  categories: CategoryProgress[],
  options?: { fetcher?: typeof fetch; signal?: AbortSignal },
): Promise<LibraryRecommendation> {
  const fallback = () => recommendLocally(request, exercises, progress, categories);
  const fetcher = options?.fetcher ?? fetch;
  const model = import.meta.env.VITE_GROQ_MODEL || "llama-3.1-8b-instant";
  try {
    const response = await fetcher("/api/groq/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You recommend safe beginner home workouts from a provided exercise library. Return JSON only." },
          { role: "user", content: buildRecommendationPrompt(request, exercises, progress, categories) },
        ],
      }),
      signal: options?.signal,
    });
    if (!response.ok) return fallback();
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return fallback();
    const parsed = extractJsonObject(content) as Record<string, unknown>;
    const validIds = new Set(exercises.map((e) => e.id));
    const exerciseIds = Array.isArray(parsed.exerciseIds)
      ? parsed.exerciseIds.filter((id): id is string => typeof id === "string" && validIds.has(id)).slice(0, 8)
      : [];
    if (exerciseIds.length === 0) return fallback();
    return {
      title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : "Your Recommended Workout",
      rationale: typeof parsed.rationale === "string" && parsed.rationale.trim() ? parsed.rationale.trim() : "Chosen from the library to fit your request.",
      exerciseIds,
      mode: "llm",
    };
  } catch {
    return fallback();
  }
}
