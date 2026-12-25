import { Injectable, computed, inject, signal } from '@angular/core';
import { makePhotos } from './data';
import { Desk, keep } from './desk';
import type { Edit, Photo, Spot } from './model';
import { sizeAfter } from './tones';
import { DAY, addDays, count, daysBetween, longDay, sum } from './words';

/** How long something stays in the bin. */
export const BIN_DAYS = 30;
/** What the plan holds. */
export const PLAN = 200e9;

/** A photo as the grid wants it: with the size it has after cropping. */
export interface Tile {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly at: number;
  readonly photo: Photo;
}
const tiles = new WeakMap<Photo, Tile>();
/** The same tile for the same photo, so the grid only draws what changed. */
export function tileOf(photo: Photo): Tile {
  const known = tiles.get(photo);
  if (known) return known;
  const own: Tile = { id: photo.id, ...sizeAfter(photo.width, photo.height, photo.edit), at: photo.at.getTime(), photo };
  tiles.set(photo, own);
  return own;
}
const newest = (a: Photo, b: Photo): number => b.at.getTime() - a.at.getTime();

/** Every photo and video, and what can happen to them. Your API goes here. */
@Injectable()
export class Library {
  private readonly desk = inject(Desk);
  /** The newest first. */
  readonly photos = signal<readonly Photo[]>(makePhotos());
  /** Whether what your partner took is in between. */
  readonly partner = signal(true);
  /** Which one is on top of a stack, when it is not the first. */
  private readonly tops = signal<ReadonlyMap<string, string>>(new Map());

  private readonly byId = computed(() => new Map(this.photos().map((own) => [own.id, own])));
  /** Everything you can see: not in the bin, not locked away. */
  readonly live = computed(() => this.photos().filter((own) => !own.binned && !own.locked && (own.owner === 'me' || (own.owner === 'jonas' && this.partner()))));
  readonly mine = computed(() => this.live().filter(({ owner }) => owner === 'me'));
  readonly stacks = computed(() => {
    const all = new Map<string, Photo[]>();
    for (const own of this.live()) if (own.stack) all.set(own.stack, [own, ...(all.get(own.stack) ?? [])]);
    return all;
  });
  /** The timeline: of each stack only the one on top. */
  readonly timeline = computed(() => this.live().filter((own) => !own.archived && this.isTop(own)));
  readonly favourites = computed(() => this.live().filter(({ favourite }) => favourite));
  readonly archive = computed(() => this.live().filter(({ archived }) => archived));
  readonly locked = computed(() => this.photos().filter(({ locked, binned }) => locked && !binned));
  readonly bin = computed(() => this.photos().filter(({ binned }) => binned).sort((a, b) => b.binned!.getTime() - a.binned!.getTime()));
  /** Only what you keep yourself counts. */
  readonly used = computed(() => sum(this.photos().filter(({ owner }) => owner === 'me').map(({ bytes }) => bytes)));

  photo(id: string | null | undefined): Photo | undefined {
    return id ? this.byId().get(id) : undefined;
  }
  /** In the order of the ids, without what is gone. */
  of(ids: readonly string[]): readonly Photo[] {
    return ids.flatMap((id) => this.photo(id) ?? []);
  }
  topOf(stack: string): Photo | undefined {
    const all = this.stacks().get(stack);
    return all?.find(({ id }) => id === this.tops().get(stack)) ?? all?.[0];
  }
  isTop(photo: Photo): boolean {
    return !photo.stack || this.topOf(photo.stack)?.id === photo.id;
  }
  /** A photo, and those under it when it is the top of a stack. What you do to a stack happens to all of it. */
  whole(ids: readonly string[]): readonly string[] {
    return [...new Set(ids.flatMap((id) => { const own = this.photo(id); return own?.stack && this.isTop(own) ? (this.stacks().get(own.stack) ?? [own]).map((one) => one.id) : [id]; }))];
  }

