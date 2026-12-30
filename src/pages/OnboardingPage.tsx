import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Chip, Button, PageHeader, BottomActionBar } from "@/components/ui";
import {
  BASKETBALL_STYLES,
  DURATIONS,
  GOALS,
  MARTIAL_ARTS_STYLES,
  type BasketballStyle,
  type DurationMinutes,
  type Goal,
  type MartialArtsStyle,
} from "@/domain/types";
import { getOrCreateTodayPlan } from "@/features/plan/planService";
import { getUserPreferences, saveUserPreferences } from "@/services/storage/preferencesStorage";
import { basketballStyleLabel, martialArtsStyleLabel } from "@/utils/labels";

export function OnboardingPage() {
  const navigate = useNavigate();
  const [goal, setGoal] = useState<Goal>("stamina");
  const [durationMinutes, setDurationMinutes] = useState<DurationMinutes>(20);
  const [martialArtsStyle, setMartialArtsStyle] = useState<MartialArtsStyle>("boxing");
  const [basketballStyle, setBasketballStyle] = useState<BasketballStyle>("basketball_fundamentals");
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Building your plan...");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const prefs = await getUserPreferences();
      if (!mounted || !prefs) return;
      setGoal(prefs.goal);
      setDurationMinutes(prefs.durationMinutes);
      if (prefs.martialArtsStyle) setMartialArtsStyle(prefs.martialArtsStyle);
      if (prefs.basketballStyle) setBasketballStyle(prefs.basketballStyle);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleBuildPlan() {
    setLoading(true);
    setNotice(null);
    setLoadingMessage("Building your plan...");
    try {
      await saveUserPreferences({
        goal,
        durationMinutes,
        martialArtsStyle: goal === "martial_arts_basics" ? martialArtsStyle : undefined,
        basketballStyle: goal === "basketball_workout" ? basketballStyle : undefined,
      });
      const result = await getOrCreateTodayPlan({
        goal,
        durationMinutes,
        martialArtsStyle: goal === "martial_arts_basics" ? martialArtsStyle : undefined,
        basketballStyle: goal === "basketball_workout" ? basketballStyle : undefined,
      });
      if (result.notice) setNotice(result.notice);
      navigate("/home", { state: { planId: result.plan.id, notice: result.notice ?? null } });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not build your plan. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-wrap pb-28">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-soft text-coral">
            <span className="font-headline text-base font-800">H</span>
          </div>
          <p className="font-headline text-sm font-700 tracking-[-0.02em] text-ink">HomeFit</p>
        </div>
        <span className="chip">No equipment</span>
      </div>

      <PageHeader
        eyebrow="Onboarding"
        title="Set up your daily plan"
        subtitle="Personalized no-equipment home workouts in minutes."
      />

      <div className="space-y-5">
        <Card className="p-4">
          <p className="font-headline text-sm font-700 text-ink">Primary Goal</p>
          <p className="mt-1 text-sm text-ink-muted">Choose the focus that fits your routine.</p>
          <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Primary goal">
            {GOALS.map((option) => (
              <Chip
                key={option.value}
                selected={goal === option.value}
                onClick={() => setGoal(option.value)}
                aria-label={option.label}
                className={
                  option.value === "martial_arts_basics" || option.value === "basketball_workout"
                    ? "col-span-2 justify-center text-center"
                    : ""
                }
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </Card>

        {goal === "basketball_workout" ? (
          <Card className="p-4">
            <p className="font-headline text-sm font-700 text-ink">Basketball workout</p>
            <p className="mt-1 text-sm text-ink-muted">
              No equipment, at home. Choose your emphasis — every plan covers footwork &amp; balance,
              strength training, Acceleration (first step), and Deceleration (braking &amp; re-acceleration).
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Basketball workout style">
              {BASKETBALL_STYLES.map((style) => (
                <div key={style.value} className="flex flex-col gap-1.5">
                  <Chip
                    selected={basketballStyle === style.value}
                    onClick={() => setBasketballStyle(style.value)}
                    title={style.caption}
                    className="justify-center text-center"
                  >
                    {style.label}
                  </Chip>
                  <p className="text-center text-xs leading-4 text-ink-muted">{style.caption}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-ink-muted">
              Selected: {basketballStyleLabel(basketballStyle)} — bodyweight only, small-space safe.
            </p>
          </Card>
        ) : null}

        {goal === "martial_arts_basics" ? (
          <Card className="p-4">
            <p className="font-headline text-sm font-700 text-ink">Martial Arts Style</p>
            <p className="mt-1 text-sm text-ink-muted">
              No-contact shadow practice for small spaces. Beginner-friendly fundamentals only.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Martial arts style">
              {MARTIAL_ARTS_STYLES.map((style) => (
                <Chip
                  key={style.value}
                  selected={martialArtsStyle === style.value}
                  onClick={() => setMartialArtsStyle(style.value)}
                >
                  {style.label}
                </Chip>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-ink-muted">
              Selected: {martialArtsStyleLabel(martialArtsStyle)} basics (shadow practice). No sparring, no bag, no partner.
            </p>
          </Card>
        ) : null}

        <Card className="p-4">
          <p className="font-headline text-sm font-700 text-ink">Session Duration</p>
          <p className="mt-1 text-sm text-ink-muted">Pick a time you can realistically repeat.</p>
          <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Session duration">
            {DURATIONS.map((minutes) => (
              <Chip key={minutes} selected={durationMinutes === minutes} onClick={() => setDurationMinutes(minutes)}>
                {minutes} min
              </Chip>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <p className="font-headline text-sm font-700 text-ink">Your setup</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="chip bg-teal-soft border-[#BBF7D0] text-teal-dark">No equipment</span>
            <span className="chip bg-teal-soft border-[#BBF7D0] text-teal-dark">Small space</span>
            <span className="chip">Beginner-friendly</span>
            {goal === "martial_arts_basics" ? <span className="chip">No-contact shadow practice</span> : null}
            {goal === "basketball_workout" ? (
              <span className="chip">Footwork · Strength · First step · Braking</span>
            ) : null}
          </div>
          <p className="mt-3 text-sm leading-5 text-ink-muted">
            {goal === "basketball_workout"
              ? "Home basketball athletic workout with no ball or gear: footwork and balance, bodyweight strength, first-step acceleration, and braking with re-acceleration."
              : goal === "martial_arts_basics"
                ? "Learn basic stance, guard, footwork, and strikes with safe shadow practice at home."
                : "Plans are designed for home use and focus on building a repeatable habit."}
          </p>
        </Card>

        {notice ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {notice}
          </div>
        ) : null}
      </div>

      <BottomActionBar>
        <Button onClick={() => void handleBuildPlan()} disabled={loading}>
          {loading ? loadingMessage : "Build My Plan"}
        </Button>
        <p className="mt-3 text-center text-xs text-ink-muted">
          You can start right away. No account required.
        </p>
      </BottomActionBar>
    </main>
  );
}
