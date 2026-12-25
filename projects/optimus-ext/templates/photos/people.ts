import { Injectable, computed, inject, signal } from '@angular/core';
import { CAST } from './cast';
import { CONTACTS } from './data-albums';
import { Desk, keep } from './desk';
import { BIRTHDAYS } from './events';
import { Library } from './library';
import type { Contact, Person, Photo } from './model';
import { faceOf } from './pictures';
import { count, isoDay } from './words';

/** Only of those whose birthday is celebrated in the photos. For the others you can add it yourself. */
const born = (id: string, year: number): string | undefined => { const own = BIRTHDAYS.find((day) => day.id === id); return own && isoDay(new Date(Math.floor(year), own.month - 1, own.day)); };
/** Scenes in which a face is big enough to look at. */
const CLOSE = ['portrait', 'baby', 'together', 'birthday'];

/** Who is in the photos: names, faces, and faces without a name. */
@Injectable()
export class People {
  private readonly library = inject(Library);
  private readonly desk = inject(Desk);
  readonly contacts = CONTACTS;
  readonly all = signal<readonly Person[]>(CAST.map(({ id, name, born: year }) => ({ id, name: name ?? '', hidden: false, favourite: ['fenna', 'otis'].includes(id), born: born(id, year), faces: [id] })));

  /** Every person with their photos, whoever shows most first. */
  readonly known = computed(() => {
    const photos = new Map<string, Photo[]>();
    for (const own of this.library.live()) for (const id of own.people) photos.set(id, [...(photos.get(id) ?? []), own]);
    return this.all().map((person) => ({ person, photos: photos.get(person.id) ?? [] })).filter(({ photos: own }) => own.length).sort((a, b) => Number(b.person.favourite) - Number(a.person.favourite) || b.photos.length - a.photos.length);
  });
  readonly shown = computed(() => this.known().filter(({ person }) => !person.hidden));
  readonly named = computed(() => this.shown().filter(({ person }) => person.name));
  readonly nameless = computed(() => this.shown().filter(({ person }) => !person.name));

  person(id: string | null | undefined): Person | undefined {
    return id ? this.all().find((own) => own.id === id) : undefined;
  }
  photosOf(id: string): readonly Photo[] {
    return this.known().find(({ person }) => person.id === id)?.photos ?? [];
  }
  /** Whose face this is, after what was merged. */
  whoHas(face: string): Person | undefined {
    return this.all().find(({ faces }) => faces.includes(face));
  }
  nameOf(id: string): string {
    return this.person(id)?.name || 'Somebody';
  }
  contact(id: string): Contact {
    return id === 'me' ? { id: 'me', name: 'Marit Hoekstra', email: 'marit@hoekstra.example', face: 'marit' } : (CONTACTS.find((own) => own.id === id) ?? { id, name: id, email: id });
  }

  private readonly covers = new Map<string, string | null>();
  /** Their face, cut from the photo they chose or else from the newest one that shows it well. */
  face(id: string): string | null {
    const person = this.person(id);
    if (!person) return null;
    const cut = (photo: Photo | undefined): string | null => (photo ? person.faces.reduce<string | null>((found, face) => found ?? faceOf(photo, face), null) : null);
    const key = `${id}/${person.cover ?? ''}/${person.faces.join()}`;
    if (!this.covers.has(key)) {
      const photos = this.photosOf(id);
      const close = photos.filter(({ sketch, sharp, sketch: own }) => CLOSE.includes(sketch?.scene ?? '') && sharp > 0.5 && own!.hour > 9.5 && own!.hour < 17.5);
      const alone = close.find(({ sketch }) => sketch!.scene === 'portrait');
      this.covers.set(key, cut(this.library.photo(person.cover)) ?? cut(alone) ?? cut(close[0]) ?? photos.reduce<string | null>((found, photo, at) => found ?? (at < 40 ? cut(photo) : null), null));
    }
    return this.covers.get(key) ?? null;
  }

  private set(id: string, how: Partial<Person>): () => void {
    const back = keep(this.all);
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...how } : own)));
    return back;
  }
  /** Gives a name. When somebody has it already, it is probably the same person: then the two become one. */
  rename(id: string, name: string): void {
    const clean = name.trim();
    if (clean === this.person(id)?.name) return;
    this.desk.undoable(clean ? `Named ${clean}` : 'Name removed', this.set(id, { name: clean }));
  }
  sameName(id: string, name: string): Person | undefined {
    const clean = name.trim().toLowerCase();
    return clean ? this.all().find((own) => own.id !== id && own.name.toLowerCase() === clean) : undefined;
  }
  setBorn(id: string, day: string | undefined): void {
    this.set(id, { born: day });
  }
  favourite(id: string, on: boolean): void {
    this.set(id, { favourite: on });
  }
  setCover(id: string, photo: string): void {
    this.desk.undoable(`New picture for ${this.nameOf(id)}`, this.set(id, { cover: photo }));
  }
  hide(ids: readonly string[], hidden: boolean): void {
    const back = keep(this.all);
    this.all.update((all) => all.map((own) => (ids.includes(own.id) ? { ...own, hidden } : own)));
    this.desk.undoable(`${count(ids.length, 'person', 'people')} ${hidden ? 'hidden' : 'shown again'}`, back);
  }
  /** Makes one person of a few. All their photos go to the first. */
  merge(into: string, others: readonly string[]): void {
    const rest = others.filter((id) => id !== into);
    const people = keep(this.all, this.library.photos);
    const faces = rest.flatMap((id) => this.person(id)?.faces ?? []);
    this.all.update((all) => all.filter(({ id }) => !rest.includes(id)).map((own) => (own.id === into ? { ...own, name: own.name || (rest.map((id) => all.find((one) => one.id === id)?.name).find(Boolean) ?? ''), faces: [...own.faces, ...faces] } : own)));
    this.library.photos.update((all) => all.map((own) => (own.people.some((id) => rest.includes(id)) ? { ...own, people: [...new Set(own.people.map((id) => (rest.includes(id) ? into : id)))] } : own)));
    this.desk.undoable(`${this.nameOf(into)} and ${count(rest.length, 'other face')} are one person now`, people);
  }
}
