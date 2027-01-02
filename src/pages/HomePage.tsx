import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui";
import { WorkoutArtGrid } from "@/components/exercise/WorkoutArtHero";
import { ProfileAvatarButton } from "@/components/profile/ProfileAvatarButton";
import { getOrCreateTodayPlan, type PlanResult } from "@/features/plan/planService";
import { getUserPreferences, saveUserPreferences } from "@/services/storage/preferencesStorage";
import { getActiveSessionSnapshot, getCompletedSessions } from "@/services/storage/sessionStorage";
import { getWeeklyReportSummary } from "@/features/reports/reportSelectors";
import { getUnifiedActiveDayKeys } from "@/features/workoutLibrary/activity";
import { LevelFilter } from "@/features/workoutLibrary/LevelFilter";
import { getInitialLevel, type SelectedLevel } from "@/features/workoutLibrary/levelOptions";
import { loadExercises, MASTER_EXERCISES_URL } from "@/features/workoutLibrary/data.js";
import { buildSmartSession } from "@/features/workoutLibrary/sessionBuilder.js";
import type { BasketballStyle, MartialArtsStyle, UserPreferences, WorkoutPlan } from "@/domain/types";
import { goalDisplayLabel, goalLabel, martialArtsStyleLabel } from "@/utils/labels";

type NavState = { planId?: string; notice?: string | null } | null;

