import type { BodyZoneImpact } from "./progressStore";

function zoneColor(percent: number): string {
  if (percent <= 0) return "#e2e8f0";
  if (percent < 30) return "#fecdd3";
  if (percent < 60) return "#fda4af";
  if (percent < 85) return "#fb7185";
  return "#10b981";
}

interface BodyChartProps {
  impacts: BodyZoneImpact[];
}

export function BodyChart({ impacts }: BodyChartProps) {
  const byZone = new Map(impacts.map((i) => [i.zone, i]));
  const upper = byZone.get("Upper Body")?.percent ?? 0;
  const lower = byZone.get("Lower Body")?.percent ?? 0;
  const core = byZone.get("Core")?.percent ?? 0;
  const cardio = byZone.get("Cardio & Stamina")?.percent ?? 0;
  const mobility = byZone.get("Mobility & Recovery")?.percent ?? 0;

  const fill = (zone: string, p: number) => ({ fill: zoneColor(p), "data-zone": zone, "data-percent": p });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start" data-testid="body-chart">
      <svg
        viewBox="0 0 160 280"
        className="h-64 w-40 shrink-0"
        role="img"
        aria-label="Body chart showing workout impact by body zone"
      >
        {/* Head + shoulders (Mobility & Recovery) */}
        <circle cx="80" cy="28" r="16" {...fill("Mobility & Recovery", mobility)} stroke="#94a3b8" strokeWidth="1.5" />
        <ellipse cx="80" cy="58" rx="34" ry="10" {...fill("Upper Body", upper)} stroke="#94a3b8" strokeWidth="1.5" />
        {/* Arms (Upper Body) */}
        <rect x="34" y="64" width="14" height="74" rx="7" {...fill("Upper Body", upper)} stroke="#94a3b8" strokeWidth="1.5" />
        <rect x="112" y="64" width="14" height="74" rx="7" {...fill("Upper Body", upper)} stroke="#94a3b8" strokeWidth="1.5" />
        {/* Chest / cardio zone */}
        <path d="M52 66 H108 V116 H52 Z" {...fill("Cardio & Stamina", cardio)} stroke="#94a3b8" strokeWidth="1.5" />
        {/* Core */}
        <rect x="58" y="116" width="44" height="46" rx="8" {...fill("Core", core)} stroke="#94a3b8" strokeWidth="1.5" />
        {/* Hips / Lower Body */}
        <path d="M52 162 H108 L114 184 H46 Z" {...fill("Lower Body", lower)} stroke="#94a3b8" strokeWidth="1.5" />
        {/* Legs */}
        <rect x="50" y="184" width="24" height="84" rx="10" {...fill("Lower Body", lower)} stroke="#94a3b8" strokeWidth="1.5" />
        <rect x="86" y="184" width="24" height="84" rx="10" {...fill("Lower Body", lower)} stroke="#94a3b8" strokeWidth="1.5" />
      </svg>
      <div className="w-full space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-dark">Body impact</p>
        {impacts.map((impact) => (
          <div key={impact.zone} className="flex items-center gap-2 text-xs" data-testid="body-zone">
            <span className="h-3 w-3 shrink-0 rounded-full border border-border" style={{ backgroundColor: zoneColor(impact.percent) }} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{impact.label}</span>
            <span className="tabular-nums text-ink-muted">{impact.percent}%</span>
          </div>
        ))}
        <p className="pt-1 text-[11px] leading-4 text-ink-muted">
          Shaded zones reflect exercises you&apos;ve performed or added to your personalized list.
        </p>
      </div>
    </div>
  );
}
