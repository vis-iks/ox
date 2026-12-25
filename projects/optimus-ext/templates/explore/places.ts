import { DestroyRef, Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { type LngLat, type LngLatBox, type MapInset, type MapPlace, boxContains, boxOf, cameraBox, formatLngLat, haversineDistance, parseCoordinates } from 'optimus-ext/geo';
import type { OxMap } from 'optimus-ext/map';
import type { OxMapShell } from 'optimus-ext/map-shell';
import { type About, HOME, KINDS, ME, type Photo, type Review, SPOTS, type Spot, WORK } from './data';
import { openState } from './hours';
import { addressAt, type Filters, type Label, NO_FILTERS, type PlaceDraft, type PlaceTab, type SavedList, scoreOf, type Sharing, type Sort } from './model';
import { Notices } from './notice';
import { STREETS } from './streets';

/** Every place, what is on the map and in the panel, your lists and your reviews. Your API goes here. */
@Injectable()
export class Places {
  private readonly notices = inject(Notices);
  readonly map = signal<OxMap | null>(null);
  readonly shell = signal<OxMapShell | null>(null);
  readonly now = signal(new Date());

  // What is open.
  readonly panel = signal<string | null>('explore');
  readonly spots = signal<readonly Spot[]>(SPOTS);
  readonly selected = signal<string | null>(null);
  readonly hovered = signal<string | null>(null);
  readonly tab = linkedSignal<string | null, PlaceTab>({ source: this.selected, computation: () => 'overview' });
  readonly place = computed(() => this.spot(this.selected()));
  /** A point on the map with nothing on it. */
  readonly pin = signal<Label | null>(null);
  readonly sharing = signal<Sharing | null>(null);
  /** The photos in the viewer, and the one that shows. */
  readonly viewing = signal<{ readonly title: string; readonly photos: readonly Photo[]; readonly index: number } | null>(null);
  readonly draft = signal<PlaceDraft | null>(null);
  /** The changes you suggested, until somebody has looked at them. */
  readonly suggested = signal<ReadonlySet<string>>(new Set());

  // Finding.
  readonly text = linkedSignal(() => this.place()?.title ?? this.term());
  /** What the list is searched for; empty shows everything in the picked categories. */
  readonly term = signal('');
  readonly kinds = signal<readonly string[]>([]);
  readonly filters = signal<Filters>(NO_FILTERS);
  readonly sort = signal<Sort>('best');
  /** Only what is in this part of the map. */
  readonly area = signal<LngLatBox | null>(null);
  readonly looking = signal(false);
  readonly suggestions = signal<readonly MapPlace[]>([]);
  private readonly recentIds = signal<readonly string[]>(['rijks', 'kade', 'noord']);
  readonly recent = computed(() => this.recentIds().flatMap((id) => this.spot(id) ?? []));
  readonly filterCount = computed(() => Number(this.filters().open) + Number(this.filters().rating > 0) + Number(this.filters().prices.length > 0));
  readonly found = computed(() => {
    const [term, kinds, filters, area, now] = [this.term().toLowerCase(), this.kinds(), this.filters(), this.area(), this.now()];
    const score = (it: Spot): number => scoreOf(it.data).mean;
    return this.spots()
      .filter((it) => (!kinds.length || kinds.includes(it.category ?? '')) && (!term || `${it.title} ${it.category} ${it.data.kind} ${it.data.text}`.toLowerCase().includes(term)))
      .filter((it) => (!filters.open || openState(it.data.hours, now).open) && score(it) >= filters.rating && (!filters.prices.length || filters.prices.includes(it.data.price)))
      .filter((it) => !area || boxContains(area, it.position))
      .sort((a, b) => ({ best: score(b) + Math.log10(scoreOf(b.data).count) / 4 - score(a) - Math.log10(scoreOf(a.data).count) / 4, distance: this.away(a) - this.away(b), rating: score(b) - score(a), reviews: scoreOf(b.data).count - scoreOf(a.data).count })[this.sort()]);
  });

  // Keeping.
  readonly home = signal<Label>({ name: 'Home', address: 'Marnixstraat 188', position: HOME });
  readonly work = signal<Label>({ name: 'Work', address: 'Nieuwe Herengracht 20', position: WORK });
  readonly lists = signal<readonly SavedList[]>([
    { id: 'go', name: 'Want to go', icon: 'pi pi-flag', color: 'var(--p-green-500)', shared: false, places: [{ id: 'saffraan', note: 'For the birthday in March' }, { id: 'foto', note: '' }, { id: 'nacht', note: 'Thursday is jazz' }] },
    { id: 'like', name: 'Favourites', icon: 'pi pi-heart', color: 'var(--p-pink-500)', shared: false, places: [{ id: 'vondel', note: '' }, { id: 'kade', note: 'Sit outside' }, { id: 'boek', note: '' }] },
    { id: 'visit', name: 'When my parents visit', icon: 'pi pi-users', color: 'var(--p-sky-500)', shared: true, places: [{ id: 'hortus', note: 'Closes at five' }, { id: 'rijks', note: '' }, { id: 'markt', note: 'Book on time' }, { id: 'gracht', note: 'Ask for the back' }] },
  ]);
  readonly openList = signal<string | null>(null);
  readonly hiddenLists = signal<ReadonlySet<string>>(new Set());
  /** The lists that the open place is in. */
  readonly kept = computed(() => this.lists().filter((list) => list.places.some((own) => own.id === this.selected())).map((list) => list.id));
  /** Unsent reviews per place: they wait here when you look at something else. */
  readonly drafts = signal<Readonly<Record<string, { readonly stars: number; readonly text: string; readonly photos: readonly Photo[] }>>>({});
  readonly helpful = signal<ReadonlySet<string>>(new Set());
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  private readonly made = signal(0);

  constructor() {
    const clock = setInterval(() => this.now.set(new Date()), 30_000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(clock);
      clearTimeout(this.timer());
    });
  }

  spot(id: string | null): Spot | null {
    return this.spots().find((it) => it.id === id) ?? null;
  }

  /** Metres from the middle of town, where the example thinks you are. */
  away(it: { readonly position: LngLat }): number {
    return haversineDistance(this.home().position, it.position);
  }

  /** Suggests while you type: kinds of places, places, streets, and coordinates. */
  suggest(text: string): void {
    clearTimeout(this.timer());
    const words = text.trim().toLowerCase();
    this.looking.set(!!words);
    if (!words) {
      this.suggestions.set([]);
      if (this.term()) this.reset();
      return;
    }
    this.timer.set(setTimeout(() => {
      this.suggestions.set(this.matches(text));
      this.looking.set(false);
    }, 250));
  }

  /** Kinds of places, places, streets and coordinates that fit the words. */
  matches(text: string): readonly MapPlace[] {
    const words = text.trim().toLowerCase();
    if (!words) return [];
    const streets = new Map(STREETS.filter((street) => street.name.toLowerCase().includes(words)).map((street) => [street.name, street]));
    const point = parseCoordinates(text);
    return [
      ...(point.ok ? [{ id: `at:${point.position.join()}`, title: formatLngLat(point.position), position: point.position, icon: 'pi pi-map-marker', subtitle: addressAt(point.position) }] : []),
      ...KINDS.filter((kind) => kind.label.toLowerCase().includes(words)).map((kind): MapPlace => ({ id: `kind:${kind.id}`, title: kind.label, position: this.home().position, icon: kind.icon, color: kind.color, subtitle: 'Show all of them' })),
      ...this.spots().filter((it) => `${it.title} ${it.data.kind}`.toLowerCase().includes(words)).slice(0, 6).map(({ id, title, subtitle, icon, color, address, position }): MapPlace => ({ id, title, subtitle, icon, color, address, position })),
      ...[...streets.values()].slice(0, 4).map((street): MapPlace => ({ id: `street:${street.name}`, title: street.name, subtitle: 'Street in Amsterdam', icon: 'pi pi-map', position: street.path[Math.floor(street.path.length / 2)] })),
    ];
  }

  /** What Back in a place or a pin goes to. */
  readonly backTo = computed(() => (this.term() ? `Results for "${this.term()}"` : 'All places'));

  /** Puts the place or pin away, to the list it came from. */
  back(): void {
    this.shell()?.returnFocus();
    this.selected.set(null);
    this.pin.set(null);
    this.text.set(this.term());
  }

  /** A suggestion was picked. */
  choose(pick: MapPlace): void {
    const kind = pick.id.startsWith('kind:') ? pick.id.slice(5) : '';
    if (kind) {
      this.selected.set(null);
      this.term.set('');
      this.text.set('');
      this.kinds.set([kind]);
    } else if (this.spot(pick.id)) this.show(pick.id);
    else this.drop(pick.position, pick.id.startsWith('street:') ? pick.title : undefined);
  }

  /** Lists everything that fits the words. */
  search(text: string): void {
    this.selected.set(null);
    this.pin.set(null);
    this.kinds.set([]);
    this.term.set(text.trim());
  }

  reset(): void {
    this.selected.set(null);
    this.pin.set(null);
    this.term.set('');
    this.kinds.set([]);
    this.filters.set(NO_FILTERS);
    this.area.set(null);
  }

  /** Lists what is in this part of the map. */
  searchHere(): void {
    const map = this.map();
    this.selected.set(null);
    this.area.set(map ? cameraBox(map.controller.camera(), map.controller.element()) : null);
  }

  /** Opens a place, beside the map and on it. */
  show(id: string): void {
    const it = this.spot(id);
    if (!it) return;
    this.pin.set(null);
    this.panel.set('explore');
    this.shell()?.folded.set(false);
    this.selected.set(id);
    this.recentIds.update((ids) => [id, ...ids.filter((own) => own !== id)].slice(0, 6));
    this.fly(it.position, 15.4);
  }

  /** Puts a pin on the map, with the address of what is there. */
  drop(position: LngLat, name?: string): void {
    this.selected.set(null);
    this.pin.set({ name: name ?? 'Dropped pin', address: name ? 'Amsterdam' : addressAt(position), position });
    this.panel.set('explore');
    this.shell()?.folded.set(false);
    if (name) this.fly(position, 15);
  }

  /** Lists what is within a few minutes' walk of a point. */
  near(at: LngLat): void {
    this.reset();
    this.sort.set('distance');
    const [west, south, east, north] = [at[0] - 0.0095, at[1] - 0.0055, at[0] + 0.0095, at[1] + 0.0055];
    this.area.set([[west, south], [east, north]]);
    this.frame([[west, south], [east, north]]);
  }

  /** Changes what is there, or starts with a new one at a point. */
  edit(it: Spot | null, at?: LngLat): void {
    const data = it?.data;
    this.draft.set({ id: it?.id ?? null, title: it?.title ?? '', category: it?.category ?? KINDS[0].id, address: it?.address ?? (at ? addressAt(at) : ''), phone: data?.phone ?? '', website: data?.website ?? '', closed: false, note: '', position: it?.position ?? at ?? this.home().position });
  }

  fly(position: LngLat, zoom: number): void {
    this.map()?.controller.frameCamera({ center: position, zoom }, { inset: this.clear() });
  }

  /** The part of the map that nothing lies over, on a phone too. */
  private clear(): MapInset {
    return this.shell()?.coverInset(56) ?? { left: 56, right: 56, top: 56, bottom: 56 };
  }

  /** Fits a set of positions into the free part of the map. */
  frame(positions: readonly LngLat[]): void {
    const box = boxOf(positions);
    if (box) this.map()?.controller.frameCamera({ center: positions[0], zoom: 14, bounds: box }, { inset: this.clear() });
  }

  // Lists.
  /** Puts a place in exactly these lists. */
  keep(id: string, lists: readonly string[]): void {
    const before = this.lists();
    this.lists.update((all) => all.map((list) => {
      const has = list.places.some((own) => own.id === id);
      return has === lists.includes(list.id) ? list : { ...list, places: has ? list.places.filter((own) => own.id !== id) : [{ id, note: '' }, ...list.places] };
    }));
    const added = this.lists().find((list, index) => list.places.length > before[index].places.length);
    const removed = before.find((list, index) => list.places.length > this.lists()[index].places.length);
    if (added ?? removed) this.notices.say(added ? `Saved in ${added.name}` : `Taken out of ${removed!.name}`, () => this.lists.set(before));
  }

  changeList(id: string, patch: Partial<SavedList>): void {
    this.lists.update((all) => all.map((list) => (list.id === id ? { ...list, ...patch } : list)));
  }

  addList(name: string, icon = 'pi pi-bookmark', color = 'var(--p-amber-500)'): string {
    const id = `list-${this.next()}`;
    this.lists.update((all) => [...all, { id, name, icon, color, shared: false, places: [] }]);
    return id;
  }

  removeList(id: string): void {
    const before = this.lists();
    this.lists.set(before.filter((list) => list.id !== id));
    this.notices.say(`${before.find((list) => list.id === id)?.name} is gone`, () => this.lists.set(before));
  }

  // Reviews.
  own(it: Spot): Review | undefined {
    return it.data.reviews.find((review) => review.author === ME);
  }

  review(id: string, stars: number, text: string, photos: readonly Photo[]): void {
    const own: Review = { id: `${id}-own`, author: ME, stars, text: text.trim(), photos, at: new Date().toISOString(), helpful: 0 };
    this.change(id, (about) => ({ reviews: [own, ...about.reviews.filter((review) => review.author !== ME)], photos: [...photos, ...about.photos.filter((photo) => photo.by !== ME)] }));
    this.drafts.update(({ [id]: _, ...rest }) => rest);
    this.notices.say('Thanks, your review is on the page');
  }

  removeReview(id: string): void {
    const before = this.spots();
    this.change(id, (about) => ({ reviews: about.reviews.filter((review) => review.author !== ME) }));
    this.notices.say('Your review is gone', () => this.spots.set(before));
  }

  thank(id: string): void {
    this.helpful.update((all) => new Set(all.has(id) ? [...all].filter((own) => own !== id) : [...all, id]));
  }

  // Changing the map.
  /** Sends the form: a change waits for a check, a new place shows for you at once. */
  propose(draft: PlaceDraft): void {
    this.draft.set(null);
    if (draft.id) {
      this.suggested.update((all) => new Set([...all, draft.id!]));
      this.notices.say('Thanks. Somebody checks it, usually within a day', () => this.withdraw(draft.id!));
      return;
    }
    const kind = KINDS.find((own) => own.id === draft.category) ?? KINDS[0];
    const id = `own-${this.next()}`;
    const about: About = { kind: kind.label, price: 0, hours: Array.from({ length: 7 }, () => []), peak: 14, phone: draft.phone || undefined, website: draft.website || undefined, text: draft.note, facilities: [], votes: [0, 0, 0, 0, 0], photos: [], reviews: [] };
    this.spots.update((all) => [...all, { id, title: draft.title, category: kind.id, subtitle: kind.label, icon: kind.icon, color: kind.color, address: draft.address, position: draft.position, data: about }]);
    this.suggested.update((all) => new Set([...all, id]));
    this.show(id);
    this.notices.say('Added. Only you see it until it is checked', () => {
      this.selected.set(null);
      this.spots.update((all) => all.filter((it) => it.id !== id));
    });
  }

  withdraw(id: string): void {
    this.suggested.update((all) => new Set([...all].filter((own) => own !== id)));
  }

  change(id: string, edit: (about: About) => Partial<About>): void {
    this.spots.update((all) => all.map((it) => (it.id === id ? { ...it, data: { ...it.data, ...edit(it.data) } } : it)));
  }

  share(title: string, text: string, path: string): void {
    this.sharing.set({ title, text, path });
  }

  private next(): number {
    const own = this.made();
    this.made.set(own + 1);
    return own;
  }
}
