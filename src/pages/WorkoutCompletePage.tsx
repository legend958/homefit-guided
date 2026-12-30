import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Card, PageHeader } from "@/components/ui";
import { getPlanById } from "@/features/plan/planService";
import { getTodayPlan } from "@/services/storage/planCacheStorage";
import {
  clearActiveSessionSnapshot,
  getCompletedSessions,
  getSessionSummary,
  saveCompletedSession,
  buildSessionRecordFromState,
} from "@/services/storage/sessionStorage";
import type { EffortRating, SessionRecord, WorkoutPlan } from "@/domain/types";
import type { SessionState } from "@/features/session/sessionTypes";
import { formatSeconds } from "@/features/session/sessionSelectors";
import { formatDateKey } from "@/utils/date";
import { goalDisplayLabel } from "@/utils/labels";
import { addHistoryEntry, clearActiveSession } from "@/utils/storage.js";

type LocationState = { planId?: string; sessionState?: SessionState; recordId?: string } | null;

const EFFORTS: { value: EffortRating; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "just_right", label: "Just right" },
  { value: "hard", label: "Hard" },
];

function makeRecordId(planId: string, startedAtMs: number | null | undefined) {
  return `session_${planId}_${startedAtMs ?? "unknown"}`;
}

export function WorkoutCompletePage() {
  const { planId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as LocationState) ?? null;
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [sessionState, setSessionState] = useState<SessionState | null>(navState?.sessionState ?? null);
  const [record, setRecord] = useState<SessionRecord | null>(null);
  const [saving, setSaving] = useState(true);
  const [selectedEffort, setSelectedEffort] = useState<EffortRating | undefined>(undefined);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const resolvedPlan =
        (planId ? await getPlanById(planId) : null) ?? (navState?.planId ? await getPlanById(navState.planId) : null) ?? (await getTodayPlan(formatDateKey()));
      if (!mounted) return;
      setPlan(resolvedPlan);

      // If we have a session state from navigation, persist a completed record (idempotent).
      if (navState?.sessionState && resolvedPlan) {
        const startedAtMs = navState.sessionState.startedAtMs;
        const id = makeRecordId(resolvedPlan.id, startedAtMs);
        const base = buildSessionRecordFromState({
          state: navState.sessionState,
          plan: resolvedPlan,
          status: "completed",
          nowMs: navState.sessionState.completedAtMs ?? Date.now(),
        });
        const toSave: SessionRecord = { ...base, id };
        await saveCompletedSession(toSave);
        await clearActiveSessionSnapshot();
        recordHistory(resolvedPlan, navState.sessionState, toSave.id, toSave.effortRating ?? null);
        clearActiveSession();
        if (!mounted) return;
        setRecord(toSave);
        setSessionState(navState.sessionState);
        setSaving(false);
        return;
      }

      // Refresh/direct entry fallback: show latest completed session for this plan.
      const sessions = await getCompletedSessions();
      const match = sessions.find((s) => (planId ? s.planId === planId : true)) ?? sessions[0] ?? null;
      if (!mounted) return;
      setRecord(match);
      setSelectedEffort(match?.effortRating);
      setSaving(false);
    })();
    return () => {
      mounted = false;
    };
  }, [planId, navState?.planId, navState?.sessionState]);

  function recordHistory(plan: WorkoutPlan, session: SessionState, id: string, effort: string | null) {
    addHistoryEntry({
      id,
      date: (session.completedAtMs ? new Date(session.completedAtMs) : new Date()).toISOString().slice(0, 10),
      category: goalDisplayLabel(plan.goal, plan.martialArtsStyle, plan.basketballStyle),
      workoutTitle: plan.title,
      durationMin: plan.durationMinutes,
      exercisesCompleted: getSessionSummary(session, plan).completedCount,
      totalExercises: plan.exercises.length,
      effort,
    });
  }

  const summary = useMemo(() => {
    if (sessionState && plan) return getSessionSummary(sessionState, plan, sessionState.completedAtMs ?? Date.now());
    if (record) {
      const completedCount = record.exerciseProgress.filter((e) => e.status === "completed").length;
      const totalCount = record.exerciseProgress.length;
      const elapsedSeconds =
        record.startedAt && record.completedAt
          ? Math.max(0, Math.floor((new Date(record.completedAt).getTime() - new Date(record.startedAt).getTime()) / 1000))
          : 0;
      return { completedCount, totalCount, elapsedSeconds };
    }
    return { completedCount: 0, totalCount: 0, elapsedSeconds: 0 };
  }, [sessionState, plan, record]);

  async function handleEffort(rating: EffortRating) {
    setSelectedEffort(rating);
    const target = record;
    if (!target) return;
    const updated: SessionRecord = { ...target, effortRating: rating };
    await saveCompletedSession(updated);
    if (plan && sessionState) recordHistory(plan, sessionState, updated.id, rating);
    setRecord(updated);
  }

  const title = plan ? "Workout Complete!" : "Workout saved";
  const subtitle = plan
    ? `${goalDisplayLabel(plan.goal, plan.martialArtsStyle, plan.basketballStyle)} · ${plan.durationMinutes} min plan`
    : "Nice work showing up today.";

  return (
    <main className="page-wrap pb-6">
      <PageHeader eyebrow="Workout Complete" title={title} subtitle={subtitle} />

      <Card className="p-5">
        <p className="text-sm text-ink-muted" aria-live="polite">{saving ? "Saving your session..." : "Session saved on this device."}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-md bg-slate-50 p-3">
            <p className="text-xs text-ink-muted">Duration</p>
            <p className="mt-1 font-headline text-lg font-700 text-ink">{formatSeconds(summary.elapsedSeconds)}</p>
          </div>
          <div className="rounded-md bg-slate-50 p-3">
            <p className="text-xs text-ink-muted">Exercises</p>
            <p className="mt-1 font-headline text-lg font-700 text-ink">
              {summary.completedCount} / {summary.totalCount || "—"}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-sm font-medium text-ink" id="effort-label">How did that feel? (optional)</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-labelledby="effort-label">
            {EFFORTS.map((effort) => (
              <button
                key={effort.value}
                type="button"
                onClick={() => void handleEffort(effort.value)}
                className={`chip ${selectedEffort === effort.value ? "border-coral bg-coral-soft text-coral-dark" : ""}`}
                disabled={!record}
                aria-pressed={selectedEffort === effort.value}
              >
                {effort.label}
              </button>
            ))}
          </div>
          {!record && !saving ? <p className="mt-2 text-xs text-ink-muted">No completed session found for this link.</p> : null}
        </div>
      </Card>

      <div className="mt-6 grid gap-3">
        <Button onClick={() => navigate("/reports")}>View Weekly Report</Button>
        <Button variant="secondary" onClick={() => navigate("/home")}>Back to Home</Button>
      </div>

      <p className="mt-4 text-center text-xs text-ink-muted">Your progress is stored locally on this device.</p>
    </main>
  );
}
