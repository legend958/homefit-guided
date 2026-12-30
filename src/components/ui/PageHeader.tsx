import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, rightSlot }: PageHeaderProps) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        {eyebrow ? <p className="mb-2 font-headline text-xs font-600 uppercase tracking-[0.08em] text-coral-dark">{eyebrow}</p> : null}
        <h1 className="font-headline text-[30px] font-800 leading-[36px] tracking-[-0.6px] text-ink">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm leading-5 text-ink-muted">{subtitle}</p> : null}
      </div>
      {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
    </header>
  );
}
