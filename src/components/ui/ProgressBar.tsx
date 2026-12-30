interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
  tone?: "coral" | "teal";
}

export function ProgressBar({ value, label, tone = "coral" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const bar = tone === "teal" ? "bg-teal" : "bg-coral";
  const labelText = label ?? "Progress";
  return (
    <div>
      {label ? (
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-sm text-ink-muted">{label}</span>
          <span className="text-sm font-semibold tabular-nums text-ink">{Math.round(clamped)}%</span>
        </div>
      ) : null}
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={labelText}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
