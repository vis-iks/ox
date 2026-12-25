import { Injectable, type WritableSignal, computed, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { ELSEWHERE, FIRST_STEPS, LAST_STEPS, LEAVE_KINDS, SITES, TEAMS, VIEWERS } from './data';
import { NOTICES } from './data-work';
import { type Holiday, holidaysOf } from './days';
import type { Half, LeaveKind, LeaveKindId, Notice, Page, Place, Site, Step, Tab, Team, Where } from './model';
import { today } from './words';

/** The form for leave, with what is known already. With an `id` it changes one. */
export interface Asking {
  readonly id?: string;
  readonly person: string;
  readonly from?: string;
  readonly to?: string;
  readonly kind?: LeaveKindId;
  readonly half?: Half;
  readonly note?: string;
}
/** The form for somebody new, filled in for a candidate. */
export interface Adding {
  readonly candidate?: string;
  readonly name?: string;
  readonly role?: string;
  readonly team?: string;
  readonly lead?: string;
  readonly place?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly privateEmail?: string;
  readonly hours?: number;
}

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Everything around the people: who looks, where they are, what the company agreed on, and what the page says. Your router and sign-in go here. */
@Injectable()
export class Office {
  readonly viewer = signal<string>(VIEWERS[0].id);
  readonly access = computed(() => VIEWERS.find(({ id }) => id === this.viewer())?.access ?? 'member');
  readonly place = signal<Place>({ page: 'home' });

  readonly teams = signal<readonly Team[]>(TEAMS);
  readonly sites = signal<readonly Site[]>(SITES);
  readonly kinds = signal<readonly LeaveKind[]>(LEAVE_KINDS);
  readonly first = signal<readonly Step[]>(FIRST_STEPS);
  readonly last = signal<readonly Step[]>(LAST_STEPS);
  /** Public holidays on which everybody works after all. */
  readonly worked = signal<readonly string[]>(['liberation']);
  /** Days on which the company is closed. */
  readonly closed = signal<readonly Holiday[]>([]);
  /** Every day that nobody has to work, with why; a year back and two ahead. */
  readonly free = computed<ReadonlyMap<string, string>>(() => {
    const year = Number(today().slice(0, 4));
    const all = [year - 1, year, year + 1, year + 2].flatMap(holidaysOf).filter(({ id }) => !this.worked().includes(id));
    return new Map([...all, ...this.closed()].map(({ day, name }) => [day, name]));
  });

  /** What the maps are drawn on. `null` is a plain ground. */
  readonly basemap = signal<string | null>('https://tiles.openfreemap.org/styles/liberty');

  readonly asking = signal<Asking | null>(null);
  readonly adding = signal<Adding | null>(null);
  /** Whose job, team, contract or pay is about to change. */
  readonly changing = signal<string | null>(null);
  /** Who is about to leave the company. */
  readonly leaving = signal<string | null>(null);
  /** The paper to sign. */
  readonly signing = signal<string | null>(null);
  readonly searching = signal(false);
  /** What was typed and not sent yet, by where it was typed. */
  readonly drafts = new Map<string, string>();

  private readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly news = computed(() => this.notices().filter(({ to }) => to === this.viewer()));
  readonly unread = computed(() => this.news().filter(({ read }) => !read).length);
  readonly message = signal<SnackbarMessage | null>(null);
  private readonly made = signal(0);

  show(page: Page): void {
    this.place.set({ page });
  }
  person(person: string, tab?: Tab): void {
    this.place.set({ page: 'people', person, tab });
  }
  candidate(candidate: string): void {
    this.place.set({ page: 'hiring', candidate });
  }
  back(): void {
    this.place.update(({ page }) => ({ page }));
  }
  /** Looks through somebody else's eyes. What they may not see closes. */
  become(viewer: string): void {
    this.viewer.set(viewer);
    this.message.set(null);
    this.show('home');
  }

  team(id: string): Team {
    return this.teams().find((own) => own.id === id) ?? this.teams()[0];
  }
  /** Every place somebody can work, for a list to choose from. */
  readonly wheres = computed(() => [...this.sites().map(({ id, name, kind }) => ({ id, name, icon: kind === 'Workshop' ? 'pi pi-wrench' : 'pi pi-building' })), ...ELSEWHERE]);
  where(id: Where | null | undefined): { readonly id: string; readonly name: string; readonly icon: string } | undefined {
    return this.wheres().find((own) => own.id === id);
  }
  kind(id: LeaveKindId): LeaveKind {
    return this.kinds().find((own) => own.id === id)!;
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
  read(ids?: readonly string[], read = true): void {
    this.notices.update((all) => all.map((own) => (own.to === this.viewer() && (!ids || ids.includes(own.id)) ? { ...own, read } : own)));
  }
  /** Tells somebody else; they see it when you look through their eyes. */
  tell(to: string | null, icon: string, title: string, body: string, place: Place): void {
    if (to && to !== this.viewer()) this.notices.update((all) => [{ id: `n-${this.next()}`, to, title, body, icon: `pi pi-${icon}`, place, at: new Date().toISOString(), read: false }, ...all]);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
