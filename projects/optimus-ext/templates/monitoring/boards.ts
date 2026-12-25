import { Injectable, computed, inject, signal } from '@angular/core';
import { FOLDERS, PLAYLISTS, STARRED, VERSIONS } from './data';
import { BOARDS, FIRST_PANEL } from './data-boards';
import { Desk, keep } from './desk';
import { board as makeBoard, section } from './make';
import type { Board, Folder, Playlist, Version } from './model';
import { count, newId } from './words';

/** All dashboards as they were saved, their folders, stars, versions and playlists. Your API goes here. */
@Injectable()
export class Boards {
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Board[]>(BOARDS);
  readonly folders = signal<readonly Folder[]>(FOLDERS);
  readonly versions = signal<Readonly<Record<string, readonly Version[]>>>(VERSIONS);
  readonly playlists = signal<readonly Playlist[]>(PLAYLISTS);
  private readonly stars = signal<Readonly<Record<string, readonly string[]>>>({ ilse: STARRED });
  /** The ones you opened last, newest first. */
  readonly recent = signal<readonly string[]>([]);
  readonly starred = computed(() => (this.stars()[this.desk.viewer()] ?? []).map((id) => this.get(id)).filter((own) => !!own));
  readonly tags = computed(() => [...new Set(this.all().flatMap(({ tags }) => tags))].sort());

  get(id: string | null | undefined): Board | undefined {
    return this.all().find((own) => own.id === id);
  }
  folder(id: string): Folder {
    return this.folders().find((own) => own.id === id) ?? { id, name: 'No folder', icon: 'pi pi-folder' };
  }
  isStarred(id: string): boolean {
    return this.stars()[this.desk.viewer()]?.includes(id) ?? false;
  }
  star(id: string): void {
    const viewer = this.desk.viewer();
    this.stars.update((all) => ({ ...all, [viewer]: this.isStarred(id) ? all[viewer].filter((own) => own !== id) : [...(all[viewer] ?? []), id] }));
  }
  seen(id: string): void {
    this.recent.update((all) => [id, ...all.filter((own) => own !== id)].slice(0, 6));
  }

  /** Keeps a dashboard, with a version to go back to. */
  save(board: Board, note = ''): void {
    const known = !!this.get(board.id);
    this.all.update((all) => (known ? all.map((own) => (own.id === board.id ? board : own)) : [...all, board]));
    this.versions.update((all) => ({ ...all, [board.id]: [{ id: newId('version'), at: new Date().toISOString(), by: this.desk.viewer(), note, board }, ...(all[board.id] ?? [])] }));
  }
  /** Makes an older version the current one. That is a new version too, so nothing is lost. */
  restore(id: string, version: string): void {
    const own = this.versions()[id]?.find((one) => one.id === version);
    if (!own) return;
    const undo = keep(this.all, this.versions);
    this.save(own.board, `Back to the version of ${new Date(own.at).toLocaleDateString('en', { day: 'numeric', month: 'long' })}`);
    this.desk.undoable(`${own.board.title} is back to an older version`, undo);
  }
  create(title: string, folder: string, tags: readonly string[] = []): string {
    const id = newId('board');
    this.save(makeBoard(id, title, folder, tags, [section(`${id}-top`, '', [{ ...FIRST_PANEL, id: newId('panel') }])]), 'First version');
    return id;
  }
  /** Puts in what came from a file, under a name that is still free. */
  add(board: Board): string {
    const id = newId('board');
    const titles = this.all().map(({ title }) => title);
    let title = board.title;
    for (let at = 2; titles.includes(title); at++) title = `${board.title} ${at}`;
    this.save({ ...board, id, title }, 'First version');
    return id;
  }
  copy(id: string): string {
    const own = this.get(id)!;
    return this.add({ ...own, title: `${own.title} (copy)` });
  }
  remove(ids: readonly string[]): void {
    const undo = keep(this.all, this.versions, this.playlists, this.stars);
    const titles = this.all().filter((own) => ids.includes(own.id)).map(({ title }) => title);
    this.all.update((all) => all.filter((own) => !ids.includes(own.id)));
    this.playlists.update((all) => all.map((own) => ({ ...own, boards: own.boards.filter((board) => !ids.includes(board)) })));
    if (ids.includes(this.desk.place().board ?? '')) this.desk.place.set({ page: 'boards' });
    this.desk.undoable(ids.length === 1 ? `${titles[0]} is deleted` : `${count(ids.length, 'dashboard')} are deleted`, undo);
  }
  move(ids: readonly string[], folder: string): void {
    const undo = keep(this.all);
    this.all.update((all) => all.map((own) => (ids.includes(own.id) ? { ...own, folder } : own)));
    this.desk.undoable(`${ids.length === 1 ? this.get(ids[0])!.title : count(ids.length, 'dashboard')} moved to ${this.folder(folder).name}`, undo);
  }

  addFolder(name: string): string {
    const id = newId('folder');
    this.folders.update((all) => [...all, { id, name, icon: 'pi pi-folder' }]);
    return id;
  }
  rename(id: string, name: string): void {
    this.folders.update((all) => all.map((own) => (own.id === id ? { ...own, name } : own)));
  }
  /** Only an empty folder can go. */
  removeFolder(id: string): void {
    const undo = keep(this.folders);
    const { name } = this.folder(id);
    this.folders.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`${name} is deleted`, undo);
  }

  savePlaylist(own: Playlist): void {
    this.playlists.update((all) => (all.some(({ id }) => id === own.id) ? all.map((one) => (one.id === own.id ? own : one)) : [...all, own]));
  }
  removePlaylist(id: string): void {
    const undo = keep(this.playlists);
    const name = this.playlists().find((own) => own.id === id)?.name;
    this.playlists.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`${name} is deleted`, undo);
  }
}
