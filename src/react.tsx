import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { animate, gesture, onScroll, type AnimationOptions, type GestureOptions, type Target } from './index.js';

export interface MotionProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onAnimationEnd'> {
  as?: ElementType; initial?: Target; animate?: Target; transition?: AnimationOptions; whileInView?: Target;
  viewport?: { once?: boolean }; drag?: GestureOptions['drag']; whileTap?: Target; children?: ReactNode;
}
export function Motion({ as: Component = 'div', initial, animate: target, transition, whileInView, viewport, drag, whileTap, children, style, ...props }: MotionProps) {
  const ref = useRef<HTMLElement>(null); const [pressed, setPressed] = useState(false);
  useEffect(() => { if (ref.current && initial) { const node = ref.current; Object.assign(node.style, { opacity: '0' }); import('./index.js').then(({ renderTarget }) => renderTarget(node, initial)); } }, []);
  useEffect(() => { if (ref.current && target) return animate(ref.current, target, transition).stop; }, [target, transition]);
  useEffect(() => { if (!ref.current || !whileInView) return; return onScroll(ref.current, { ...viewport, onProgress: (p) => { if (p > 0) animate(ref.current!, whileInView, transition); } }); }, [whileInView, viewport, transition]);
  useEffect(() => { const node = ref.current; if (!node || !drag) return; return gesture(node, { drag, onTap: () => { setPressed(true); setTimeout(() => setPressed(false), 120); } }); }, [drag]);
  const mergedStyle: CSSProperties = { ...style, ...(pressed && whileTap ? { transform: `scale(${whileTap.scale ?? 1})` } : {}) };
  return <Component ref={ref} style={mergedStyle} {...props}>{children}</Component>;
}
export function useAnimation() { return (element: HTMLElement, target: Target, options?: AnimationOptions) => animate(element, target, options); }
