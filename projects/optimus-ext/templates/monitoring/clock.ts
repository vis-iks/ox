import { DestroyRef, Injectable, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { type TimeRange, absoluteRange, isRelative, presetOf, resolveRange } from 'optimus-ext/time-range';
import { Boards } from './boards';
import { Desk } from './desk';
import type { Span } from './model';
import { HOUR, MINUTE } from './noise';
import { stepFor } from './reckon';
import { HERE } from './words';

/** At most so many moments on a chart: more than that nobody can see. */
const MOMENTS = 190;
export const spanOf = (range: TimeRange, now: number, most = MOMENTS): Span => {
  const { from, to } = resolveRange(range, now) ?? { from: now - HOUR, to: now };
  return { from, to, step: stepFor(to - from, most) };
};
const rangeFrom = (from: string, to: string, zone: string): TimeRange => {
  const preset = presetOf(from, to);
  return { from, to, timezone: zone, ...(preset ? { preset } : {}) };
};
/** Seconds between two refreshes that somebody can choose. */
export const REFRESHES: readonly number[] = [0, 5, 10, 30, 60, 300];

/** The time that every panel shows, how often it is refreshed, and where the pointer is in it. */
@Injectable()
export class Clock {
  private readonly boards = inject(Boards);
  private readonly desk = inject(Desk);
  readonly zone = signal(HERE);
  readonly now = signal(Date.now());
  private readonly board = computed(() => this.desk.place().board);
  /** A dashboard opens with the time it was saved with. */
  readonly range = linkedSignal<string | undefined, TimeRange>({
    source: this.board,
    computation: (board, before) => {
      const own = untracked(() => this.boards.get(board));
      return own ? rangeFrom(own.from, own.to, untracked(this.zone)) : (before?.value ?? rangeFrom('now-6h', 'now', untracked(this.zone)));
    },
  });
  readonly refresh = linkedSignal<string | undefined, number>({ source: this.board, computation: (board, before) => untracked(() => this.boards.get(board))?.refresh ?? before?.value ?? 10 });
  /** Where you were before you looked closer. */
  private readonly past = linkedSignal<string | undefined, readonly TimeRange[]>({ source: this.board, computation: () => [] });
  readonly span = computed(() => spanOf(this.range(), this.now()), { equal: (a, b) => a.from === b.from && a.to === b.to });
  readonly live = computed(() => isRelative(this.range()));
  readonly closer = computed(() => this.past().length > 0);

  constructor() {
    let timer: ReturnType<typeof setInterval> | undefined;
    effect(() => {
      clearInterval(timer);
      const seconds = this.refresh();
      // A page that nobody looks at does not have to work.
      if (seconds) timer = setInterval(() => document.hidden || this.tick(), seconds * 1000);
    });
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  tick(): void {
    this.now.set(Date.now());
  }
  set(range: TimeRange): void {
    this.past.set([]);
    this.range.set({ ...range, timezone: this.zone() });
    this.tick();
  }
  setZone(zone: string): void {
    this.zone.set(zone);
    this.range.update((own) => ({ ...own, timezone: zone }));
  }
  /** Looks closer at a part of the time. */
  zoom(from: number, to: number): void {
    const [start, end] = [Math.min(from, to), Math.max(from, to)];
    if (end - start < MINUTE) return;
    this.past.update((all) => [...all, this.range()]);
    this.range.set(absoluteRange(Math.round(start / 1000) * 1000, Math.round(end / 1000) * 1000, this.zone()));
  }
  /** One step back from looking closer. */
  back(): void {
    const all = this.past();
    if (!all.length) return;
    this.range.set(all.at(-1)!);
    this.past.set(all.slice(0, -1));
  }
  /** Twice as much time around the middle. */
  widen(): void {
    const { from, to } = this.span();
    const half = (to - from) / 2;
    const end = Math.min(this.now(), to + half);
    this.past.update((all) => [...all, this.range()]);
    this.range.set(absoluteRange(Math.round(end - 4 * half), Math.round(end), this.zone()));
  }
  /** Half a screen earlier or later. */
  shift(way: -1 | 1): void {
    const { from, to } = this.span();
    const by = Math.min(way * ((to - from) / 2), this.now() - to);
    if (Math.abs(by) < 1000) return;
    this.range.set(absoluteRange(Math.round(from + by), Math.round(to + by), this.zone()));
  }
}
