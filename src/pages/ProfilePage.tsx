import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
import { getUserProfile, resizeProfileImage, saveUserProfile } from "@/features/profile/profileStore";

function round(value: number | null, digits = 1): string {
  if (value === null) return "";
  return String(Math.round(value * 10 ** digits) / 10 ** digits);
}

function parsePositive(value: string): number | null {
  const n = Number(value);
  return value.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

export function ProfilePage() {
  const [profile, setProfile] = useState(getUserProfile);
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age !== null ? String(profile.age) : "");
  const [units, setUnits] = useState<Units>(profile.units);
  const [weight, setWeight] = useState(round(profile.weight !== null ? fromKg(profile.weight, profile.units) : null));
  const [height, setHeight] = useState(round(profile.height !== null ? fromCm(profile.height, profile.units) : null));
  const [saved, setSaved] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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

  async function handlePhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const photo = await resizeProfileImage(file);
      const next = saveUserProfile({ photo });
      setProfile(next);
      setSaved(true);
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "Could not load that image.");
    }
  }

  function handleSave() {
    const ageValue = parsePositive(age);
    const next = saveUserProfile({
      name: name.trim(),
      photo: profile.photo,
      age: ageValue !== null ? Math.round(ageValue) : null,
      weight: weightKg,
      height: heightCm,
      units,
    });
    setProfile(next);
    setSaved(true);
  }

  return (
    <main className="page-wrap pb-8">
      <PageHeader
        eyebrow="Your Profile"
        title={profile.name ? `Hi, ${profile.name}` : "Profile setup"}
        subtitle="Personal details and health info stay on this device."
        rightSlot={<ProfileAvatarButton />}
      />

      <ProfileNav />

      <Card className="mt-4 p-4">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-coral/30 bg-coral-soft text-coral-dark"
            data-testid="profile-photo-preview"
          >
            {profile.photo ? (
              <img src={profile.photo} alt="Your profile photo" className="h-full w-full object-cover" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 20c1.4-3.6 4.1-5.4 7.5-5.4s6.1 1.8 7.5 5.4" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-headline text-sm font-700 text-ink">Profile picture</p>
            <p className="text-xs text-ink-muted">Tap the icon anywhere to open your profile.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary min-h-[36px] px-3 py-1 text-xs"
                onClick={() => fileRef.current?.click()}
              >
                {profile.photo ? "Replace photo" : "Upload photo"}
              </button>
              {profile.photo ? (
                <button
                  type="button"
                  className="btn-secondary min-h-[36px] px-3 py-1 text-xs"
                  onClick={() => {
                    const next = saveUserProfile({ photo: null });
                    setProfile(next);
                    setSaved(true);
                  }}
                >
                  Remove
                </button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="profile-photo-input"
              onChange={(e) => {
                void handlePhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        {photoError ? <p className="mt-2 text-xs text-coral-dark" role="alert">{photoError}</p> : null}
      </Card>

      <Card className="mt-4 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-headline text-sm font-700 text-coral-dark">Personal & health details</p>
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

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-ink-muted">
            Name
            <input
              type="text"
              data-testid="profile-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setSaved(false); }}
              placeholder="Your name"
              className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-white px-3 text-sm font-medium text-ink"
            />
          </label>
          <label className="block text-xs font-semibold text-ink-muted">
            Age
            <input
              type="number"
              min="1"
              max="120"
              inputMode="numeric"
              data-testid="profile-age"
              value={age}
              onChange={(e) => { setAge(e.target.value); setSaved(false); }}
              placeholder="Years"
              className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-white px-3 text-sm font-medium text-ink"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-ink-muted">
              Weight ({units === "metric" ? "kg" : "lb"})
              <input
                type="number"
                min="1"
                step="0.1"
                inputMode="decimal"
                data-testid="profile-weight"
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
                data-testid="profile-height"
                value={height}
                onChange={(e) => { setHeight(e.target.value); setSaved(false); }}
                placeholder={units === "metric" ? "cm" : "in"}
                className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-white px-3 text-sm font-medium text-ink"
              />
            </label>
          </div>
        </div>

        <Button className="mt-4 w-full" onClick={handleSave} data-testid="save-profile-button">
          Save Profile
        </Button>
        {saved ? <p className="mt-2 text-center text-xs text-teal-dark" role="status">Saved on this device.</p> : null}
      </Card>

      <Card className="mt-4 p-4" data-testid="profile-bmi-card">
        <p className="font-headline text-sm font-700 text-coral-dark">Your BMI (auto-calculated)</p>
        <div className="mt-2 flex items-center gap-4">
          <p className="font-headline text-[34px] font-800 text-ink tabular-nums" data-testid="profile-bmi-value">
            {bmi !== null ? bmi.toFixed(1) : "—"}
          </p>
          <div>
            <p className={`text-sm font-700 ${category.tone}`} data-testid="profile-bmi-category">{category.label}</p>
            <p className="text-xs text-ink-muted">{category.advice}</p>
          </div>
        </div>
        {healthyRange ? (
          <p className="mt-3 rounded-md bg-teal-soft px-3 py-2 text-xs text-ink" data-testid="healthy-weight-range">
            Healthy weight for your height: {round(fromKg(healthyRange[0], units))}–{round(fromKg(healthyRange[1], units))} {units === "metric" ? "kg" : "lb"}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/profile/bmi-calculator" className="btn-secondary min-h-[40px] px-4 py-2 text-xs">BMI Calculator</Link>
          <Link to="/profile/health-report" className="btn-secondary min-h-[40px] px-4 py-2 text-xs">Health Report</Link>
        </div>
      </Card>
    </main>
  );
}
