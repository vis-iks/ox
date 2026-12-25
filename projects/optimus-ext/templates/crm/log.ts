import { Injectable, computed, signal } from '@angular/core';
import { ACTIVITIES } from './data-work';
import { type Activity, ME, type Ref } from './model';

export type NewActivity = Partial<Activity> & Pick<Activity, 'kind' | 'about' | 'title'>;
const byDue = (a: Activity, b: Activity): number => a.due!.localeCompare(b.due!);

/** Everything that was said, sent and changed, and everything that still has to be done. */
@Injectable()
export class Log {
  readonly all = signal<readonly Activity[]>(ACTIVITIES);
  /** What still has to be done, the first one first. */
  readonly planned = computed(() => this.all().filter(({ due, done }) => due && !done).sort(byDue));
  private readonly made = signal(0);

  /** What happened at a record, the last one first. */
  of(ref: Ref): readonly Activity[] {
    return this.all().filter(({ about, done }) => done && about.includes(ref)).sort((a, b) => b.done!.localeCompare(a.done!));
  }
  next(ref: Ref): Activity | undefined {
    return this.planned().find(({ about }) => about.includes(ref));
  }
  /** The last time somebody spoke to them or wrote them. */
  last(ref: Ref): string | null {
    return this.of(ref).find(({ kind }) => kind === 'email' || kind === 'call' || kind === 'meeting')?.done ?? null;
  }

  /** Something that happened, or with a `due` something to do. */
  add(activity: NewActivity): Activity {
    const at = new Date().toISOString();
    const own: Activity = { html: '', author: ME, owner: ME, due: null, done: activity.due ? null : at, made: at, ...activity, id: `own${this.count()}` };
    this.all.update((all) => [...all, own]);
    return own;
  }
  event(about: readonly Ref[], icon: string, title: string, done = new Date().toISOString()): void {
    this.add({ kind: 'event', about, title, icon: `pi pi-${icon}`, done });
  }
  change(id: string, patch: Partial<Activity>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** Takes it away and gives the way back. */
  remove(ids: readonly string[]): () => void {
    const gone = this.all().filter(({ id }) => ids.includes(id));
    this.all.update((all) => all.filter(({ id }) => !ids.includes(id)));
    return () => this.all.update((all) => [...all, ...gone]);
  }
  /** Shows what was at one record at another one. */
  move(from: Ref, to: Ref): void {
    this.all.update((all) => all.map((own) => (own.about.includes(from) ? { ...own, about: [...new Set(own.about.map((ref) => (ref === from ? to : ref)))] } : own)));
  }

  private count(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
