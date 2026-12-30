import { LEVEL_OPTIONS, saveSelectedLevel, type SelectedLevel } from "./levelOptions";

interface LevelFilterProps {
  value: SelectedLevel;
  onChange: (level: SelectedLevel) => void;
}

export function LevelFilter({ value, onChange }: LevelFilterProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Level filter" data-testid="level-filter">
      {LEVEL_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => {
              saveSelectedLevel(option.value);
              onChange(option.value);
            }}
            className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
              active ? "border-coral bg-coral text-white" : "border-border bg-white text-ink-muted"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
