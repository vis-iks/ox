import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { RefusedFile } from 'optimus-ext/file-drop';
import { Albums } from './albums';
import { Dice } from './draw';
import { Library } from './library';
import type { Photo } from './model';
import { SPOTS } from './places';
import { type SceneName, thingsOf } from './scenes';
import { isoDay } from './words';

export type State = 'waiting' | 'busy' | 'done' | 'double' | 'refused' | 'failed';
/** One file on its way into the library. */
export interface Upload {
  readonly id: string;
  readonly name: string;
  readonly bytes: number;
  readonly state: State;
  /** From 0 to 100. */
  readonly progress: number;
  readonly photo?: Photo;
  /** For a double: the photo that is there already. */
  readonly same?: string;
}

/** A short number for the contents of a file: the same file gives the same one. */
export function printOf(bytes: Uint8Array): string {
  let [a, b] = [0x811c9dc5, 0x1b873593];
  for (const part of bytes) {
    a = Math.imul(a ^ part, 0x01000193);
    b = Math.imul(b ^ part, 0x85ebca6b) + a;
  }
  return `${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}-${bytes.length}`;
}
/** Files that a library of photos takes. */
export const isPicture = ({ type, name }: { readonly type: string; readonly name: string }): boolean => /^(image|video)\//.test(type) || /\.(jpe?g|png|webp|gif|avif|mp4|webm|mov)$/i.test(name);

const LARGEST = 1800;
/** Draws a picture or the first moment of a video on a canvas, not bigger than a screen needs. */
async function look(file: File): Promise<{ readonly source: string; readonly width: number; readonly height: number; readonly seconds: number; readonly film?: string }> {
  const address = URL.createObjectURL(file);
  const video = file.type.startsWith('video/');
  try {
    const own = await new Promise<HTMLImageElement | HTMLVideoElement>((done, fail) => {
      const media = video ? Object.assign(document.createElement('video'), { muted: true, preload: 'auto' }) : new Image();
      media.onerror = () => fail(new Error('This file does not open.'));
      if (media instanceof HTMLVideoElement) { media.onloadeddata = () => (media.currentTime = Math.min(0.2, media.duration / 2)); media.onseeked = () => done(media); } else media.onload = () => done(media);
      media.src = address;
    });
    const [width, height] = own instanceof HTMLVideoElement ? [own.videoWidth, own.videoHeight] : [own.naturalWidth, own.naturalHeight];
    const share = Math.min(1, LARGEST / Math.max(width, height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * share), height: Math.round(height * share) });
    canvas.getContext('2d')!.drawImage(own, 0, 0, canvas.width, canvas.height);
    return { source: canvas.toDataURL('image/jpeg', 0.86), width, height, seconds: own instanceof HTMLVideoElement ? own.duration : 0, film: video ? address : undefined };
  } finally {
    if (!video) URL.revokeObjectURL(address);
  }
}

