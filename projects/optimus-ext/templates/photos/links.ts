import { Injectable, computed, inject, signal } from '@angular/core';
import { Albums } from './albums';
import { makeLinks } from './data-albums';
import { Desk, keep } from './desk';
import { Library } from './library';
import type { Link, Photo } from './model';

/** Whether a link still opens. The last day counts until midnight. */
export const isOver = (link: Pick<Link, 'until'>, now = new Date()): boolean => !!link.until && new Date(link.until.getFullYear(), link.until.getMonth(), link.until.getDate() + 1) <= now;
export const addressOf = (link: Pick<Link, 'id'>): string => `https://photos.hoekstra.example/s/${link.id}`;
const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Links for people without an account, and what they get to see. */
@Injectable()
export class Links {
  private readonly albums = inject(Albums);
  private readonly library = inject(Library);
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Link[]>(makeLinks(this.albums.all(), this.library.photos()));
  readonly open = computed(() => this.all().filter((own) => !isOver(own)));

  link(id: string | null | undefined): Link | undefined {
    return id ? this.all().find((own) => own.id === id) : undefined;
  }
  ofAlbum(album: string): readonly Link[] {
    return this.all().filter((own) => own.album === album);
  }
  photosOf(link: Link): readonly Photo[] {
    const album = this.albums.album(link.album);
    return (album ? this.albums.photosOf(album) : this.library.of(link.photos)).filter(({ binned, locked }) => !binned && !locked);
  }
  make(how: Omit<Link, 'id' | 'made' | 'views'>): Link {
    const own: Link = { ...how, id: Array.from({ length: 6 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''), made: new Date(), views: 0 };
    this.all.update((all) => [own, ...all]);
    return own;
  }
  change(id: string, how: Partial<Link>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...how } : own)));
  }
  remove(id: string): void {
    const back = keep(this.all);
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable('Link removed. It no longer opens', back);
  }
  /** Somebody opened it. */
  visit(id: string): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, views: own.views + 1 } : own)));
  }
}
