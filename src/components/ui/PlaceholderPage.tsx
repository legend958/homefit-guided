import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface PlaceholderPageProps {
  eyebrow?: string;
  title: string;
  description: string;
  primaryAction?: { label: string; to: string };
  secondaryAction?: { label: string; to: string };
  children?: ReactNode;
}

export function PlaceholderPage({
  eyebrow = "HomeFit Guided",
  title,
  description,
  primaryAction,
  secondaryAction,
  children,
}: PlaceholderPageProps) {
  return (
    <main className="page-wrap">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-soft text-coral">
            <span className="font-headline text-base font-800">H</span>
          </div>
          <div>
            <p className="font-headline text-sm font-700 tracking-[-0.02em] text-ink">HomeFit</p>
            <p className="text-xs text-ink-muted">No equipment. Small space.</p>
          </div>
        </div>
        <span className="chip">MVP</span>
      </div>

      <p className="mb-2 font-headline text-xs font-600 uppercase tracking-[0.08em] text-coral-dark">
        {eyebrow}
      </p>
      <h1 className="font-headline text-[32px] font-800 leading-[36px] tracking-[-0.75px] text-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-[32ch] text-base leading-6 text-ink-muted">{description}</p>

      {children ? <div className="mt-6">{children}</div> : null}

      <div className="mt-8 space-y-3">
        {primaryAction ? (
          <Link to={primaryAction.to} className="btn-primary">
            {primaryAction.label}
          </Link>
        ) : null}
        {secondaryAction ? (
          <Link to={secondaryAction.to} className="btn-secondary w-full">
            {secondaryAction.label}
          </Link>
        ) : null}
      </div>

      <div className="surface-card mt-8 p-4">
        <p className="font-headline text-sm font-600 text-ink">Phase 0 foundation</p>
        <p className="mt-1 text-sm leading-5 text-ink-muted">
          Routing, layout, and design tokens are in place. Feature logic will be implemented in later phases.
        </p>
      </div>
    </main>
  );
}
