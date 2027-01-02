import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, PageHeader } from "@/components/ui";
import { ProfileAvatarButton } from "@/components/profile/ProfileAvatarButton";
import { getCompletedSessions } from "@/services/storage/sessionStorage";
import { getWeeklyReportSummary } from "@/features/reports/reportSelectors";
import { getUnifiedActiveDayKeys } from "@/features/workoutLibrary/activity";
import { formatSessionDate } from "@/utils/date";
import { goalDisplayLabel } from "@/utils/labels";

type ViewMode = "daily" | "weekly";

export function ReportsPage() {
  const [view, setView] = useState<ViewMode>("weekly");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(() => getWeeklyReportSummary([], new Date()));

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [sessions, activeDayKeys] = await Promise.all([
        getCompletedSessions(),
        getUnifiedActiveDayKeys(),
      ]);
      if (!mounted) return;
      setSummary(getWeeklyReportSummary(sessions, new Date(), activeDayKeys));
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const today = useMemo(() => new Date(), []);
  const todayLabel = today.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  const todayActive = summary.weekDays.find((d) => d.isToday)?.isActive ?? false;

  return (
    <main className="page-wrap pb-6">
      <PageHeader
        eyebrow="Progress Report"
        title="Your consistency"
        subtitle="Track your habit with simple, local-only workout history."
        rightSlot={<ProfileAvatarButton />}
      />

      <div className="mb-4 flex gap-2">
        <Link to="/home" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">Home</Link>
        <Link to="/personalized" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">My Workouts</Link>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-md bg-slate-100 p-1">
        {(["daily", "weekly"] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setView(mode)}
            className={`flex-1 rounded-[10px] px-3 py-2 text-sm font-medium transition-colors ${
              view === mode ? "bg-white text-ink shadow-sm" : "text-ink-muted"
            }`}
          >
            {mode === "daily" ? "Daily" : "Weekly"}
          </button>
        ))}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-headline text-lg font-700 text-ink">{summary.totalWorkouts}</p>
            <p className="text-xs text-ink-muted">Workouts</p>
          </div>
          <div>
            <p className="font-headline text-lg font-700 text-ink">{summary.totalMinutes}</p>
            <p className="text-xs text-ink-muted">Minutes</p>
          </div>
          <div>
            <p className="font-headline text-lg font-700 text-ink" data-testid="reports-streak">{summary.streakDays}</p>
            <p className="text-xs text-ink-muted">Day streak</p>
          </div>
        </div>
      </Card>

      {view === "weekly" ? (
        <Card className="mt-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-headline text-base font-700 text-ink">This week</p>
              <p className="mt-1 text-sm text-ink-muted">
                {summary.activeDaysCount} of {summary.activeDaysTarget} days active
              </p>
            </div>
            <span className="chip">{summary.consistencyPercent}%</span>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-2">
            {summary.weekDays.map((day) => (
              <div key={day.dateKey} className="text-center">
                <div
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-[11px] font-semibold ${
                    day.isActive
                      ? "border-teal bg-teal-soft text-teal-dark"
                      : day.isToday
                        ? "border-coral/50 bg-coral-soft text-coral-dark"
                        : "border-border bg-slate-50 text-ink-muted"
                  }`}
                  aria-label={`${day.dateKey} ${day.isActive ? "active" : "not active"}`}
                  title={day.dateKey}
                >
                  {day.isActive ? "✓" : ""}
                </div>
                <p className={`mt-1 text-[10px] ${day.isToday ? "font-semibold text-ink" : "text-ink-muted"}`}>{day.label}</p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs text-ink-muted">
            Consistency is based on completed workout days (Mon–Sun). No weight tracking or calorie promises.
          </p>
        </Card>
      ) : (
        <Card className="mt-4 p-4">
          <p className="font-headline text-base font-700 text-ink">Today</p>
          <p className="mt-1 text-sm text-ink-muted">{todayLabel}</p>
          <div className="mt-4 rounded-md bg-slate-50 p-3">
            <p className="text-sm text-ink">
              {todayActive ? "You completed a workout today. Nice consistency." : "No workout completed yet today."}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {todayActive ? "A short session still counts toward your habit." : "Even 15 minutes is enough to keep momentum."}
            </p>
          </div>
        </Card>
      )}

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-headline text-lg font-700 text-ink">Recent workouts</h2>
          <span className="text-xs text-ink-muted">Last 7 sessions</span>
        </div>

        {loading ? (
          <Card className="p-4"><p className="text-sm text-ink-muted">Loading history...</p></Card>
        ) : summary.recentSessions.length === 0 ? (
          <Card className="p-4">
            <p className="font-headline text-base font-700 text-ink">No workouts yet</p>
            <p className="mt-1 text-sm text-ink-muted">Finish your first session and your progress will show up here.</p>
            <Link to="/home" className="btn-primary mt-4 inline-flex">Start a Workout</Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {summary.recentSessions.map((session) => {
              const completedCount = session.exerciseProgress.filter((e) => e.status === "completed").length;
              const total = session.exerciseProgress.length;
              return (
                <Card key={session.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-headline text-base font-700 text-ink">{goalDisplayLabel(session.goal)}</p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {formatSessionDate(session.completedAt ?? session.startedAt)} · {session.durationMinutes} min
                      </p>
                    </div>
                    <span className="chip">{session.status === "completed" ? "Completed" : session.status}</span>
                  </div>
                  <p className="mt-3 text-xs text-ink-muted">
                    Exercises completed: {completedCount}/{total || "?"}
                    {session.effortRating ? ` · Effort: ${session.effortRating.replace("_", " ")}` : ""}
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link to="/home" className="btn-secondary">Back to Home</Link>
        <Link to="/onboarding" className="btn-secondary">Edit Setup</Link>
      </div>
    </main>
  );
}
