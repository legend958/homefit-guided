import type { ButtonHTMLAttributes } from "react";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function Chip({ selected = false, className = "", ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`min-h-[48px] rounded-md border px-3 py-2 font-headline text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral ${
        selected
          ? "border-coral bg-coral-soft text-[#8C1900]"
          : "border-border bg-white text-ink hover:border-coral/50 hover:bg-slate-50"
      } ${className}`.trim()}
      {...props}
    />
  );
}
