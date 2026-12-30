import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveExerciseMedia, type ExerciseMediaInput } from "@/content/exerciseMedia";
import { buildScene, sceneToStaticSvg, sceneToSvgMarkup, VIEW_H, VIEW_W } from "@/content/exerciseMedia/motionCore.mjs";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

function toSvgDataUri(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

export interface ExerciseAnimationProps {
  exercise: ExerciseMediaInput;
  playing?: boolean;
  initialMode?: "vector" | "gif";
  showControls?: boolean;
  className?: string;
}

export function ExerciseAnimation({
  exercise,
  playing = true,
  initialMode = "vector",
  showControls = true,
  className,
}: ExerciseAnimationProps) {
  const media = resolveExerciseMedia(exercise);
  const motion = media.motion;
  const prefersReducedMotion = usePrefersReducedMotion();

  const [mode, setMode] = useState<"vector" | "gif">(initialMode);
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const localPlaying = userPlaying ?? !prefersReducedMotion;
  const isPlaying = playing && localPlaying;

  const groupRef = useRef<SVGGElement | null>(null);
  const elapsedRef = useRef<number>(0);

  const initialMarkup = useMemo(() => sceneToSvgMarkup(buildScene(motion, 0)), [motion]);

  // Restart cleanly when switching to a different exercise motion.
  useEffect(() => {
    elapsedRef.current = 0;
  }, [motion]);

  const paint = useCallback(
    (timeMs: number) => {
      const group = groupRef.current;
      if (!group) return;
      const items = buildScene(motion, timeMs);
      const nodes = group.children;
      if (nodes.length !== items.length) {
        group.innerHTML = sceneToSvgMarkup(items);
        return;
      }
      for (let i = 0; i < items.length; i++) {
        const node = nodes[i] as SVGElement;
        const item = items[i];
        const keys = item.animKeys && item.animKeys.length > 0 ? item.animKeys : Object.keys(item.attrs);
        for (let k = 0; k < keys.length; k++) {
          const key = keys[k];
          if (key === "text") {
            const txt = String(item.attrs.text ?? "");
            if (node.textContent !== txt) node.textContent = txt;
          } else {
            const val = String(item.attrs[key] ?? "");
            if (node.getAttribute(key) !== val) node.setAttribute(key, val);
          }
        }
      }
    },
    [motion],
  );

  useEffect(() => {
    if (mode !== "vector") return;
    if (!isPlaying) {
      paint(elapsedRef.current);
      return;
    }
    let rafId = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      if (last !== null) elapsedRef.current += now - last;
      last = now;
      paint(elapsedRef.current);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, isPlaying, paint]);

  // Also paint immediately on slug change so the first frame matches the new exercise even before RAF.
  useEffect(() => {
    if (mode === "vector") paint(elapsedRef.current);
  }, [mode, motion, paint]);

  const frozenGifSrc = useMemo(() => {
    if (mode !== "gif" || isPlaying) return null;
    return toSvgDataUri(sceneToStaticSvg(motion, elapsedRef.current));
  }, [mode, isPlaying, motion]);

  return (
    <div
      className={`overflow-hidden rounded-lg border border-border bg-[#FFF7F5] ${className ?? ""}`}
      data-testid="exercise-animation"
      data-slug={media.slug}
      data-mode={mode}
    >
      <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
        {mode === "vector" ? (
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block h-full w-full"
            role="img"
            aria-label={media.alt}
            data-testid="exercise-vector-svg"
          >
            <title>{media.name}</title>
            <g key={media.slug} ref={groupRef} dangerouslySetInnerHTML={{ __html: initialMarkup }} />
          </svg>
        ) : (
          <img
            src={frozenGifSrc ?? media.gifSrc}
            alt={media.alt}
            width={VIEW_W}
            height={VIEW_H}
            className="block h-full w-full object-contain"
            data-testid="exercise-gif-img"
          />
        )}
      </div>

      {showControls ? (
        <div className="flex items-center justify-between gap-2 border-t border-border bg-white px-2.5 py-1.5">
          <div className="inline-flex rounded-full bg-slate-100 p-0.5" role="group" aria-label="Animation format">
            <button
              type="button"
              onClick={() => setMode("vector")}
              aria-pressed={mode === "vector"}
              className={`min-h-[32px] rounded-full px-3 text-xs font-semibold transition-colors ${
                mode === "vector" ? "bg-white text-coral-dark shadow-sm" : "text-ink-muted"
              }`}
            >
              Vector
            </button>
            <button
              type="button"
              onClick={() => setMode("gif")}
              aria-pressed={mode === "gif"}
              className={`min-h-[32px] rounded-full px-3 text-xs font-semibold transition-colors ${
                mode === "gif" ? "bg-white text-coral-dark shadow-sm" : "text-ink-muted"
              }`}
            >
              GIF
            </button>
          </div>

          {playing ? (
            <button
              type="button"
              onClick={() => setUserPlaying(!localPlaying)}
              aria-label={localPlaying ? "Pause exercise animation" : "Play exercise animation"}
              className="min-h-[32px] rounded-full border border-border bg-white px-3 text-xs font-semibold text-ink hover:bg-slate-50"
            >
              {localPlaying ? "Pause art" : "Play art"}
            </button>
          ) : (
            <span className="px-2 text-xs font-semibold text-teal-dark">Session paused</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

export interface ExerciseGifThumbnailProps {
  exercise: ExerciseMediaInput;
  className?: string;
  eager?: boolean;
}

export function ExerciseGifThumbnail({ exercise, className, eager = false }: ExerciseGifThumbnailProps) {
  const media = resolveExerciseMedia(exercise);
  return (
    <img
      src={media.gifSrc}
      alt={media.alt}
      width={VIEW_W}
      height={VIEW_H}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className ?? "h-20 w-24 rounded-md border border-border bg-[#FFF7F5] object-contain"}
      data-exercise-gif={media.slug}
    />
  );
}
