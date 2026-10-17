export type Numeric = number | `${number}${string}`;
export type MotionValue = number | string;
export type Target = Record<string, MotionValue>;
export type Ease = (t: number) => number;

export interface SpringOptions {
  type: 'spring'; stiffness?: number; damping?: number; mass?: number;
  velocity?: number; restSpeed?: number; restDelta?: number;
}
export interface TweenOptions {
  type?: 'tween'; duration?: number; delay?: number; ease?: Ease;
  repeat?: number; repeatType?: 'loop' | 'reverse';
}
export type Transition = SpringOptions | TweenOptions;
export type AnimationOptions = Transition & {
  onUpdate?: (latest: Target) => void;
  onComplete?: () => void;
  signal?: AbortSignal;
};
export interface Controls {
  finished: Promise<void>; stop(): void; pause(): void; play(): void;
}

export const eases = {
  linear: (t: number) => t,
  easeInOut: (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  easeOut: (t: number) => 1 - Math.pow(1 - t, 3),
  easeIn: (t: number) => t * t * t,
} satisfies Record<string, Ease>;

const transformKeys = new Set(['x', 'y', 'z', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'skewX', 'skewY']);
const units: Record<string, string> = { x: 'px', y: 'px', z: 'px', rotate: 'deg', rotateX: 'deg', rotateY: 'deg', skewX: 'deg', skewY: 'deg' };

function parse(value: MotionValue): { value: number; unit: string } | null {
  if (typeof value === 'number') return { value, unit: '' };
  const match = /^(-?[\d.]+)(.*)$/.exec(value);
  return match ? { value: Number(match[1]), unit: match[2] } : null;
}

function interpolate(from: MotionValue, to: MotionValue, progress: number): MotionValue {
  const a = parse(from), b = parse(to);
  if (a && b) return a.value + (b.value - a.value) * progress + (b.unit || a.unit);
  return progress < 1 ? from : to;
}

function readStyle(element: HTMLElement, key: string): MotionValue {
  if (transformKeys.has(key)) return 0;
  const value = getComputedStyle(element).getPropertyValue(key);
  return value || (key === 'opacity' ? 1 : 0);
}

export function renderTarget(element: HTMLElement, target: Target): void {
  const transforms: string[] = [];
  for (const [key, value] of Object.entries(target)) {
    if (transformKeys.has(key)) {
      const unit = units[key] ?? '';
      const fn = key === 'x' ? 'translateX' : key === 'y' ? 'translateY' : key === 'z' ? 'translateZ' : key;
      transforms.push(`${fn}(${value}${typeof value === 'number' ? unit : ''})`);
    } else if (key.startsWith('--') || key.includes('-')) {
      element.style.setProperty(key, String(value));
    } else {
      (element.style as unknown as Record<string, string>)[key] = String(value);
    }
  }
  if (transforms.length) element.style.transform = transforms.join(' ');
  element.style.willChange = 'transform, opacity';
}

function springProgress(t: number, options: SpringOptions): number {
  const stiffness = options.stiffness ?? 170, damping = options.damping ?? 26, mass = options.mass ?? 1;
  const velocity = options.velocity ?? 0;
  const omega0 = Math.sqrt(stiffness / mass), zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * omega0 * t) * (Math.cos(omegaD * t) + ((zeta * omega0 - velocity) / omegaD) * Math.sin(omegaD * t));
  }
  return 1 - Math.exp(-omega0 * t) * (1 + (omega0 - velocity) * t);
}

export function animate(element: HTMLElement, to: Target, options: AnimationOptions = {}): Controls {
  const from: Target = Object.fromEntries(Object.keys(to).map((key) => [key, readStyle(element, key)]));
  let frame = 0, stopped = false, paused = false, pauseTime = 0, started = 0;
  let resolveFinished!: () => void;
  const finished = new Promise<void>((resolve) => { resolveFinished = resolve; });
  const tween = options as TweenOptions;
  const duration = (tween.duration ?? 0.3) * 1000;
  const isSpring = options.type === 'spring';
  const spring = isSpring ? options as SpringOptions : undefined;
  const total = isSpring ? 2.5 : duration;
  const ease = tween.ease ?? eases.easeOut;

  const stop = () => { stopped = true; cancelAnimationFrame(frame); resolveFinished(); };
  const tick = (now: number) => {
    if (stopped) return;
    if (paused) { frame = requestAnimationFrame(tick); return; }
    if (!started) started = now;
    const elapsed = now - started - pauseTime;
    const raw = isSpring ? springProgress(elapsed / 1000, spring!) : Math.min(1, Math.max(0, (elapsed - (tween.delay ?? 0) * 1000) / duration));
    const progress = isSpring ? Math.min(1, Math.max(0, raw)) : ease(raw);
    const latest = Object.fromEntries(Object.keys(to).map((key) => [key, interpolate(from[key], to[key], progress)]));
    renderTarget(element, latest); options.onUpdate?.(latest);
    const done = isSpring ? elapsed >= total * 1000 : raw >= 1;
    if (done) { renderTarget(element, to); options.onUpdate?.(to); options.onComplete?.(); resolveFinished(); return; }
    frame = requestAnimationFrame(tick);
  };
  const controls: Controls = { finished, stop, pause: () => { paused = true; }, play: () => { paused = false; } };
  options.signal?.addEventListener('abort', stop, { once: true });
  frame = requestAnimationFrame(tick);
  return controls;
}

export interface GestureOptions { drag?: 'x' | 'y' | true; onTap?: () => void; onDragEnd?: (point: { x: number; y: number }) => void; }
export function gesture(element: HTMLElement, options: GestureOptions): () => void {
  let active = false, startX = 0, startY = 0, originX = 0, originY = 0;
  const down = (event: PointerEvent) => { active = true; element.setPointerCapture(event.pointerId); startX = event.clientX; startY = event.clientY; };
  const move = (event: PointerEvent) => { if (!active) return; const dx = event.clientX - startX, dy = event.clientY - startY; renderTarget(element, { x: options.drag === 'y' ? originX : originX + dx, y: options.drag === 'x' ? originY : originY + dy }); };
  const up = (event: PointerEvent) => { if (!active) return; active = false; const dx = event.clientX - startX, dy = event.clientY - startY; if (Math.hypot(dx, dy) < 6) options.onTap?.(); options.onDragEnd?.({ x: dx, y: dy }); };
  element.addEventListener('pointerdown', down); element.addEventListener('pointermove', move); element.addEventListener('pointerup', up); element.addEventListener('pointercancel', up);
  return () => { element.removeEventListener('pointerdown', down); element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up); element.removeEventListener('pointercancel', up); };
}

export interface ScrollOptions { onProgress: (progress: number) => void; once?: boolean; }
export function onScroll(element: HTMLElement, options: ScrollOptions): () => void {
  let seen = false;
  const update = () => { const rect = element.getBoundingClientRect(), height = window.innerHeight; const progress = Math.min(1, Math.max(0, (height - rect.top) / (height + rect.height))); if (!seen || !options.once) options.onProgress(progress); if (progress > 0 && progress < 1) seen = true; };
  window.addEventListener('scroll', update, { passive: true }); update(); return () => window.removeEventListener('scroll', update);
}

export { interpolate, springProgress };
