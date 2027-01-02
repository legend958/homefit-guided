import { useMemo, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { ProfileAvatarButton } from "@/components/profile/ProfileAvatarButton";
import { ProfileNav } from "@/components/profile/ProfileNav";
import {
  calculateBmi,
  fromCm,
  fromKg,
  getBmiCategory,
  getHealthyWeightRange,
  toCm,
  toKg,
  type Units,
} from "@/features/profile/bmi";
import { getUserProfile, saveUserProfile } from "@/features/profile/profileStore";

function round(value: number | null, digits = 1): string {
  if (value === null) return "";
  return String(Math.round(value * 10 ** digits) / 10 ** digits);
}

function parsePositive(value: string): number | null {
  const n = Number(value);
  return value.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

export function BmiCalculatorPage() {
  const profile = getUserProfile();
  const [units, setUnits] = useState<Units>(profile.units);
  const [weight, setWeight] = useState(round(profile.weight !== null ? fromKg(profile.weight, profile.units) : null));
  const [height, setHeight] = useState(round(profile.height !== null ? fromCm(profile.height, profile.units) : null));
  const [saved, setSaved] = useState(false);

  const weightKg = useMemo(() => {
    const value = parsePositive(weight);
    return value === null ? null : toKg(value, units);
  }, [weight, units]);
  const heightCm = useMemo(() => {
    const value = parsePositive(height);
    return value === null ? null : toCm(value, units);
  }, [height, units]);
  const bmi = useMemo(() => calculateBmi(weightKg, heightCm), [weightKg, heightCm]);
  const category = useMemo(() => getBmiCategory(bmi), [bmi]);
  const healthyRange = useMemo(() => getHealthyWeightRange(heightCm), [heightCm]);

  function switchUnits(next: Units) {
    if (next === units) return;
    setWeight(round(weightKg !== null ? fromKg(weightKg, next) : null));
    setHeight(round(heightCm !== null ? fromCm(heightCm, next) : null));
    setUnits(next);
    setSaved(false);
  }

  function handleSave() {
    if (bmi === null) return;
    saveUserProfile({ weight: weightKg, height: heightCm, units });
    setSaved(true);
  }

  return (
    <main className="page-wrap pb-8">
      <PageHeader
        eyebrow="Health Tools"
        title="BMI calculator"
        subtitle="Enter your weight and height for an instant BMI estimate."
        rightSlot={<ProfileAvatarButton />}
      />

      <ProfileNav />

      <Card className="mt-4 p-4">
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="font-headline text-sm font-700 text-coral-dark">Your measurements</p>
          <div className="flex gap-1 rounded-full border border-border p-0.5" role="group" aria-label="Units">
            {(["metric", "imperial"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={units === option}
                onClick={() => switchUnits(option)}
                className={`min-h-[30px] rounded-full px-3 text-xs font-semibold ${
                  units === option ? "bg-coral text-white" : "text-ink-muted"
                }`}
              >
                {option === "metric" ? "kg / cm" : "lb / in"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-ink-muted">
            Weight ({units === "metric" ? "kg" : "lb"})
            <input
              type="number"
              min="1"
              step="0.1"
              inputMode="decimal"
              data-testid="bmi-weight"
              value={weight}
              onChange={(e) => { setWeight(e.target.value); setSaved(false); }}
              placeholder={units === "metric" ? "kg" : "lb"}
              className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-white px-3 text-sm font-medium text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Height ({units === "metric" ? "cm" : "in"})
            <input
              type="number"
              min="1"
              step="0.1"
              inputMode="decimal"
              data-testid="bmi-height"
              value={height}
              onChange={(e) => { setHeight(e.target.value); setSaved(false); }}
              placeholder={units === "metric" ? "cm" : "in"}
              className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-white px-3 text-sm font-medium text-ink"
            />
          </label>
        </div>

        <Button className="mt-4 w-full" disabled={bmi === null} onClick={handleSave} data-testid="save-bmi-button">
          Save to My Profile
        </Button>
        {saved ? <p className="mt-2 text-center text-xs text-teal-dark" role="status">Updated your profile.</p> : null}
      </Card>

      <Card className="mt-4 p-4" data-testid="calculator-result">
        <p className="font-headline text-sm font-700 text-coral-dark">Result</p>
        <div className="mt-2 flex items-center gap-4">
          <p className="font-headline text-[34px] font-800 text-ink tabular-nums" data-testid="calculator-bmi-value">
            {bmi !== null ? bmi.toFixed(1) : "—"}
          </p>
          <div>
            <p className={`text-sm font-700 ${category.tone}`} data-testid="calculator-bmi-category">{category.label}</p>
            <p className="text-xs text-ink-muted">{category.advice}</p>
          </div>
        </div>
        {healthyRange ? (
          <p className="mt-3 rounded-md bg-teal-soft px-3 py-2 text-xs text-ink">
            Healthy weight for your height: {round(fromKg(healthyRange[0], units))}–{round(fromKg(healthyRange[1], units))} {units === "metric" ? "kg" : "lb"}
          </p>
        ) : null}
        <p className="mt-3 text-[11px] leading-4 text-ink-muted">
          BMI is a general screening estimate based on weight and height, not a medical diagnosis.
        </p>
      </Card>
    </main>
  );
}
