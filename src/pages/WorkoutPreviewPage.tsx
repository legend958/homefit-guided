import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card, Button, PageHeader, BottomActionBar } from "@/components/ui";
import { WorkoutArtHero } from "@/components/exercise/WorkoutArtHero";
import { ExerciseGifThumbnail } from "@/components/exercise/ExerciseAnimation";
import { resolveExerciseMedia } from "@/content/exerciseMedia";
import { getPlanById } from "@/features/plan/planService";
import { getTodayPlan } from "@/services/storage/planCacheStorage";
import { formatDateKey } from "@/utils/date";
import { goalLabel, martialArtsStyleLabel } from "@/utils/labels";
import type { WorkoutPlan } from "@/domain/types";

export function WorkoutPreviewPage() {
  const { planId = "" } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const byId = planId ? await getPlanById(planId) : null;
      const resolved = byId ?? (await getTodayPlan(formatDateKey()));
      if (!mounted) return;
      setPlan(resolved);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [planId]);

  const title = useMemo(() => plan?.title ?? "Workout Preview", [plan]);

  if (loading) {
    return (
      <main className="page-wrap">
        <PageHeader eyebrow="Workout Preview" title="Loading plan..." subtitle="Getting your workout ready." />
      </main>
    );
  }

  if (!plan) {
    return (
      <main className="page-wrap">
        <PageHeader eyebrow="Workout Preview" title="Plan not found" subtitle="Build a plan first so we can guide your session." />
        <Button onClick={() => navigate("/onboarding")}>Build My Plan</Button>
      </main>
    );
  }

  return (
    <main className="page-wrap pb-28">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/home" className="btn-secondary min-h-[48px] px-4 py-2 text-sm">Back</Link>
        <div className="flex flex-wrap justify-end gap-2" aria-label="Plan tags">
          <span className="chip">{goalLabel(plan.goal)}</span>
          {plan.martialArtsStyle ? <span className="chip">{martialArtsStyleLabel(plan.martialArtsStyle)}</span> : null}
        </div>
      </div>

      <PageHeader
        eyebrow="Workout Preview"
        title={title}
        subtitle={plan.goal === "basketball_workout"
          ? "No equipment • Small space • Home basketball skills & conditioning"
          : plan.goal === "martial_arts_basics"
            ? "No equipment • Small space • No-contact shadow practice"
            : "No equipment • Small space • Beginner-friendly pace"}
      />

      <WorkoutArtHero plan={plan} maxItems={6} />

      <Card className="mt-4 p-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="font-headline text-lg font-700 text-ink">{plan.estimatedDurationMinutes}</p>
            <p className="text-xs text-ink-muted">Minutes</p>
          </div>
          <div>
            <p className="font-headline text-lg font-700 text-ink">{plan.exercises.length}</p>
            <p className="text-xs text-ink-muted">Exercises</p>
          </div>
          <div>
            <p className="font-headline text-lg font-700 text-ink">{plan.restBetweenExercisesSec}s</p>
            <p className="text-xs text-ink-muted">Rest</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          {plan.rounds} round{plan.rounds > 1 ? "s" : ""} • {plan.equipment === "none" ? "No equipment" : plan.equipment}
          {plan.goal === "martial_arts_basics" ? " • No contact" : ""}
        </p>
      </Card>

      <section className="mt-6" aria-labelledby="exercise-list-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="exercise-list-heading" className="font-headline text-lg font-700 text-ink">Exercises</h2>
          <span className="text-xs text-ink-muted">In order</span>
        </div>
        <div className="space-y-3">
          {plan.exercises.map((ex) => {
            const media = resolveExerciseMedia({
              exerciseId: ex.exerciseId,
              name: ex.name,
              bodyArea: ex.bodyArea,
              cues: ex.cues,
              goal: plan.goal,
              martialArtsStyle: plan.martialArtsStyle,
              basketballStyle: plan.basketballStyle,
            });
            return (
              <Card key={`${plan.id}-${ex.order}`} className="p-4" data-exercise-slug={media.slug}>
                <div className="flex items-start gap-3">
                  <ExerciseGifThumbnail
                    exercise={{ exerciseId: ex.exerciseId, name: ex.name, bodyArea: ex.bodyArea, cues: ex.cues }}
                    className="h-24 w-[118px] shrink-0 rounded-md border border-border bg-[#FFF7F5] object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-headline text-base font-700 leading-6 text-ink">{ex.name}</p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink">
                        {ex.workType === "timed" ? `${ex.workSeconds}s` : `${ex.reps} reps`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      #{ex.order} • {ex.bodyArea}
                    </p>
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {ex.cues.slice(0, 2).map((cue) => (
                    <li key={cue} className="flex gap-2 text-xs leading-5 text-ink-muted">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 rounded-md bg-teal-soft px-2.5 py-2 text-xs font-medium leading-4 text-teal-dark">
                  Focus: {media.focusCue}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      <BottomActionBar>
        <Button onClick={() => navigate(`/workout/${plan.id}/session`)}>Begin Session</Button>
        <p className="mt-3 text-center text-xs text-ink-muted">Timer, cues, and rest guidance are included in the session.</p>
      </BottomActionBar>
    </main>
  );
}

