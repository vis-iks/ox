import { Injectable, computed, signal } from '@angular/core';
import { SPRINTS } from './data';
import type { Issue, Sprint } from './model';
import { pointsOf } from './names';
import { addDays, daysBetween, isoDay, today } from './words';

/** The sprints: which one runs, which come after it, and how the finished ones went. */
@Injectable()
export class Sprints {
  readonly all = signal<readonly Sprint[]>(SPRINTS);
  readonly running = computed(() => this.all().find(({ state }) => state === 'running') ?? null);
  /** What an issue can still go into. */
  readonly open = computed(() => this.all().filter(({ state }) => state !== 'closed'));
  readonly closed = computed(() => this.all().filter(({ state }) => state === 'closed'));

  get(id: string | null | undefined): Sprint | undefined {
    return this.all().find((sprint) => sprint.id === id);
  }
  save(sprint: Sprint): void {
    this.all.update((all) => all.map((own) => (own.id === sprint.id ? sprint : own)));
  }
  /** A new one after the last, two weeks long. */
  add(): string {
    const last = this.all().at(-1);
    const number = Math.max(0, ...this.all().map(({ name }) => Number(/\d+$/.exec(name)?.[0] ?? 0))) + 1;
    const from = last?.to && last.to >= today() ? addDays(last.to, 1) : today();
    const id = `s${number}-${this.all().length}`;
    this.all.update((all) => [...all, { id, name: `Sprint ${number}`, goal: '', state: 'planned', from, to: addDays(from, 13) }]);
    return id;
  }
  remove(id: string): void {
    this.all.update((all) => all.filter((sprint) => sprint.id !== id));
  }
}

/**
 * The points left at the end of each day of a sprint, from the start to today, and the even line to compare it with.
 * An issue counts as finished from its `done` on.
 */
export function burndown(sprint: Sprint, issues: readonly Issue[], now = today()): { readonly days: readonly string[]; readonly left: readonly (number | null)[]; readonly even: readonly number[] } {
  if (!sprint.from || !sprint.to) return { days: [], left: [], even: [] };
  const length = Math.max(1, daysBetween(sprint.from, sprint.to));
  // What was not finished in a closed sprint has moved on, but it was there.
  const total = sprint.planned ?? pointsOf(issues);
  const days = Array.from({ length: length + 1 }, (_, index) => addDays(sprint.from!, index));
  const left = days.map((day) => (day > now ? null : total - pointsOf(issues.filter(({ done }) => done && isoDay(new Date(done)) <= day))));
  return { days, left, even: days.map((_, index) => Math.round((total * (1 - index / length)) * 10) / 10) };
}
