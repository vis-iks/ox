import { Injectable, type WritableSignal, computed, signal } from '@angular/core';
import { injectScreen } from 'optimus-ext/app-shell';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { PEOPLE, VIEWERS } from './data-people';
import { FOLLOWS, NOTICES, OPENED, STARS } from './data-talk';
import type { Notice, Person, Place, Route, SpaceTab } from './model';

/** The form for a new page, with what is known already. */
export interface Making {
  readonly space?: string;
  readonly under?: string | null;
  readonly form?: string;
  readonly title?: string;
}
/** What stands at the side of a page. */
export type Side = 'contents' | 'talk' | 'about';

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}
type PerPerson = Readonly<Record<string, readonly string[]>>;

/** Everything around the pages: who looks, where they are, what they starred and follow, and what the app says. Your router and sign-in go here. */
@Injectable()
export class Desk {
  readonly people = PEOPLE;
  readonly viewer = signal<string>(VIEWERS[0].id);
  readonly me = computed(() => this.person(this.viewer()));
  readonly place = signal<Place>({ route: 'home' });
  /** Where to go back to from a page that is not about one page. */
  private readonly before = signal<Place>({ route: 'home' });

  readonly making = signal<Making | null>(null);
  /** The pages that get another place. */
  readonly moving = signal<readonly string[]>([]);
  /** The page whose readers and writers are chosen. */
  readonly sharing = signal<string | null>(null);
  /** The space to change; `''` for a new one. */
  readonly spacing = signal<string | null>(null);
  readonly searching = signal(false);
  /** What stands beside a page on a wide screen, and over it on a small one. */
  readonly side = signal<Side | null>(injectScreen().phone() ? null : 'contents');
  /** The words somebody chose, about to get a remark. */
  readonly quoting = signal<{ readonly page: string; readonly from: number; readonly to: number; readonly text: string } | null>(null);
  /** What was typed and not sent yet, by where it was typed. */
  readonly drafts = new Map<string, string>();

  private readonly starred = signal<PerPerson>(STARS);
  readonly stars = computed(() => this.starred()[this.viewer()] ?? []);
  readonly followed = signal<PerPerson>(FOLLOWS);
  readonly follows = computed(() => this.followed()[this.viewer()] ?? []);
  private readonly visited = signal<PerPerson>(OPENED);
  /** The pages you had open, the last one first. */
  readonly opened = computed(() => this.visited()[this.viewer()] ?? []);

  private readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly news = computed(() => this.notices().filter(({ to }) => to === this.viewer()));
  readonly unread = computed(() => this.news().filter(({ read }) => !read).length);
  readonly message = signal<SnackbarMessage | null>(null);
  private readonly made = signal(0);

  person(id: string): Person {
    return PEOPLE.find((own) => own.id === id) ?? { id, name: 'Somebody', role: '' };
  }

  go(place: Place): void {
    if (this.place().route !== place.route) this.before.set(this.place());
    this.place.set(place);
    if (place.page && !place.mode) this.visited.update((all) => ({ ...all, [this.viewer()]: [place.page!, ...this.opened().filter((own) => own !== place.page)].slice(0, 12) }));
  }
  show(route: Route): void {
    this.go({ route });
  }
  page(page: string, more: Partial<Place> = {}): void {
    this.go({ route: 'page', page, ...more });
  }
  space(space: string, tab?: SpaceTab): void {
    this.go({ route: 'space', space, tab });
  }
  /** Puts a second page beside the one you read. */
  beside(page: string | undefined): void {
    this.place.update((place) => ({ ...place, beside: page === place.page ? undefined : page }));
  }
  back(): void {
    this.go(this.before());
  }
  /** Looks through somebody else's eyes. What they may not see closes. */
  become(viewer: string): void {
    this.viewer.set(viewer);
    this.message.set(null);
    this.quoting.set(null);
    this.show('home');
  }

  star(page: string): void {
    this.starred.update((all) => ({ ...all, [this.viewer()]: toggled(this.stars(), page) }));
  }
  follow(page: string, on = !this.follows().includes(page), who = this.viewer()): void {
    this.followed.update((all) => ({ ...all, [who]: on ? [...new Set([...(all[who] ?? []), page])] : (all[who] ?? []).filter((own) => own !== page) }));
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
  tell(to: string, icon: string, title: string, body: string, place: Place): void {
    if (to !== this.viewer()) this.notices.update((all) => [{ id: `n-new-${this.next()}`, to, title, body, icon: `pi pi-${icon}`, place, at: new Date().toISOString(), read: false }, ...all]);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
export const toggled = (all: readonly string[], one: string): readonly string[] => (all.includes(one) ? all.filter((own) => own !== one) : [...all, one]);
