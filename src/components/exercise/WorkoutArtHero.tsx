import { useEffect, useMemo, useState } from "react";
import type { WorkoutPlan } from "@/domain/types";
import { getWorkoutMontageItems, resolveExerciseMedia } from "@/content/exerciseMedia";
import { Card } from "@/components/ui";
import { ExerciseAnimation } from "./ExerciseAnimation";

export interface WorkoutArtHeroProps {
  plan: WorkoutPlan;
  maxItems?: number;
  autoCycleMs?: number;
  className?: string;
}

export function WorkoutArtHero({ plan, maxItems = 4, autoCycleMs = 5200, className }: WorkoutArtHeroProps) {
  const items = useMemo(
    () => getWorkoutMontageItems(plan, maxItems),
    [plan, maxItems],
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [cycleNonce, setCycleNonce] = useState(0);

  const safeIdx = items.length > 0 ? activeIdx % items.length : 0;

  useEffect(() => {
    if (!autoCycle || items.length <= 1) return;
    if (typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, autoCycleMs);
    return () => window.clearInterval(id);
  }, [autoCycle, items.length, autoCycleMs, cycleNonce]);

  if (items.length === 0) return null;
  const active = items[safeIdx];

  return (
    <Card className={`p-4 ${className ?? ""}`} data-testid="workout-art-hero">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-headline text-sm font-700 text-ink">Workout movement preview</p>
        <span className="rounded-full bg-teal-soft px-2.5 py-1 text-[11px] font-semibold text-teal-dark">
          {safeIdx + 1} / {items.length} featured
        </span>
      </div>

      <ExerciseAnimation
        exercise={{
          exerciseId: active.exerciseId,
          name: active.exerciseName,
          goal: plan.goal,
          martialArtsStyle: plan.martialArtsStyle,
          basketballStyle: plan.basketballStyle,
        }}
      />

      <div className="mt-3">
        <p className="font-headline text-base font-700 text-ink">{active.exerciseName}</p>
        <p className="mt-1 text-xs leading-5 text-ink-muted">{active.focusCue}</p>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Featured workout movements">
        {items.map((item, idx) => {
          const selected = idx === safeIdx;
          return (
            <button
              key={`${item.slug}-${idx}`}
              type="button"
              aria-label={`Preview ${item.exerciseName}`}
              aria-pressed={selected}
              onClick={() => {
                setAutoCycle(false);
                setActiveIdx(idx);
                setCycleNonce((n) => n + 1);
              }}
              className={`overflow-hidden rounded-md border bg-[#FFF7F5] text-left transition-all ${
                selected ? "border-coral ring-2 ring-coral/30" : "border-border opacity-80 hover:opacity-100"
              }`}
            >
              <img src={item.gifSrc} alt="" width={320} height={256} className="block aspect-[320/256] w-full object-contain" />
              <span className="block truncate px-1.5 pb-1 pt-0.5 text-[10px] font-semibold text-ink">{item.exerciseName}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
        <span>Mirror the movement slowly, then match the timer.</span>
        {autoCycle && items.length > 1 ? (
          <button type="button" onClick={() => setAutoCycle(false)} className="min-h-[32px] px-2 font-semibold text-coral-dark underline underline-offset-2">
            Hold this move
          </button>
        ) : null}
      </div>
    </Card>
  );
}

export function WorkoutArtGrid({ plan, maxItems = 4 }: { plan: WorkoutPlan; maxItems?: number }) {
  const items = useMemo(() => getWorkoutMontageItems(plan, maxItems), [plan, maxItems]);
  if (items.length === 0) return null;

  return (
    <div className="mt-4" data-testid="workout-art-grid">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-ink">Move preview — watch and mirror</p>
        <p className="text-[11px] text-ink-muted">Looping demos</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => {
          const media = resolveExerciseMedia({
            name: item.exerciseName,
            exerciseId: item.exerciseId,
            goal: plan.goal,
            martialArtsStyle: plan.martialArtsStyle,
            basketballStyle: plan.basketballStyle,
          });
          return (
            <div key={`${item.slug}-${item.exerciseId}`} className="overflow-hidden rounded-md border border-border bg-[#FFF7F5]">
              <img
                src={media.gifSrc}
                alt={media.alt}
                width={320}
                height={256}
                loading="lazy"
                decoding="async"
                className="block aspect-[320/256] w-full object-contain"
                data-exercise-gif={media.slug}
              />
              <p className="truncate bg-white px-2 py-1.5 text-[11px] font-semibold text-ink">{item.exerciseName}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
