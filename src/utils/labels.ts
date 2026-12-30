import type { BasketballStyle, Goal, MartialArtsStyle } from "@/domain/types";

export function goalLabel(goal: Goal): string {
  switch (goal) {
    case "fat_loss":
      return "Fat loss";
    case "strength":
      return "Strength";
    case "stamina":
      return "Stamina";
    case "endurance":
      return "Endurance";
    case "martial_arts_basics":
      return "Martial arts basics (shadow practice)";
    case "basketball_workout":
      return "Basketball workout";
  }
}

export function martialArtsStyleLabel(style?: MartialArtsStyle): string {
  switch (style) {
    case "boxing":
      return "Boxing";
    case "muay_thai":
      return "Muay Thai";
    default:
      return "";
  }
}

export function basketballStyleLabel(style?: BasketballStyle): string {
  switch (style) {
    case "basketball_fundamentals":
    case "basketball_speed":
      return "Basketball workout";
    default:
      return "";
  }
}

export function goalDisplayLabel(goal: Goal, style?: MartialArtsStyle, _basketballStyle?: BasketballStyle): string {
  void _basketballStyle;
  if (goal === "martial_arts_basics" && style) {
    return `${goalLabel(goal)} · ${martialArtsStyleLabel(style)}`;
  }
  return goalLabel(goal);
}
