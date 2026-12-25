import { Injectable, computed, inject, signal } from '@angular/core';
import { chaptersOf, moveBefore, placeIn } from './chapters';
import { makeAlbums } from './data-albums';
import { Desk, keep } from './desk';
import { Library, words } from './library';
import type { Album, Entry, Member, Photo } from './model';
import { count } from './words';

/** Albums: which photos, in which order, with which words between them, and who may look, add and write. */
@Injectable()
export class Albums {
  private readonly library = inject(Library);
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Album[]>(makeAlbums(this.library.photos()));
  readonly mine = computed(() => this.all().filter(({ owner }) => owner === 'me'));
  readonly theirs = computed(() => this.all().filter(({ owner }) => owner !== 'me'));
  readonly shared = computed(() => this.mine().filter(({ members }) => members.length));
  /** In which albums a photo is. */
  private readonly inside = computed(() => {
    const all = new Map<string, Album[]>();
    for (const album of this.all()) for (const entry of album.entries) if ('photo' in entry) all.set(entry.photo, [...(all.get(entry.photo) ?? []), album]);
    return all;
  });
  private readonly made = signal(0);
  private readonly id = (kind: string): string => `${kind}-new-${this.next()}`;
  private readonly photo = (id: string): Photo | undefined => this.library.photo(id);

  album(id: string | null | undefined): Album | undefined {
    return id ? this.all().find((own) => own.id === id) : undefined;
  }
  withPhoto(photo: string): readonly Album[] {
    return this.inside().get(photo) ?? [];
  }
  chapters(album: Album) {
    return chaptersOf(album, this.photo);
  }
  photosOf(album: Album): readonly Photo[] {
    return this.chapters(album).flatMap(({ photos }) => photos);
  }
  cover(album: Album): Photo | undefined {
    const own = this.photo(album.cover ?? '');
    return own && !own.binned ? own : this.photosOf(album)[0];
  }
  mayAdd(album: Album): boolean {
    return album.owner === 'me' || album.members.some(({ who, may }) => who === 'me' && may === 'add');
  }

