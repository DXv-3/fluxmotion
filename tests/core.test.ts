import { describe, expect, it, vi } from 'vitest';
import { eases, interpolate, renderTarget, springProgress } from '../src/index';

describe('core animation primitives', () => {
  it('interpolates numbers and preserves units', () => {
    expect(interpolate(0, 100, 0.25)).toBe('25');
    expect(interpolate('10px', '30px', 0.5)).toBe('20px');
  });
  it('settles a spring near its target', () => {
    expect(springProgress(0, { type: 'spring' })).toBe(0);
    expect(springProgress(2.5, { type: 'spring', stiffness: 180, damping: 22 })).toBeCloseTo(1, 2);
  });
  it('renders transforms without layout properties', () => {
    const element = document.createElement('div');
    renderTarget(element, { x: 100, y: '20px', opacity: 0.5 });
    expect(element.style.transform).toBe('translateX(100px) translateY(20px)');
    expect(element.style.opacity).toBe('0.5');
    expect(element.style.willChange).toContain('transform');
  });
  it('has monotonic easing endpoints', () => {
    expect(eases.easeInOut(0)).toBe(0); expect(eases.easeInOut(1)).toBe(1);
    expect(eases.easeOut(0.5)).toBeGreaterThan(0.5);
  });
});
