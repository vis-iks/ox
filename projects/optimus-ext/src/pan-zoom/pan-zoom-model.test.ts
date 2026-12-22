import { describe, expect, it } from 'vitest';
import { boundsOf, centerOn, fitBounds, minimapPoint, minimapWorld, panByKey, pinchView, revealBounds, visibleWorld, zoomAt } from './pan-zoom-model';

describe('viewport geometry', () => {
  it('zooms about a screen point, keeping the world point under it', () => {
    const view = zoomAt({ x: 10, y: 20, k: 1 }, 2, { x: 110, y: 120 });
    expect(view.k).toBe(2);
    // World point (100, 100) was at (110, 120); it still is.
    expect(100 * view.k + view.x).toBeCloseTo(110);
    expect(100 * view.k + view.y).toBeCloseTo(120);
  });

  it('clamps the zoom to its limits', () => {
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 100, { x: 0, y: 0 }, { min: 0.5, max: 2 }).k).toBe(2);
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 0.01, { x: 0, y: 0 }, { min: 0.5, max: 2 }).k).toBe(0.5);
  });

  it('fits bounds centred inside the padding, never above 100 %', () => {
    const view = fitBounds({ x: 0, y: 0, width: 200, height: 100 }, { width: 448, height: 448 }, 24);
    expect(view.k).toBe(1);
    expect(view.x).toBe(124);
    expect(view.y).toBe(174);
    const small = fitBounds({ x: 100, y: 0, width: 800, height: 100 }, { width: 448, height: 300 }, 24);
    expect(small.k).toBeCloseTo(0.5);
    expect(100 * small.k + small.x).toBeCloseTo(24);
  });

  it('reports the visible world rectangle and centres on a point', () => {
    expect(visibleWorld({ x: -100, y: -50, k: 2 }, { width: 400, height: 200 })).toEqual({ x: 50, y: 25, width: 200, height: 100 });
    const view = centerOn({ x: 0, y: 0, k: 2 }, { x: 50, y: 50 }, { width: 400, height: 200 });
    expect(view).toEqual({ x: 100, y: 0, k: 2 });
  });

  it('pans only as far as needed to reveal a rectangle', () => {
    const view = { x: 0, y: 0, k: 1 };
    expect(revealBounds(view, { x: 20, y: 20, width: 50, height: 50 }, { width: 300, height: 300 })).toBe(view);
    expect(revealBounds(view, { x: 400, y: 20, width: 50, height: 50 }, { width: 300, height: 300 })).toEqual({ x: -166, y: 0, k: 1 });
  });

  it('bounds a set of rectangles', () => {
    expect(boundsOf([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    expect(boundsOf([{ x: 0, y: 10, width: 10, height: 10 }, { x: -5, y: 0, width: 5, height: 5 }])).toEqual({ x: -5, y: 0, width: 15, height: 20 });
  });

  it('zooms and pans with two fingers, keeping the world point under the midpoint', () => {
    const from = [{ x: 100, y: 100 }, { x: 200, y: 100 }] as const;
    const to = [{ x: 90, y: 110 }, { x: 290, y: 110 }] as const;
    const view = pinchView({ x: 0, y: 0, k: 1 }, from, to);
    expect(view.k).toBe(2);
    // The world point that was under (150, 100) is under (190, 110) now.
    expect(150 * view.k + view.x).toBeCloseTo(190);
    expect(100 * view.k + view.y).toBeCloseTo(110);
    expect(pinchView({ x: 0, y: 0, k: 1 }, from, [{ x: 0, y: 0 }, { x: 900, y: 0 }], { min: 0.5, max: 2 }).k).toBe(2);
  });

  it('pans by an arrow key and ignores other keys', () => {
    expect(panByKey({ x: 0, y: 0, k: 1 }, 'ArrowRight', 10)).toEqual({ x: -10, y: 0, k: 1 });
    expect(panByKey({ x: 0, y: 0, k: 1 }, 'a')).toBeNull();
  });

  it('frames a minimap in its own aspect and maps a press back to the world', () => {
    const world = minimapWorld([{ x: 0, y: 0, width: 100, height: 100 }], { x: 0, y: 0, width: 50, height: 50 });
    expect(world.width / world.height).toBeCloseTo(1.6);
    expect(minimapPoint({ x: 10, y: 20, width: 100, height: 50 }, { x: 0.5, y: 0.5 })).toEqual({ x: 60, y: 45 });
  });
});
