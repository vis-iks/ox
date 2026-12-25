import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { observeTheme, resolveCssColor } from 'optimus-ext/maplibre';
import { seedOf } from './noise';
import type { Severity, Tone } from './model';

/**
 * The hues of lines, in an order in which neighbours can be told apart, also by somebody who does not see red and
 * green. Each has a shade for light and one for dark.
 */
export const HUES = {
  blue: ['blue-600', 'blue-500'],
  orange: ['orange-500', 'orange-600'],
  teal: ['teal-600', 'teal-600'],
  yellow: ['yellow-600', 'yellow-600'],
  pink: ['pink-500', 'pink-500'],
  green: ['green-600', 'green-600'],
  violet: ['violet-600', 'violet-500'],
  sky: ['sky-600', 'sky-600'],
  red: ['red-500', 'red-500'],
  gray: ['surface-400', 'surface-500'],
} as const;
export type Hue = keyof typeof HUES;
const ORDER: readonly Hue[] = ['blue', 'orange', 'teal', 'yellow', 'pink', 'green', 'violet', 'sky'];
export const hueColour = (hue: string): string => { const [light, dark] = HUES[hue as Hue] ?? HUES.gray; return `light-dark(var(--p-${light}), var(--p-${dark}))`; };
/** What always has the same colour, wherever it is shown. */
const FIXED: Readonly<Record<string, Hue>> = {
  web: 'blue', search: 'teal', queue: 'yellow', seats: 'pink', orders: 'green', payments: 'orange', tickets: 'violet', mail: 'sky',
  'Night Ferries': 'blue', 'Swan Lake': 'orange', 'Comedy night': 'teal', 'Harbour Jazz': 'yellow', 'Cup final': 'pink',
  'db-1': 'blue', 'db-2': 'orange', error: 'red', warn: 'yellow', info: 'blue', debug: 'gray', failed: 'red', paid: 'green',
};
/** The hues for a set of lines: by what they are, and otherwise by their place among all of them. */
export function huesFor(names: readonly string[]): ReadonlyMap<string, Hue> {
  const own = new Map<string, Hue>();
  for (const name of names) if (FIXED[name]) own.set(name, FIXED[name]);
  let next = 0;
  for (const name of [...names].sort()) {
    if (own.has(name)) continue;
    // Skips what is taken already, as long as there are others.
    const free = ORDER.filter((hue) => ![...own.values()].includes(hue));
    own.set(name, free.length ? free[0] : ORDER[(seedOf(name) + next++) % ORDER.length]);
  }
  return own;
}

export const TONES: Readonly<Record<Tone, string>> = {
  good: 'light-dark(var(--p-green-600), var(--p-green-400))',
  warn: 'light-dark(var(--p-amber-600), var(--p-amber-400))',
  bad: 'light-dark(var(--p-red-600), var(--p-red-400))',
  info: 'light-dark(var(--p-blue-600), var(--p-blue-400))',
  none: 'var(--p-text-color)',
};
export const TONE_NAMES: readonly { readonly id: Tone; readonly name: string }[] = [{ id: 'good', name: 'Good' }, { id: 'warn', name: 'Careful' }, { id: 'bad', name: 'Bad' }, { id: 'info', name: 'Blue' }, { id: 'none', name: 'No colour' }];
export const SEVERITIES: Readonly<Record<Severity, { readonly name: string; readonly tone: Tone; readonly icon: string; readonly severity: 'danger' | 'warn' | 'info' }>> = {
  critical: { name: 'Critical', tone: 'bad', icon: 'pi pi-exclamation-circle', severity: 'danger' },
  warning: { name: 'Warning', tone: 'warn', icon: 'pi pi-exclamation-triangle', severity: 'warn' },
  info: { name: 'Info', tone: 'info', icon: 'pi pi-info-circle', severity: 'info' },
};

/** The colours of the theme for a canvas, which cannot read them itself. A change of theme is noticed. */
@Injectable()
export class Ink {
  private readonly known = new Map<string, string>();
  /** Goes up when the theme changes: what draws reads it, and draws again. */
  readonly turn = signal(0);
  private readonly seen = signal('');

  constructor() {
    this.seen.set(this.probe());
    observeTheme(inject(DestroyRef), () => {
      const now = this.probe();
      if (now === this.seen()) return;
      this.seen.set(now);
      this.known.clear();
      this.turn.update((all) => all + 1);
    });
  }
  private probe(): string {
    return ['var(--p-text-color)', 'var(--p-content-background)', 'var(--p-content-border-color)', 'light-dark(black, white)', 'var(--p-primary-color)'].map((own) => resolveCssColor(document.documentElement, own)).join();
  }
  of(colour: string, share = 1): string {
    this.turn();
    if (!this.known.has(colour)) this.known.set(colour, resolveCssColor(document.documentElement, colour));
    const own = this.known.get(colour)!;
    return share === 1 ? own : own.replace(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/, (_, r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${Number(a) * share})`);
  }
}
