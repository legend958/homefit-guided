import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="page-wrap">
      <div className="mb-5 flex items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-soft text-coral" aria-hidden="true">
          <span className="font-headline text-base font-800">H</span>
        </div>
        <p className="font-headline text-sm font-700 text-ink">HomeFit</p>
      </div>

      <p className="mb-2 font-headline text-xs font-600 uppercase tracking-[0.08em] text-coral-dark">404</p>
      <h1 className="font-headline text-[32px] font-800 leading-[36px] tracking-[-0.75px] text-ink">Page not found</h1>
      <p className="mt-3 text-base leading-6 text-ink-muted">The page you requested does not exist or may have moved.</p>

      <div className="mt-8 space-y-3">
        <Link to="/home" className="btn-primary w-full">Go to Home</Link>
        <Link to="/onboarding" className="btn-secondary w-full">Set Up My Plan</Link>
      </div>
    </main>
  );
}
