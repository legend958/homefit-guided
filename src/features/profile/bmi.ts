export type Units = "metric" | "imperial";

export interface BmiCategory {
  label: string;
  tone: string;
  advice: string;
}

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export function toKg(value: number, units: Units): number {
  return units === "imperial" ? value * KG_PER_LB : value;
}

export function toCm(value: number, units: Units): number {
  return units === "imperial" ? value * CM_PER_IN : value;
}

export function fromKg(kg: number, units: Units): number {
  return units === "imperial" ? kg / KG_PER_LB : kg;
}

export function fromCm(cm: number, units: Units): number {
  return units === "imperial" ? cm / CM_PER_IN : cm;
}

/** BMI from canonical metric values; null when inputs are missing or out of range. */
export function calculateBmi(weightKg: number | null | undefined, heightCm: number | null | undefined): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const meters = heightCm / 100;
  const bmi = weightKg / (meters * meters);
  return Number.isFinite(bmi) && bmi > 0 ? Math.round(bmi * 10) / 10 : null;
}

export function getBmiCategory(bmi: number | null): BmiCategory {
  if (bmi === null) {
    return { label: "Not calculated", tone: "text-ink-muted", advice: "Add your weight and height to see your BMI." };
  }
  if (bmi < 18.5) {
    return { label: "Underweight", tone: "text-amber-700", advice: "Focus on steady, nourishing meals alongside strength training." };
  }
  if (bmi < 25) {
    return { label: "Healthy range", tone: "text-teal-dark", advice: "You're in the standard healthy BMI range. Keep moving consistently." };
  }
  if (bmi < 30) {
    return { label: "Overweight", tone: "text-amber-700", advice: "Regular activity and balanced nutrition can support gradual progress." };
  }
  return { label: "Obese", tone: "text-coral-dark", advice: "Start with small, sustainable goals and consult a health professional." };
}

/** Healthy weight range (kg) for 18.5–24.9 BMI at the given height. */
export function getHealthyWeightRange(heightCm: number | null | undefined): [number, number] | null {
  if (!heightCm || heightCm <= 0) return null;
  const meters = heightCm / 100;
  return [Math.round(18.5 * meters * meters * 10) / 10, Math.round(24.9 * meters * meters * 10) / 10];
}
