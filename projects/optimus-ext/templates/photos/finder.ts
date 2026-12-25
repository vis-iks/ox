import { Injectable, computed, inject, signal } from '@angular/core';
import { Desk } from './desk';
import { Dice } from './draw';
import { Library } from './library';
import { lightOf } from './light';
import type { Photo } from './model';
import { People } from './people';
import { paperOf } from './scenes-paper';
import { type Clue, type Known, understand } from './understand';
import { upper } from './words';

/** The words on a photographed piece of paper, as a reader of text would find them. */
export function wordsOn({ sketch }: Pick<Photo, 'sketch'>): string {
  if (sketch?.scene !== 'paper') return '';
  const dice = new Dice(sketch.seed);
  lightOf(dice, sketch.hour, sketch.month, sketch.sky);
  return paperOf(dice).lines.join(' ');
}
const isPart = (photo: Photo, { kind, value, when }: Clue): boolean => {
  if (kind === 'person') return photo.people.includes(value);
  if (kind === 'place') return !!photo.spot && [photo.spot.name, photo.spot.town, photo.spot.country].includes(value);
  if (kind === 'thing') return photo.things.includes(value);
  if (kind === 'camera') return photo.shot?.camera === value;
  if (kind === 'time') return !!when?.(photo.at);
  if (kind === 'kind') return value === 'favourite' ? photo.favourite : value === 'panorama' ? photo.width > photo.height * 2 : photo.kind === value;
  return `${photo.name} ${photo.about} ${wordsOn(photo)}`.toLowerCase().includes(value);
};
/** Whether a photo is what was asked for. Two people have to be in it together; of two places or two years, one is enough. */
export function fits(photo: Photo, clues: readonly Clue[]): boolean {
  const either = (kind: Clue['kind']): boolean => { const own = clues.filter((clue) => clue.kind === kind); return !own.length || own.some((clue) => isPart(photo, clue)); };
  const times = clues.filter(({ kind }) => kind === 'time');
  const [hours, days] = [times.filter(({ label }) => /^In the|^Weekends/.test(label)), times.filter(({ label }) => !/^In the|^Weekends/.test(label))];
  return either('place') && either('camera') && (!days.length || days.some((clue) => isPart(photo, clue))) && hours.every((clue) => isPart(photo, clue)) && clues.every((clue) => ['place', 'camera', 'time'].includes(clue.kind) || isPart(photo, clue));
}

const ICONS = { person: 'pi pi-user', place: 'pi pi-map-marker', thing: 'pi pi-image', time: 'pi pi-calendar', camera: 'pi pi-camera', kind: 'pi pi-filter', text: 'pi pi-search' } as const;
export const iconOf = (kind: Clue['kind']): string => ICONS[kind];

/** The search: what there is to find, what was asked, and what came out. */
@Injectable()
export class Finder {
  private readonly library = inject(Library);
  private readonly people = inject(People);
  private readonly desk = inject(Desk);
  readonly recent = signal<readonly string[]>(['Fenna at the beach', 'Lisbon food', 'Christmas 2023', 'parking']);

  /** How often each thing, place and camera is there. */
  readonly many = computed(() => {
    const [things, towns, spots, cameras] = [new Map<string, Photo[]>(), new Map<string, Photo[]>(), new Map<string, Photo[]>(), new Map<string, number>()];
    const add = (all: Map<string, Photo[]>, key: string, own: Photo): unknown => (all.get(key)?.push(own) ? 0 : all.set(key, [own]));
    for (const own of this.library.live()) {
      own.things.forEach((thing) => add(things, thing, own));
      if (own.spot) { add(towns, own.spot.town, own); add(spots, own.spot.name, own); }
      if (own.shot) cameras.set(own.shot.camera, (cameras.get(own.shot.camera) ?? 0) + 1);
    }
    const sorted = (all: Map<string, Photo[]>) => [...all].map(([name, photos]) => ({ name, photos })).sort((a, b) => b.photos.length - a.photos.length);
    return { things: sorted(things), towns: sorted(towns), spots: sorted(spots), cameras: [...cameras].map(([name]) => name) };
  });
  readonly known = computed<Known>(() => {
    const { things, towns, spots, cameras } = this.many();
    const countries = new Set(this.library.live().flatMap(({ spot }) => spot?.country ?? []));
    return { people: this.people.named().map(({ person }) => ({ id: person.id, name: person.name })), things: things.map(({ name }) => name), places: [...towns.map(({ name }) => name), ...countries, ...spots.map(({ name }) => name)], cameras };
  });
  readonly words = computed(() => (this.desk.place().page === 'search' ? (this.desk.place().words ?? '') : ''));
  readonly clues = computed(() => understand(this.words(), this.known()));
  readonly found = computed<readonly Photo[]>(() => (this.clues().length ? this.library.live().filter((own) => fits(own, this.clues())) : []));

  search(words: string): void {
    const clean = words.trim();
    if (clean) this.recent.update((all) => [clean, ...all.filter((own) => own.toLowerCase() !== clean.toLowerCase())].slice(0, 8));
    this.desk.search(clean);
  }
  /** What the last word could become: people first, then places and things. */
  suggest(text: string): readonly { readonly kind: Clue['kind']; readonly label: string; readonly words: string; readonly detail: string }[] {
    const last = text.split(/\s+/).at(-1)?.toLowerCase() ?? '';
    const before = text.slice(0, text.length - last.length);
    if (!last) return [];
    const starts = (name: string): boolean => name.toLowerCase().split(' ').some((word) => word.startsWith(last)) && name.toLowerCase() !== last;
    const { things, towns, spots, cameras } = this.many();
    return [
      ...this.people.named().filter(({ person }) => starts(person.name)).map(({ person, photos }) => ({ kind: 'person' as const, label: person.name, words: before + person.name, detail: String(photos.length) })),
      ...[...towns, ...spots].filter(({ name }) => starts(name)).map(({ name, photos }) => ({ kind: 'place' as const, label: name, words: before + name, detail: String(photos.length) })),
      ...things.filter(({ name }) => starts(name)).map(({ name, photos }) => ({ kind: 'thing' as const, label: upper(name), words: before + name, detail: String(photos.length) })),
      ...cameras.filter(starts).map((name) => ({ kind: 'camera' as const, label: name, words: before + name, detail: '' })),
    ].slice(0, 8);
  }
}
