import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, PageHeader } from "@/components/ui";
import { ProfileAvatarButton } from "@/components/profile/ProfileAvatarButton";
import { ProfileNav } from "@/components/profile/ProfileNav";
import { BodyChart } from "@/features/workoutLibrary/BodyChart";
import { loadMasterExerciseLibrary } from "@/features/workoutLibrary/masterExercises";
import { getBodyZoneImpacts, loadLibraryProgress, type LibraryProgress } from "@/features/workoutLibrary/progressStore";
import { getUnifiedActiveDayKeys } from "@/features/workoutLibrary/activity";
import { getWeeklyReportSummary, type WeeklyReportSummary } from "@/features/reports/reportSelectors";
import { getCompletedSessions } from "@/services/storage/sessionStorage";
import { calculateBmi, fromCm, fromKg, getBmiCategory, getHealthyWeightRange } from "@/features/profile/bmi";
import { getUserProfile, type UserProfile } from "@/features/profile/profileStore";

export function HealthReportPage() {
  const [profile, setProfile] = useState<UserProfile>(getUserProfile);
  const [progress, setProgress] = useState<LibraryProgress>(loadLibraryProgress);
  const [exercises, setExercises] = useState<Awaited<ReturnType<typeof loadMasterExerciseLibrary>>["exercises"]>([]);
  const [summary, setSummary] = useState<WeeklyReportSummary>(() => getWeeklyReportSummary([], new Date()));

  useEffect(() => {
    let mounted = true;
    setProfile(getUserProfile());
    setProgress(loadLibraryProgress());
    void loadMasterExerciseLibrary().then((lib) => { if (mounted) setExercises(lib.exercises); }).catch(() => {});
    void (async () => {
      const [sessions, activeDayKeys] = await Promise.all([getCompletedSessions(), getUnifiedActiveDayKeys()]);
      if (mounted) setSummary(getWeeklyReportSummary(sessions, new Date(), activeDayKeys));
    })();
    return () => { mounted = false; };
  }, []);

  const bmi = useMemo(() => calculateBmi(profile.weight, profile.height), [profile.weight, profile.height]);
  const category = useMemo(() => getBmiCategory(bmi), [bmi]);
  const healthyRange = useMemo(() => getHealthyWeightRange(profile.height), [profile.height]);
  const bodyImpacts = useMemo(() => getBodyZoneImpacts(progress, exercises), [progress, exercises]);

  return (
    <main className="page-wrap pb-8">
      <PageHeader
        eyebrow="Health Overview"
        title="Health report"
        subtitle="Your body metrics and workout impact, all computed locally."
        rightSlot={<ProfileAvatarButton />}
      />

      <ProfileNav />

      <Card className="mt-4 p-4" data-testid="health-bmi-card">
        <p className="font-headline text-sm font-700 text-coral-dark">Body Mass Index</p>
        <div className="mt-2 flex items-center gap-4">
          <p className="font-headline text-[34px] font-800 text-ink tabular-nums" data-testid="health-bmi-value">
            {bmi !== null ? bmi.toFixed(1) : "—"}
          </p>
          <div>
            <p className={`text-sm font-700 ${category.tone}`} data-testid="health-bmi-category">{category.label}</p>
            <p className="text-xs text-ink-muted">{category.advice}</p>
          </div>
        </div>
        {healthyRange ? (
          <p className="mt-3 rounded-md bg-teal-soft px-3 py-2 text-xs text-ink">
            Healthy weight range: {Math.round(fromKg(healthyRange[0], profile.units) * 10) / 10}–
            {Math.round(fromKg(healthyRange[1], profile.units) * 10) / 10} {profile.units === "metric" ? "kg" : "lb"}
          </p>
        ) : null}
        <Link to="/profile/bmi-calculator" className="btn-secondary mt-3 inline-flex min-h-[40px] items-center px-4 py-2 text-xs">
          Open BMI Calculator
        </Link>
      </Card>

      <Card className="mt-4 p-4" data-testid="health-vitals-card">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-headline text-sm font-700 text-coral-dark">Profile & vitals</p>
          <Link to="/profile" className="text-xs font-semibold text-coral-dark">Edit</Link>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Name</dt>
            <dd className="font-semibold text-ink" data-testid="health-name">{profile.name || "Not set"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Age</dt>
            <dd className="font-semibold text-ink">{profile.age !== null ? `${profile.age} yrs` : "Not set"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Weight</dt>
            <dd className="font-semibold text-ink">
              {profile.weight !== null ? `${Math.round(fromKg(profile.weight, profile.units) * 10) / 10} ${profile.units === "metric" ? "kg" : "lb"}` : "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Height</dt>
            <dd className="font-semibold text-ink">
              {profile.height !== null ? `${Math.round(fromCm(profile.height, profile.units) * 10) / 10} ${profile.units === "metric" ? "cm" : "in"}` : "Not set"}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-4 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-headline text-sm font-700 text-coral-dark">Workout consistency</p>
          <Link to="/reports" className="text-xs font-semibold text-coral-dark">Details</Link>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-canvas p-3">
            <p className="font-headline text-xl font-800 text-ink tabular-nums" data-testid="health-streak">{summary.streakDays}</p>
            <p className="text-[11px] text-ink-muted">Day streak</p>
          </div>
          <div className="rounded-md bg-canvas p-3">
            <p className="font-headline text-xl font-800 text-ink tabular-nums">{summary.activeDaysCount}</p>
            <p className="text-[11px] text-ink-muted">Active days</p>
          </div>
          <div className="rounded-md bg-canvas p-3">
            <p className="font-headline text-xl font-800 text-ink tabular-nums">{summary.totalMinutes}</p>
            <p className="text-[11px] text-ink-muted">Minutes</p>
          </div>
        </div>
      </Card>

      <Card className="mt-4 p-4">
        <BodyChart impacts={bodyImpacts} />
      </Card>
    </main>
  );
}
