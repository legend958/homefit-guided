interface TimerRingProps {
  progress: number; // 0-1
  size?: number;
  strokeWidth?: number;
  tone?: "coral" | "teal";
  label: string;
  sublabel?: string;
}

export function TimerRing({ progress, size = 180, strokeWidth = 10, tone = "coral", label, sublabel }: TimerRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const color = tone === "teal" ? "#0F9F73" : "#E24A2A";
  const labelSizeClass = size >= 165 ? "text-4xl" : size >= 135 ? "text-3xl" : "text-[26px] leading-7";
  const subLabelSizeClass = size >= 135 ? "mt-1 text-xs" : "mt-0.5 text-[10px]";

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${sublabel ?? "Timer"} ${label}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#D7E1EA" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 200ms ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-live="polite">
        <p className={`font-mono font-700 tabular-nums text-ink ${labelSizeClass}`}>{label}</p>
        {sublabel ? <p className={`${subLabelSizeClass} font-semibold uppercase tracking-[0.08em] text-ink-muted`}>{sublabel}</p> : null}
      </div>
    </div>
  );
}
