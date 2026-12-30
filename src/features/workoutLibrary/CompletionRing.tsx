interface CompletionRingProps {
  percent: number;
  size?: number;
  label?: string;
  tone?: "coral" | "teal";
  testId?: string;
}

export function CompletionRing({ percent, size = 44, label, tone = "teal", testId }: CompletionRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const color = clamped > 0 ? (tone === "teal" ? "#10b981" : "#ff5a36") : "#cbd5e1";
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${clamped}% complete`}
      data-testid={testId}
      data-percent={clamped}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="absolute text-[10px] font-bold tabular-nums text-ink">{clamped}%</span>
    </div>
  );
}
