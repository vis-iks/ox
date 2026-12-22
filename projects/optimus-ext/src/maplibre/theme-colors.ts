import type { DestroyRef } from '@angular/core';

/**
 * Theme colours for canvases that cannot read CSS (MapLibre paint, canvas-drawn marker images):
 * resolve a CSS colour — `var(--p-primary-color)`, a `color-mix(…)` of tokens — to `rgba(…)` at
 * render time, and hear when the theme changes so the caller can resolve again.
 *
 * Shared components may not inject `UiStore` (`dumb-components.spec.ts`), so the change is read
 * from the DOM itself: the dark class on `<html>`, and the preset's style sheet in `<head>`.
 */

let probeCanvas: CanvasRenderingContext2D | null | undefined;

function canvasContext(): CanvasRenderingContext2D | null {
  if (probeCanvas === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    probeCanvas = canvas.getContext('2d', { willReadFrequently: true });
  }
  return probeCanvas;
}

/**
 * `value` (any CSS colour, variables and `color-mix` included) as computed inside `host`, in
 * `rgba(r, g, b, a)` — the form MapLibre and a 2D canvas both accept. `fallback` when it cannot
 * be resolved (no DOM, no canvas).
 */
export function resolveCssColor(host: Element, value: string, fallback = 'rgba(128, 128, 128, 1)'): string {
  if (typeof document === 'undefined') return fallback;
  const probe = document.createElement('span');
  probe.style.display = 'none';
  probe.style.color = value;
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  if (!computed) return fallback;
  // A computed `color-mix()` or `oklch()` may stay in that notation; a canvas pixel flattens it to sRGB.
  const context = canvasContext();
  if (!context) return computed;
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = fallback;
  context.fillStyle = computed;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
  return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 1000) / 1000})`;
}

/**
 * Calls `onChange` (at most once per frame) whenever the theme may have changed: a class or style
 * on `<html>` (dark mode, density), or a style sheet added, removed or rewritten in `<head>` (a
 * preset or accent switch). Stops with `destroyRef`.
 */
export function observeTheme(destroyRef: DestroyRef, onChange: () => void): void {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  let frame = 0;
  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };
  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  destroyRef.onDestroy(() => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  });
}