/** Files on their way in: they are looked at, compared with what is there, and added one after the other. Your upload goes in `send`. */
@Injectable()
export class Uploads {
  private readonly library = inject(Library);
  private readonly albums = inject(Albums);
  readonly all = signal<readonly Upload[]>([]);
  /** The little panel at the bottom. */
  readonly open = signal(false);
  readonly busy = computed(() => this.all().filter(({ state }) => state === 'waiting' || state === 'busy').length);
  readonly done = computed(() => this.all().filter(({ state }) => state === 'done'));
  readonly progress = computed(() => { const all = this.all().filter(({ state }) => state !== 'refused' && state !== 'double'); return all.length ? Math.round(all.reduce((sum, own) => sum + own.progress, 0) / all.length) : 100; });
  /** What still has to be done, and how: a line that failed can be tried again. */
  private readonly queue: string[] = [];
  private readonly takes = new Map<string, { readonly take: () => Promise<Photo>; readonly album?: string }>();
  private readonly films: string[] = [];
  private readonly working = signal(false);
  private readonly gone = signal(false);
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => { this.gone.set(true); this.films.forEach((film) => URL.revokeObjectURL(film)); });
  }

  add(files: readonly File[], album?: string): void {
    this.open.set(true);
    for (const file of files) {
      const id = this.line(file.name, file.size, isPicture(file) ? 'waiting' : 'refused');
      if (isPicture(file)) this.plan(id, () => this.read(file), album);
    }
    void this.work();
  }
  /** Files of another kind get a line too, so that you see what happened to them. */
  refuse(files: readonly RefusedFile[]): void {
    this.add(files.map(({ file }) => file));
  }
  /** A few made-up files, one of which is in the library already and one that is no photo. */
  addExamples(album?: string): void {
    this.open.set(true);
    const known = this.library.mine().find(({ kind, sketch }) => kind === 'photo' && sketch?.scene === 'dog');
    const now = new Date();
    const scenes: readonly SceneName[] = ['beach', 'portrait', 'coffee', 'northStreet', 'dog'];
    scenes.forEach((scene, at) => {
      const [name, bytes] = [`${upperFirst(scene)} ${isoDay(now)}.jpg`, 2_400_000 + at * 731_000];
      const dice = new Dice(now.getTime() + at);
      const [width, height] = at % 2 ? [3024, 4032] : [4032, 3024];
      const taken = new Date(now.getTime() - (at + 1) * 1_260_000);
      const who = scene === 'portrait' ? ['marit'] : [];
      const id = this.line(name, bytes, 'waiting');
      this.plan(id, async () => ({ ...plain(name, bytes), id: '', width, height, at: taken, people: who, things: thingsOf(scene), spot: SPOTS.home, print: `example-${now.getTime()}-${at}`, sketch: { scene, seed: dice.whole(1, 1e9), year: now.getFullYear(), month: now.getMonth() + 1, hour: 14 + at / 2, sky: 'fair', who } }), album);
    });
    if (known) this.plan(this.line(known.name, known.bytes, 'waiting'), async () => known, album);
    this.line('Notes for the trip.txt', 4_120, 'refused');
    void this.work();
  }
  again(id: string): void {
    this.set(id, { state: 'waiting', progress: 0 });
    this.queue.push(id);
    void this.work();
  }
  /** Takes the lines away that need nothing any more. */
  clear(): void {
    this.all.update((all) => all.filter(({ state }) => state === 'waiting' || state === 'busy'));
    if (!this.all().length) this.open.set(false);
  }

  private plan(id: string, take: () => Promise<Photo>, album?: string): void {
    this.takes.set(id, { take, album });
    this.queue.push(id);
  }
  private line(name: string, bytes: number, state: State): string {
    const id = `u-${this.next()}`;
    this.all.update((all) => [...all, { id, name, bytes, state, progress: 0 }]);
    return id;
  }
  private set(id: string, how: Partial<Upload>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...how } : own)));
  }
  private async read(file: File): Promise<Photo> {
    const print = printOf(new Uint8Array(await file.arrayBuffer()));
    const same = this.library.photos().find((own) => own.print === print);
    if (same) return same;
    const seen = await look(file);
    if (seen.film) this.films.push(seen.film);
    return { ...plain(file.name, file.size), ...seen, id: '', at: new Date(file.lastModified), print, kind: seen.film ? 'video' : 'photo' };
  }
  /** One after the other, so a hundred files do not stop the page. */
  private async work(): Promise<void> {
    if (this.working()) return;
    this.working.set(true);
    for (let id = this.queue.shift(); id && !this.gone(); id = this.queue.shift()) {
      const { take, album } = this.takes.get(id)!;
      this.set(id, { state: 'busy' });
      try {
        const photo = await take();
        const same = this.library.photos().find((own) => own.print === photo.print);
        if (same) { this.set(id, { state: 'double', progress: 100, same: same.id, photo: same }); if (album) this.albums.put(album, [same.id]); continue; }
        await this.send(id);
        const own = { ...photo, id: `p-new-${id}`, added: new Date() };
        this.library.add([own]);
        if (album) this.albums.put(album, [own.id]);
        this.set(id, { state: 'done', progress: 100, photo: own });
      } catch { this.set(id, { state: 'failed' }); }
    }
    this.working.set(false);
  }
  /** Stands in for your server: it only takes a moment. */
  private async send(id: string): Promise<void> {
    for (let progress = 0; progress < 100 && !this.gone(); progress += 20) {
      this.set(id, { progress });
      await new Promise((done) => setTimeout(done, 90));
    }
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
const upperFirst = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1).replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
const plain = (name: string, bytes: number): Photo => ({ id: '', kind: 'photo', width: 1, height: 1, at: new Date(), name, bytes, people: [], things: [], about: '', favourite: false, archived: false, locked: false, owner: 'me', seconds: 0, sharp: 1, print: '', added: new Date() });