  change(id: string, how: Partial<Album> | ((album: Album) => Partial<Album>)): () => void {
    const back = keep(this.all);
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...(typeof how === 'function' ? how(own) : how) } : own)));
    return back;
  }
  create(name: string, photos: readonly string[]): string {
    const id = this.id('album');
    const empty: Album = { id, name: name.trim() || 'Untitled', about: '', owner: 'me', order: 'oldest', entries: [], members: [], talk: true, remarks: [], likes: [], made: new Date() };
    this.all.update((all) => [{ ...empty, entries: placeIn(empty, this.library.of(photos), this.photo, () => this.id('entry')) }, ...all]);
    return id;
  }
  /** Puts photos in, and says how many were new. */
  put(id: string, photos: readonly string[]): void {
    const album = this.album(id);
    if (!album) return;
    const entries = placeIn(album, this.library.of(photos), this.photo, () => this.id('entry'));
    const more = entries.length - album.entries.length;
    const back = this.change(id, { entries });
    if (more) this.desk.undoable(`${count(more, 'photo')} added to ${album.name}`, back);
    else this.desk.say(photos.length === 1 ? `It is in ${album.name} already` : `They are in ${album.name} already`);
  }
  takeOut(id: string, photos: readonly string[]): void {
    const these = new Set(photos);
    this.desk.undoable(`${words(photos)} taken out of the album. They stay in your library`, this.change(id, ({ entries, cover }) => ({ entries: entries.filter((own) => !('photo' in own && these.has(own.photo))), cover: cover && these.has(cover) ? undefined : cover })));
  }
  setCover(id: string, photo: string): void {
    this.desk.undoable('New cover', this.change(id, { cover: photo }));
  }
  remove(id: string): void {
    const album = this.album(id);
    const back = keep(this.all);
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`${album?.name} deleted. The photos stay in your library`, back);
  }
  leave(id: string): void {
    const album = this.album(id);
    const back = keep(this.all);
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`You left ${album?.name}`, back);
  }

  /** The order you see now, written down, so moving one thing does not shake up the rest. */
  arrange(id: string): void {
    this.change(id, (album) => (album.order === 'own' ? {} : { order: 'own', entries: this.written(album) }));
  }
  private written(album: Album): readonly Entry[] {
    const byPhoto = new Map(album.entries.flatMap((own) => ('photo' in own ? [[own.photo, own] as const] : [])));
    return this.chapters(album).flatMap(({ text, photos }) => [...(text ? [text] : []), ...photos.map((own) => byPhoto.get(own.id)!)]);
  }
  move(id: string, entries: readonly string[], before: string | null): void {
    this.arrange(id);
    this.desk.undoable('Order changed', this.change(id, (album) => ({ entries: moveBefore(album.entries, entries, before) })));
  }
  /** Puts a text before a photo, or at the end. Gives its id, to start writing. */
  write(id: string, before: string | null): string {
    const own = this.id('text');
    this.change(id, ({ entries }) => {
      const at = before ? entries.findIndex((entry) => 'photo' in entry && entry.photo === before) : -1;
      return { entries: at < 0 ? [...entries, { id: own, text: '' }] : [...entries.slice(0, at), { id: own, text: '' }, ...entries.slice(at)] };
    });
    return own;
  }
  /** Changes a text; an empty one goes away. */
  rewrite(id: string, entry: string, text: string): void {
    const clean = text.trim();
    this.change(id, ({ entries }) => ({ entries: clean ? entries.map((own) => (own.id === entry ? { id: entry, text: clean } : own)) : entries.filter((own) => own.id !== entry) }));
  }
  removeText(id: string, entry: string): void {
    this.desk.undoable('Text removed', this.change(id, ({ entries }) => ({ entries: entries.filter((own) => own.id !== entry) })));
  }

  /** Of each few the same, keeps one and puts the rest in the bin. An album that had another one gets the one you keep. */
  keepOne(groups: readonly { readonly keep: string; readonly all: readonly string[] }[]): void {
    const back = keep(this.library.photos, this.all);
    const kept = new Map(groups.flatMap(({ keep: own, all }) => all.filter((id) => id !== own).map((id) => [id, own] as const)));
    const ids = groups.flatMap(({ all }) => all);
    this.library.change(ids, ({ id }) => (kept.has(id) ? { binned: new Date() } : { stack: undefined }));
    this.all.update((all) => all.map((album) => {
      if (!album.entries.some((own) => 'photo' in own && kept.has(own.photo))) return album;
      const seen = new Set<string>();
      const entries = album.entries.map((own) => ('photo' in own ? { ...own, photo: kept.get(own.photo) ?? own.photo } : own)).filter((own) => !('photo' in own) || (!seen.has(own.photo) && !!seen.add(own.photo)));
      return { ...album, entries, cover: kept.get(album.cover ?? '') ?? album.cover };
    }));
    this.desk.undoable(`${count(kept.size, 'photo')} moved to the bin, ${count(groups.length, 'photo')} kept`, back);
  }

  setMembers(id: string, members: readonly Member[]): void {
    this.change(id, { members });
  }
  say(id: string, text: string, photo?: string): void {
    if (text.trim()) this.change(id, ({ remarks }) => ({ remarks: [...remarks, { id: this.id('remark'), who: 'me', at: new Date(), text: text.trim(), photo }] }));
  }
  unsay(id: string, remark: string): void {
    this.desk.undoable('Comment removed', this.change(id, ({ remarks }) => ({ remarks: remarks.filter((own) => own.id !== remark) })));
  }
  likes(id: string, photo: string): readonly string[] {
    return (this.album(id)?.likes ?? []).filter((own) => own.photo === photo).map(({ who }) => who);
  }
  like(id: string, photo: string, who = 'me'): void {
    this.change(id, ({ likes }) => ({ likes: likes.some((own) => own.photo === photo && own.who === who) ? likes.filter((own) => own.photo !== photo || own.who !== who) : [...likes, { photo, who }] }));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
