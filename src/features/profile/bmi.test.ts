import { describe, expect, it } from "vitest";
import { calculateBmi, fromCm, fromKg, getBmiCategory, getHealthyWeightRange, toCm, toKg } from "./bmi";

describe("BMI utilities", () => {
  it("calculates BMI from canonical metric values and categorizes it", () => {
    expect(calculateBmi(70, 175)).toBe(22.9);
    expect(getBmiCategory(22.9).label).toBe("Healthy range");
    expect(getBmiCategory(17.5).label).toBe("Underweight");
    expect(getBmiCategory(27).label).toBe("Overweight");
    expect(getBmiCategory(31).label).toBe("Obese");
    expect(calculateBmi(70, 0)).toBeNull();
    expect(calculateBmi(null, 175)).toBeNull();
  });

  it("converts imperial units and computes a healthy weight range", () => {
    expect(toKg(100, "imperial")).toBeCloseTo(45.3592, 3);
    expect(toCm(70, "imperial")).toBeCloseTo(177.8, 2);
    expect(fromKg(70, "imperial")).toBeCloseTo(154.323, 2);
    expect(fromCm(175, "imperial")).toBeCloseTo(68.898, 2);
    expect(getHealthyWeightRange(180)).toEqual([59.9, 80.7]);
    expect(getHealthyWeightRange(null)).toBeNull();
  });
});