  /** Changes a few and leaves the way back. Photos of others stay as they are. */
  change(ids: readonly string[], how: Partial<Photo> | ((photo: Photo) => Partial<Photo>)): () => void {
    const back = keep(this.photos, this.tops);
    const these = new Set(ids);
    this.photos.update((all) => all.map((own) => (these.has(own.id) && own.owner === 'me' ? { ...own, ...(typeof how === 'function' ? how(own) : how) } : own)));
    return back;
  }
  private told(ids: readonly string[], how: Parameters<Library['change']>[1], text: string): void {
    this.desk.undoable(text, this.change(ids, how));
  }

  favourite(ids: readonly string[], on: boolean): void {
    this.told(ids, { favourite: on }, on ? `${words(ids)} added to favourites` : `${words(ids)} no longer in favourites`);
  }
  toArchive(ids: readonly string[], on: boolean): void {
    this.told(this.whole(ids), { archived: on }, on ? `${words(ids)} moved to the archive` : `${words(ids)} back in the timeline`);
  }
  toBin(ids: readonly string[]): void {
    this.told(this.whole(ids), { binned: new Date() }, `${words(this.whole(ids))} moved to the bin`);
  }
  restore(ids: readonly string[]): void {
    this.told(ids, { binned: undefined }, `${words(ids)} put back`);
  }
  /** For good: this is the one thing without a way back, so the page asks first. */
  erase(ids: readonly string[]): void {
    const these = new Set(ids);
    this.photos.update((all) => all.filter(({ id }) => !these.has(id)));
    this.desk.say(`${words(ids)} deleted for good`);
  }
  lock(ids: readonly string[], on: boolean): void {
    this.told(this.whole(ids), { locked: on }, on ? `${words(ids)} moved to the locked folder` : `${words(ids)} back in the timeline`);
  }
  describe(id: string, about: string): void {
    this.change([id], { about: about.trim() });
  }
  /** Moves the first one to a moment, and the others with it, so the time between them stays. */
  setDate(ids: readonly string[], at: Date): void {
    const all = this.of(ids).filter(({ owner }) => owner === 'me');
    if (!all.length) return;
    const by = at.getTime() - Math.min(...all.map((own) => own.at.getTime()));
    const back = this.change(ids, (own) => ({ at: new Date(own.at.getTime() + by) }));
    this.photos.update((list) => [...list].sort(newest));
    this.desk.undoable(all.length > 1 ? `${words(ids)} moved, the first to ${longDay(at)}` : `Date changed to ${longDay(at)}`, back);
  }
  setSpot(ids: readonly string[], spot: Spot | undefined): void {
    this.told(ids, { spot }, spot ? `${words(ids)} moved to ${spot.name}` : `Place removed from ${words(ids).toLowerCase()}`);
  }
  /** The original stays: an edit is only how it is shown. */
  edit(id: string, edit: Edit | undefined): void {
    this.told([id], { edit }, edit ? 'Edit saved. The original is kept' : 'Back to the original');
  }
  tag(id: string, people: readonly string[]): void {
    this.change([id], { people });
  }

  stack(ids: readonly string[]): void {
    const all = this.of(ids).filter(({ owner }) => owner === 'me');
    const back = this.change(all.map(({ id }) => id), { stack: `s-${Date.now()}` });
    this.desk.undoable(`${count(all.length, 'photo')} put in one stack`, back);
  }
  unstack(stack: string): void {
    const all = this.stacks().get(stack) ?? [];
    this.told(all.map(({ id }) => id), { stack: undefined }, `${count(all.length, 'photo')} taken apart`);
  }
  /** Puts one on top. */
  top(photo: Photo): void {
    const back = keep(this.tops);
    this.tops.update((all) => new Map(all).set(photo.stack!, photo.id));
    this.desk.undoable('This one is on top now', back);
  }
  add(photos: readonly Photo[]): void {
    this.photos.update((all) => [...photos, ...all].sort(newest));
  }

  /** Days until something in the bin is gone. */
  left(photo: Photo): number {
    return Math.max(0, daysBetween(new Date(), addDays(photo.binned ?? new Date(), BIN_DAYS)));
  }
  /** Whether it was added in the last few days. */
  isNew = (photo: Photo): boolean => Date.now() - photo.added.getTime() < 3 * DAY;
}
export const words = (ids: readonly string[]): string => count(ids.length, 'photo');
