import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Card, PageHeader } from "@/components/ui";
import { BodyChart } from "@/features/workoutLibrary/BodyChart";
import { CompletionRing } from "@/features/workoutLibrary/CompletionRing";
import {
  loadMasterExerciseLibrary,
  resolveGifUrl,
  type MasterExerciseLibrary,
} from "@/features/workoutLibrary/masterExercises";
import {
  addGoal,
  emptyProgress,
  formatLocalDay,
  getBodyZoneImpacts,
  getCategoryProgress,
  getExerciseProgress,
  getGoalProgress,
  getStreakDays,
  loadLibraryProgress,
  removeGoal,
  saveLibraryProgress,
  togglePersonalized,
  type LibraryProgress,
} from "@/features/workoutLibrary/progressStore";
import { recommendWorkoutFromLibrary, type LibraryRecommendation } from "@/features/workoutLibrary/recommendWorkout";
import { getCompletedSessions } from "@/services/storage/sessionStorage";
import { getWorkoutHistory } from "@/utils/storage.js";

export function PersonalizedPage() {
  const navigate = useNavigate();
  const [library, setLibrary] = useState<MasterExerciseLibrary | null>(null);
  const [libError, setLibError] = useState<string | null>(null);
  const [progress, setProgress] = useState<LibraryProgress>(emptyProgress);
  const [sessionDays, setSessionDays] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("5");
  const [requestText, setRequestText] = useState("");
  const [recommending, setRecommending] = useState(false);
  const [recommendation, setRecommendation] = useState<LibraryRecommendation | null>(null);
  const [recError, setRecError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setProgress(loadLibraryProgress());
    void (async () => {
      const sessions = await getCompletedSessions();
      const days = new Set<string>();
      for (const s of sessions) {
        const d = new Date(s.completedAt ?? s.startedAt);
        if (!Number.isNaN(d.getTime())) days.add(formatLocalDay(d));
      }
      for (const entry of getWorkoutHistory()) {
        const d = new Date(entry.date);
        if (!Number.isNaN(d.getTime())) days.add(formatLocalDay(d));
      }
      if (mounted) setSessionDays([...days]);
    })();
    void loadMasterExerciseLibrary()
      .then((data) => { if (mounted) setLibrary(data); })
      .catch((e) => { if (mounted) setLibError(e instanceof Error ? e.message : "Could not load the exercise library."); });
    return () => { mounted = false; };
  }, []);

  function updateProgress(next: LibraryProgress) {
    setProgress(next);
    saveLibraryProgress(next);
  }

  const exercises = useMemo(() => library?.exercises ?? [], [library]);
  const categories = useMemo(() => library?.categories ?? [], [library]);
  const categoryProgress = useMemo(
    () => getCategoryProgress(progress, exercises, categories),
    [progress, exercises, categories],
  );
  const exerciseProgress = useMemo(
    () => new Map(getExerciseProgress(progress, exercises).map((p) => [p.exerciseId, p])),
    [progress, exercises],
  );
  const bodyImpacts = useMemo(() => getBodyZoneImpacts(progress, exercises), [progress, exercises]);
  const mergedProgress = useMemo(
    () => ({ ...progress, activeDays: [...new Set([...progress.activeDays, ...sessionDays])].sort() }),
    [progress, sessionDays],
  );
  const goals = useMemo(() => getGoalProgress(mergedProgress), [mergedProgress]);
  const streak = useMemo(() => getStreakDays(mergedProgress.activeDays), [mergedProgress.activeDays]);
  const personalizedExercises = useMemo(
    () => exercises.filter((ex) => progress.personalizedIds.includes(ex.id)),
    [exercises, progress.personalizedIds],
  );
  const shownExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) =>
      (selectedCategory === "ALL" || ex.category === selectedCategory) &&
      (!q || [ex.name, ex.category, ...(ex.focus_tags ?? [])].join(" ").toLowerCase().includes(q)),
    );
  }, [exercises, selectedCategory, search]);

  const weakestCategory = useMemo(
    () => [...categoryProgress].sort((a, b) => a.percent - b.percent)[0],
    [categoryProgress],
  );
  const suggestedWorkout = useMemo(() => {
    const targets = personalizedExercises.filter((ex) => !progress.completed.some((c) => c.exerciseId === ex.id));
    const fromWeak = exercises.filter((ex) => ex.category === weakestCategory?.category).slice(0, 4);
    const picked = [...targets, ...fromWeak, ...exercises].filter(
      (ex, i, arr) => arr.findIndex((e) => e.id === ex.id) === i,
    ).slice(0, 6);
    return picked;
  }, [personalizedExercises, progress.completed, weakestCategory, exercises]);

  function startLibraryWorkout(ids: string[], title: string) {
    if (!library || ids.length === 0) return;
    navigate(`/workout/library-${Date.now()}/session`, {
      state: { libraryExerciseIds: ids, libraryTitle: title, librarySourceUrl: library.sourceUrl },
    });
  }

  async function handleRecommend() {
    if (!library) return;
    setRecommending(true);
    setRecError(null);
    try {
      const rec = await recommendWorkoutFromLibrary(requestText, exercises, mergedProgress, categoryProgress);
      setRecommendation(rec);
    } catch (e) {
      setRecError(e instanceof Error ? e.message : "Could not generate a recommendation.");
    } finally {
      setRecommending(false);
    }
  }

  const lastSevenDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
      return { key: formatLocalDay(d), label: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2) };
    });
  }, []);
  const activeDaySet = useMemo(() => new Set([
    ...mergedProgress.activeDays,
    ...progress.completed.map((c) => formatLocalDay(new Date(c.completedAt))),
  ]), [mergedProgress, progress.completed]);

  return (
    <main className="page-wrap pb-8">
      <PageHeader
        eyebrow="Personal Progress"
        title="My Workouts"
        subtitle="Build your personalized library, track every category, and keep your streak alive."
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/home" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">Home</Link>
        <Link to="/reports" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">Reports</Link>
      </div>

      {libError ? <Card className="mt-4 p-4"><p className="text-sm text-coral-dark" role="alert">{libError}</p></Card> : null}

      {/* Streak */}
      <Card className="mt-4 p-4" data-testid="streak-card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">Daily streak</p>
            <p className="mt-1 font-headline text-3xl font-800 text-ink" data-testid="streak-days">{streak} {streak === 1 ? "day" : "days"}</p>
            <p className="mt-1 text-xs text-ink-muted">
              {streak > 0 ? "Come back tomorrow to keep it going!" : "Complete any exercise today to start your streak."}
            </p>
          </div>
          <span className="text-3xl" aria-hidden="true">🔥</span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2">
          {lastSevenDays.map((day) => (
            <div key={day.key} className="text-center">
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                  activeDaySet.has(day.key) ? "border-coral bg-coral text-white" : "border-border bg-slate-50 text-ink-muted"
                }`}
                title={day.key}
                data-testid="streak-day"
                data-active={activeDaySet.has(day.key)}
              >
                {activeDaySet.has(day.key) ? "✓" : ""}
              </div>
              <p className="mt-1 text-[10px] text-ink-muted">{day.label}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Goals + recommended workout */}
      <Card className="mt-4 p-4" data-testid="goals-card">
        <p className="font-headline text-lg font-700 text-ink">Goals &amp; Recommended Workout</p>
        <p className="mt-1 text-xs text-ink-muted">Set a goal anytime — we&apos;ll suggest what to do next based on your progress.</p>

        <div className="mt-3 space-y-2">
          {goals.map((goal) => (
            <div key={goal.id} className="flex items-center gap-3 rounded-md border border-border p-2" data-testid="goal-item">
              <CompletionRing percent={goal.percent} label={`${goal.title}: ${goal.current} of ${goal.target}`} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{goal.title}</p>
                <p className="text-xs text-ink-muted">{goal.current} / {goal.target} · {goal.met ? "Goal met!" : "Keep going"}</p>
              </div>
              <button
                type="button"
                onClick={() => updateProgress(removeGoal(progress, goal.id))}
                className="px-2 text-xs text-ink-muted underline"
                aria-label={`Remove goal ${goal.title}`}
              >
                Remove
              </button>
            </div>
          ))}
          {goals.length === 0 ? <p className="text-xs text-ink-muted">No goals yet. Add one below to get started.</p> : null}
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-xs font-medium text-ink-muted">
            <span>Goal</span>
            <input
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Complete 20 workouts"
              className="mt-1 min-h-[42px] w-full rounded-md border border-border px-2.5 text-sm text-ink"
              data-testid="goal-title-input"
            />
          </label>
          <label className="w-20 text-xs font-medium text-ink-muted">
            <span>Target</span>
            <input
              type="number"
              min={1}
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-md border border-border px-2 text-sm text-ink"
              data-testid="goal-target-input"
            />
          </label>
          <Button
            variant="secondary"
            className="min-h-[42px] px-4 py-2 text-sm"
            onClick={() => {
              updateProgress(addGoal(progress, goalTitle, Number(goalTarget) || 1));
              setGoalTitle("");
            }}
            data-testid="add-goal-button"
          >
            Set Goal
          </Button>
        </div>

        {suggestedWorkout.length > 0 ? (
          <div className="mt-4 rounded-md bg-[#FFF7F5] p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">Recommended for you right now</p>
            <p className="mt-1 text-xs leading-5 text-ink-muted">
              {weakestCategory
                ? `Your personalized picks plus ${weakestCategory.category} (${weakestCategory.percent}% complete) make a balanced next session.`
                : "A balanced starter session from your library."}
            </p>
            <p className="mt-2 text-xs font-medium text-ink">
              {suggestedWorkout.map((ex) => ex.name).join(" · ")}
            </p>
            <Button
              className="mt-3 min-h-[42px] py-2 text-sm"
              onClick={() => startLibraryWorkout(suggestedWorkout.map((e) => e.id), "Recommended for You")}
              data-testid="start-recommended-workout"
            >
              Start This Workout
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Body chart */}
      <Card className="mt-4 p-4">
        <p className="font-headline text-lg font-700 text-ink">Body Impact Chart</p>
        <p className="mt-1 text-xs text-ink-muted">See which parts of your body your workouts are developing.</p>
        <div className="mt-3">
          <BodyChart impacts={bodyImpacts} />
        </div>
      </Card>

      {/* Open-ended LLM recommendation */}
      <Card className="mt-4 p-4" data-testid="recommendation-card">
        <p className="font-headline text-lg font-700 text-ink">Ask for a Workout</p>
        <p className="mt-1 text-xs text-ink-muted">
          Tell us what you want in your own words — we&apos;ll recommend exercises from the library.
        </p>
        <textarea
          value={requestText}
          onChange={(e) => setRequestText(e.target.value)}
          rows={3}
          placeholder="e.g. I want to improve my basketball footwork and core balance without jumping..."
          className="mt-3 w-full rounded-md border border-border p-2.5 text-sm text-ink"
          data-testid="recommendation-input"
        />
        <Button
          className="mt-2 min-h-[42px] py-2 text-sm"
          disabled={!library || recommending}
          onClick={() => void handleRecommend()}
          data-testid="recommend-button"
        >
          {recommending ? "Thinking..." : "Recommend Workout"}
        </Button>
        {recError ? <p className="mt-2 text-xs text-coral-dark" role="alert">{recError}</p> : null}
        {recommendation ? (
          <div className="mt-3 rounded-md border border-border p-3" data-testid="recommendation-result">
            <p className="font-headline text-base font-700 text-ink">{recommendation.title}</p>
            <p className="mt-1 text-xs leading-5 text-ink-muted">{recommendation.rationale}</p>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {recommendation.exerciseIds.map((id) => {
                const ex = exercises.find((e) => e.id === id);
                if (!ex) return null;
                return (
                  <div key={id} className="w-24 shrink-0 rounded-md border border-border p-1">
                    <img
                      src={resolveGifUrl(ex.gif_path, library?.sourceUrl)}
                      alt={ex.name}
                      loading="lazy"
                      className="aspect-square w-full rounded object-contain"
                    />
                    <p className="mt-1 truncate text-[11px] font-medium text-ink" title={ex.name}>{ex.name}</p>
                  </div>
                );
              })}
            </div>
            <Button
              className="mt-3 min-h-[42px] py-2 text-sm"
              onClick={() => startLibraryWorkout(recommendation.exerciseIds, recommendation.title)}
            >
              Start Recommended Workout
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Category completion circles */}
      <Card className="mt-4 p-4" data-testid="category-progress-card">
        <div className="flex items-center justify-between gap-2">
          <p className="font-headline text-lg font-700 text-ink">Category Completion</p>
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className="text-xs text-ink-muted underline"
          >
            Show all
          </button>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Adding an exercise to your personalized list counts toward its category circle.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {categoryProgress.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => setSelectedCategory(selectedCategory === cat.category ? "ALL" : cat.category)}
              className={`flex items-center gap-2 rounded-md border p-2 text-left ${
                selectedCategory === cat.category ? "border-coral bg-[#FFF7F5]" : "border-border bg-white"
              }`}
              data-testid="category-ring"
              data-category={cat.category}
            >
              <CompletionRing percent={cat.percent} size={40} label={`${cat.category}: ${cat.percent}%`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink" title={cat.category}>{cat.category}</p>
                <p className="text-[10px] text-ink-muted">{cat.completedIds.length}/{cat.total} done</p>
                {cat.personalizedCount > 0 ? <p className="text-[10px] text-teal-dark">★ {cat.personalizedCount} personalized</p> : null}
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Personalized exercises */}
      <Card className="mt-4 p-4" data-testid="personalized-section">
        <p className="font-headline text-lg font-700 text-ink">Personalized Exercises</p>
        <p className="mt-1 text-xs text-ink-muted">
          Your saved favorites. Each circle shows completion, and every pick also lights up its category and body chart.
        </p>
        {personalizedExercises.length > 0 ? (
          <div className="mt-3 space-y-2">
            {personalizedExercises.map((ex) => (
              <div key={ex.id} className="flex items-center gap-3 rounded-md border border-border p-2" data-testid="personalized-exercise">
                <img
                  src={resolveGifUrl(ex.gif_path, library?.sourceUrl)}
                  alt={ex.name}
                  className="h-14 w-14 shrink-0 rounded bg-[#FFF7F5] object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{ex.name}</p>
                  <p className="truncate text-[11px] text-ink-muted">{ex.category} · {ex.level}</p>
                </div>
                <CompletionRing
                  percent={exerciseProgress.get(ex.id)?.percent ?? 0}
                  size={40}
                  label={`${ex.name}: ${exerciseProgress.get(ex.id)?.percent ?? 0}%`}
                  testId="exercise-ring"
                />
                <button
                  type="button"
                  onClick={() => updateProgress(togglePersonalized(progress, ex.id))}
                  className="text-xs text-coral-dark underline"
                  aria-label={`Remove ${ex.name} from personalized exercises`}
                >
                  Remove
                </button>
              </div>
            ))}
            <Button
              variant="secondary"
              className="mt-2 min-h-[42px] py-2 text-sm"
              onClick={() => startLibraryWorkout(personalizedExercises.map((e) => e.id), "My Personalized Workout")}
              data-testid="start-personalized-workout"
            >
              Start Personalized Workout
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-xs text-ink-muted">No personalized exercises yet — add any from the library below.</p>
        )}
      </Card>

      {/* Full library with add/remove + completion rings */}
      <Card className="mt-4 p-4" data-testid="library-picker">
        <p className="font-headline text-lg font-700 text-ink">Exercise Library</p>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises or tags..."
          className="mt-3 min-h-[42px] w-full rounded-md border border-border px-2.5 text-sm text-ink"
          data-testid="library-search"
        />
        <p className="mt-2 text-xs text-ink-muted">{shownExercises.length} exercises · category: {selectedCategory}</p>
        <div className="mt-3 space-y-2">
          {shownExercises.map((ex) => {
            const saved = progress.personalizedIds.includes(ex.id);
            const pct = exerciseProgress.get(ex.id)?.percent ?? 0;
            return (
              <div key={ex.id} className="flex items-center gap-2 rounded-md border border-border p-2" data-testid="library-exercise-row">
                <img
                  src={resolveGifUrl(ex.gif_path, library?.sourceUrl)}
                  alt={ex.name}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded bg-[#FFF7F5] object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink">{ex.name}</p>
                  <p className="truncate text-[10px] text-ink-muted">{ex.category} · {ex.level}</p>
                </div>
                <CompletionRing percent={pct} size={36} label={`${ex.name}: ${pct}%`} testId="exercise-ring" />
                <button
                  type="button"
                  onClick={() => updateProgress(togglePersonalized(progress, ex.id))}
                  aria-pressed={saved}
                  aria-label={saved ? `Remove ${ex.name} from personalized exercises` : `Add ${ex.name} to personalized exercises`}
                  className={`min-h-[36px] rounded-md border px-2 text-xs font-semibold ${
                    saved ? "border-teal bg-teal-soft text-teal-dark" : "border-border bg-white text-ink"
                  }`}
                  data-testid="toggle-personalized"
                >
                  {saved ? "★ Saved" : "+ Add"}
                </button>
              </div>
            );
          })}
        </div>
      </Card>
    </main>
  );
}