export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as NavState) ?? null;
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenLoading, setRegenLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(navState?.notice ?? null);
  const [weekly, setWeekly] = useState(() => getWeeklyReportSummary([], new Date()));
  const [resumablePlanId, setResumablePlanId] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<SelectedLevel>(getInitialLevel);
  const [skipWarmUp, setSkipWarmUp] = useState(false);
  const [skipCoolDown, setSkipCoolDown] = useState(false);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const p = await getUserPreferences();
      if (!mounted) return;
      if (!p) {
        navigate("/onboarding", { replace: true });
        return;
      }
      setPrefs(p);
      try {
        const [result, sessions, activeDayKeys, snapshot] = await Promise.all([
          getOrCreateTodayPlan({
            goal: p.goal,
            durationMinutes: p.durationMinutes,
            martialArtsStyle: p.martialArtsStyle,
            basketballStyle: p.basketballStyle,
          }),
          getCompletedSessions(),
          getUnifiedActiveDayKeys(),
          getActiveSessionSnapshot().catch(() => null),
        ]);
        if (!mounted) return;
        setPlan(result.plan);
        setWeekly(getWeeklyReportSummary(sessions, new Date(), activeDayKeys));
        if (snapshot && snapshot.state.status !== "idle" && snapshot.state.status !== "completed") {
          setResumablePlanId(snapshot.planId);
        }
        if (result.notice) setNotice(result.notice);
      } catch (e) {
        if (!mounted) return;
        setNotice(e instanceof Error ? e.message : "Could not load today's plan.");
        const [sessions, activeDayKeys] = await Promise.all([
          getCompletedSessions().catch(() => []),
          getUnifiedActiveDayKeys(),
        ]);
        if (mounted) setWeekly(getWeeklyReportSummary(sessions, new Date(), activeDayKeys));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const categories = useMemo(
    () => [
      { name: "Fat loss", desc: "Steady burn", goal: "fat_loss" as const },
      { name: "Strength", desc: "Build control", goal: "strength" as const },
      { name: "Stamina", desc: "Keep moving", goal: "stamina" as const },
      { name: "Endurance", desc: "Go longer", goal: "endurance" as const },
      { name: "Martial arts basics", desc: "Boxing / Muay Thai", goal: "martial_arts_basics" as const },
      { name: "Basketball workout", desc: "Footwork · First step · Braking", goal: "basketball_workout" as const },
    ],
    [],
  );

  async function handleNewVariation() {
    if (!prefs) return;
    setRegenLoading(true);
    setNotice(null);
    try {
      const result: PlanResult = await getOrCreateTodayPlan({
        goal: prefs.goal,
        durationMinutes: prefs.durationMinutes,
        martialArtsStyle: prefs.martialArtsStyle,
        basketballStyle: prefs.basketballStyle,
        forceNewVariation: true,
      });
      setPlan(result.plan);
      setNotice(result.notice ?? "New variation ready.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not generate a new variation.");
    } finally {
      setRegenLoading(false);
    }
  }

  async function handleCategorySelect(goal: UserPreferences["goal"]) {
    if (!prefs) return;
    setLoading(true);
    setNotice(null);
    try {
      const martialArtsStyle: MartialArtsStyle | undefined =
        goal === "martial_arts_basics" ? (prefs.martialArtsStyle ?? "boxing") : undefined;
      const basketballStyle: BasketballStyle | undefined =
        goal === "basketball_workout" ? (prefs.basketballStyle ?? "basketball_fundamentals") : undefined;
      const next = { ...prefs, goal, martialArtsStyle, basketballStyle, lastSelectedAt: new Date().toISOString() };
      await saveUserPreferences({
        goal: next.goal,
        durationMinutes: next.durationMinutes,
        martialArtsStyle: next.martialArtsStyle,
        basketballStyle: next.basketballStyle,
      });
      setPrefs(next);
      const result = await getOrCreateTodayPlan({
        goal: next.goal,
        durationMinutes: next.durationMinutes,
        martialArtsStyle: next.martialArtsStyle,
        basketballStyle: next.basketballStyle,
      });
      setPlan(result.plan);
      if (result.notice) setNotice(result.notice);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not update your plan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStartCategory(goal: UserPreferences["goal"]) {
    try {
      const exercises = await loadExercises();
      const libCategory =
        goal === "fat_loss" ? "Weight Loss & Cardio"
          : goal === "strength" ? "Strength"
            : goal === "stamina" || goal === "endurance" ? "Endurance & Core"
              : goal === "martial_arts_basics"
                ? prefs?.martialArtsStyle === "muay_thai" ? "Muay Thai" : "Boxing"
                : "Basketball - Footwork";
      const level = selectedLevel === "All" ? getInitialLevel() : selectedLevel;
      const picked = buildSmartSession(exercises, { category: libCategory, level, skipWarmUp, skipCoolDown });
      if (picked.length > 0) {
        navigate(`/workout/library-${Date.now()}/session`, {
          state: {
            libraryExerciseIds: picked.map((e) => e.id),
            libraryTitle: `${libCategory} • ${level}`,
            librarySourceUrl: MASTER_EXERCISES_URL,
          },
        });
        return;
      }
    } catch {
      // Offline or unavailable library: fall back to the generated goal plan.
    }
    await handleCategorySelect(goal);
  }

  const planStyleLabel =
    plan?.goal === "martial_arts_basics"
      ? martialArtsStyleLabel(plan.martialArtsStyle ?? prefs?.martialArtsStyle)
      : "";

  return (
    <main className="page-wrap">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-700 leading-[34px] tracking-[-0.5px] text-ink">
            Ready to move?
          </h1>
          <p className="mt-1 text-sm text-ink-muted">Your no-equipment plan for today.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/onboarding" className="chip max-w-[45%] text-center" aria-label="Edit goal and duration">
            {prefs ? `Goal: ${goalDisplayLabel(prefs.goal, prefs.martialArtsStyle)}` : "Set goal"}
          </Link>
          <ProfileAvatarButton />
        </div>
      </header>

      {notice ? (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
          {notice}
        </div>
      ) : null}

      {resumablePlanId ? (
        <div className="surface-card mb-4 flex items-center justify-between gap-3 p-4" role="status">
          <div>
            <p className="font-headline text-sm font-700 text-ink">Workout in progress</p>
            <p className="text-xs text-ink-muted">Pick up where you left off.</p>
          </div>
          <button
            type="button"
            className="btn-primary min-h-[48px] w-auto px-4 py-2 text-sm"
            onClick={() => navigate(`/workout/${resumablePlanId}/session`)}
          >
            Resume
          </button>
        </div>
      ) : null}

      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-headline text-sm font-600 text-coral-dark">Today&apos;s Plan</p>
            <h2 className="mt-1 font-headline text-[22px] font-700 leading-7 tracking-[-0.3px] text-ink">
              {loading ? "Loading your plan..." : plan?.title ?? "Your workout plan"}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {plan
                ? `${plan.estimatedDurationMinutes} min • Beginner • No equipment`
                : prefs
                  ? `${prefs.durationMinutes} min • Beginner • No equipment`
                  : "15-30 min • No equipment"}
            </p>
          </div>
          <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal-dark">
            {plan?.source === "fallback" ? "Offline" : "Ready"}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="chip">{prefs ? goalLabel(prefs.goal) : "Goal"}</span>
          {planStyleLabel ? <span className="chip">{planStyleLabel}</span> : null}
          <span className="chip">Small space</span>
          <span className="chip">{plan ? `${plan.exercises.length} exercises` : "Guided"}</span>
          {plan?.goal === "martial_arts_basics" ? <span className="chip">No contact</span> : null}
          {plan?.goal === "basketball_workout" ? <span className="chip">No ball needed</span> : null}
        </div>

        {plan && !loading ? <WorkoutArtGrid plan={plan} /> : null}

        <p className="mt-4 text-sm leading-5 text-ink-muted">
          {plan?.goal === "basketball_workout"
            ? "Home basketball workout with no equipment: footwork and balance, strength training, Acceleration (first step), and Deceleration (braking & re-acceleration). Reuse this plan or generate a new variation."
            : plan?.goal === "martial_arts_basics"
              ? "No-contact shadow practice focused on basics, balance, and control. Reuse this plan or generate a new variation."
              : plan
              ? "Built for your goal and schedule. Reuse this plan anytime, or generate a new variation when you want something fresh."
              : "We'll prepare a plan based on your goal and duration."}
        </p>

        <div className="mt-5 space-y-3">
          <button
            className="btn-primary"
            disabled={!plan || loading}
            onClick={() => plan && navigate(`/workout/${plan.id}`)}
          >
            {loading ? "Preparing..." : "Start Workout"}
          </button>
          <button
            className="btn-secondary w-full"
            disabled={loading || regenLoading || !prefs}
            onClick={() => void handleNewVariation()}
          >
            {regenLoading ? "Generating new variation..." : "Generate New Variation"}
          </button>
        </div>
      </Card>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between"><h3 className="font-headline text-lg font-700 text-ink">Categories</h3>
          <span className="text-xs text-ink-muted">Small-space friendly</span>
        </div>
        <LevelFilter value={selectedLevel} onChange={setSelectedLevel} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: "Skip Warm Up", active: skipWarmUp, toggle: () => setSkipWarmUp((v) => !v) },
            { label: "Skip Cool Down", active: skipCoolDown, toggle: () => setSkipCoolDown((v) => !v) },
          ].map((pill) => (
            <button
              key={pill.label}
              type="button"
              aria-pressed={pill.active}
              onClick={pill.toggle}
              className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                pill.active ? "border-teal bg-teal-soft text-ink" : "border-border bg-white text-ink-muted"
              }`}
              data-testid={pill.label.toLowerCase().replace(/\s+/g, "-")}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {categories.map((item) => (
            <button
              key={item.name}
              type="button"
              className="surface-card block p-4 text-left transition-colors duration-150 hover:border-coral/40"
              onClick={() => void handleStartCategory(item.goal)}
            >
              <p className="font-headline text-base font-700 text-ink">{item.name}</p>
              <p className="mt-1 text-sm text-ink-muted">{item.desc}</p>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">Tap a category to switch your goal and refresh today&apos;s plan.</p>
      </section>

      <section className="surface-card mt-6 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-headline text-sm font-600 text-ink">This Week</p>
            <p className="mt-1 text-sm text-ink-muted">{weekly.activeDaysCount} of {weekly.activeDaysTarget} days active</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/reports" className="btn-secondary min-h-[48px] px-4 py-2 text-sm">
              View Report
            </Link>
            <Link to="/personalized" className="btn-secondary min-h-[48px] px-4 py-2 text-sm" data-testid="my-workouts-link">
              My Workouts
            </Link>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2">
          {weekly.weekDays.map((day) => (
            <div key={day.dateKey} className="text-center">
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-[10px] font-semibold ${
                  day.isActive
                    ? "border-teal bg-teal-soft text-teal-dark"
                    : "border-border bg-slate-50 text-ink-muted"
                }`}
                title={day.dateKey}
                aria-label={`${day.dateKey} ${day.isActive ? "active" : "not active"}`}
              >
                {day.isActive ? "✓" : ""}
              </div>
              <p className="mt-1 text-[10px] text-ink-muted">{day.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          {weekly.totalWorkouts > 0 ? `${weekly.streakDays}-day streak · ${weekly.totalMinutes} min this week` : "Complete a workout to start your weekly streak."}
        </p>
      </section>
    </main>
  );
}

