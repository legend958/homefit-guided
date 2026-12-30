export const VIEW_W: number;
export const VIEW_H: number;
export const GROUND_Y: number;
export const DIM: Record<string, number>;
export const PALETTE: Record<string, string>;

export interface Point {
  x: number;
  y: number;
}

export interface PoseParams {
  px: number;
  py: number;
  lean: number;
  headTilt: number;
  arm1: number;
  fore1: number;
  arm2: number;
  fore2: number;
  leg1: number;
  shin1: number;
  foot1: number;
  leg2: number;
  shin2: number;
  foot2: number;
  hand1: [number, number] | null;
  hand2: [number, number] | null;
  footTarget1: [number, number] | null;
  footTarget2: [number, number] | null;
  [key: string]: number | [number, number] | null;
}

export interface MotionKeyframe {
  t: number;
  ease?: "smooth" | "snap" | "linear";
  p: Partial<PoseParams>;
}

export interface MotionPhase {
  start: number;
  end?: number;
  label: string;
}

export interface MotionProp {
  kind: "wall" | "chair" | "mat" | "floor";
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  seatY?: number;
  backH?: number;
  color?: string;
  edge?: string;
}

export interface MotionArrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  curve?: number;
  color?: string;
  start?: number;
  end?: number;
  windows?: [number, number][];
}

export interface ExerciseMotion {
  slug: string;
  name: string;
  view?: "side" | "front";
  facing?: "left" | "right";
  gloves?: boolean;
  durationMs?: number;
  ease?: "smooth" | "snap" | "linear";
  armBend?: number;
  armBend1?: number;
  armBend2?: number;
  legBend?: number;
  legBend1?: number;
  legBend2?: number;
  shadowX?: number;
  shadowRx?: number;
  label?: string;
  focusCue?: string;
  defaults?: Partial<PoseParams>;
  phases?: MotionPhase[];
  props?: MotionProp[];
  arrows?: MotionArrow[];
  keyframes: MotionKeyframe[];
}

export interface Skeleton {
  pelvis: Point;
  neck: Point;
  shoulderCenter: Point;
  head: Point;
  uTorso: Point;
  uRight: Point;
  p: PoseParams;
  [key: string]: unknown;
}

export interface SceneItem {
  el: "rect" | "circle" | "ellipse" | "line" | "poly" | "polyline" | "text";
  attrs: Record<string, string | number>;
  animKeys?: string[] | null;
}

export function dir(deg: number): Point;
export function angleOf(dx: number, dy: number): number;
export function clamp(v: number, lo: number, hi: number): number;
export function sampleParams(motion: ExerciseMotion, timeMs: number): PoseParams;
export function getPhase(motion: ExerciseMotion, timeMs: number): { label: string; index: number; u: number };
export function computeSkeleton(motion: ExerciseMotion, p: PoseParams): Skeleton;
export function buildScene(motion: ExerciseMotion, timeMs: number, opts?: { transparentBg?: boolean; showLabel?: boolean }): SceneItem[];
export function buildAnimatedSvg(motion: ExerciseMotion, samples?: number): string;
export function sceneToSvgMarkup(items: SceneItem[], opts?: { includeBackground?: boolean }): string;
export function sceneToStaticSvg(motion: ExerciseMotion, timeMs: number, opts?: { transparentBg?: boolean; showLabel?: boolean; labelOverride?: string }): string;
