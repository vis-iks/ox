import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Alerts } from './alerts';
import { BoardRow } from './board-row';
import { Boards } from './boards';
import { Desk } from './desk';
import { FolderDialog } from './folder-dialog';
import { LOOK } from './look';
import { panelsOf } from './make';
import type { Board, Folder } from './model';
import { PlaylistCards } from './playlist-cards';

/** Whether a dashboard has these words in its name, tags, description or panels. */
function boardFits(board: Board, words: string, folder: string): boolean {
  const own = [board.title, board.note, folder, ...board.tags, ...panelsOf(board).map(({ title }) => title)].join('\n').toLowerCase();
  return words.toLowerCase().split(/\s+/).filter(Boolean).every((word) => own.includes(word));
}

/** All dashboards in their folders, with the ones you starred on top. */
@Component({
  selector: 'ox-monitoring-boards',
  imports: [BoardRow, Button, FolderDialog, FormsModule, IconField, InputIcon, InputText, Menu, OxEmptyState, OxItemPicker, PlaylistCards, Tag],
  template: `
    <div class="tools line wrap">
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input pInputText type="search" placeholder="Search dashboards and panels" aria-label="Search dashboards and panels" [ngModel]="words()" (ngModelChange)="words.set($event)" /></p-iconfield>
      <ox-item-picker label="Tags" icon="pi pi-tag" [multiple]="true" [items]="tags()" [(selected)]="picked" />
      @for (own of picked(); track own) { <button type="button" class="tag" [attr.aria-label]="'Without ' + own" (click)="without(own)"><p-tag severity="secondary">{{ own }}<i class="pi pi-times" aria-hidden="true"></i></p-tag></button> }
      <span class="grow"></span>
      @if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-folder-plus" label="New folder" (onClick)="naming.set({ id: '', name: '', icon: '' })" /> }
    </div>
    @if (searching()) {
      <section class="box" aria-label="Found">
        <ul>@for (own of found(); track own.id) { <li><ox-monitoring-board-row [board]="own" [words]="words()" [folder]="true" (tag)="pick($event)" /></li> }</ul>
        @if (!found().length) { <ox-empty-state kind="no-results" text="No dashboard or panel has all of these words." (onAction)="words.set(''); picked.set([])" /> }
      </section>
    } @else {
      @if (boards.starred().length) {
        <section class="box"><header><i class="pi pi-star" aria-hidden="true"></i><h2 class="sub">Starred</h2></header><ul>@for (own of boards.starred(); track own.id) { <li><ox-monitoring-board-row [board]="own" [folder]="true" (tag)="pick($event)" /></li> }</ul></section>
      }
      @for (one of groups(); track one.folder.id) {
        <section class="box">
          <header>
            <button type="button" class="fold" [attr.aria-expanded]="!folded().has(one.folder.id)" (click)="fold(one.folder.id)"><i [class]="folded().has(one.folder.id) ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" aria-hidden="true"></i><i [class]="one.folder.icon" aria-hidden="true"></i><h2 class="sub">{{ one.folder.name }}</h2><span class="muted small">{{ one.boards.length }}</span></button>
            <span class="grow"></span>
            @if (one.off) { <span class="small off"><i class="pi pi-bell" aria-hidden="true"></i>{{ one.off }} going off</span> }
            @if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'Menu of the folder ' + one.folder.name" (onClick)="ask(one.folder, one.boards.length, $event)" /> }
          </header>
          @if (!folded().has(one.folder.id)) { <ul>@for (own of one.boards; track own.id) { <li><ox-monitoring-board-row [board]="own" (tag)="pick($event)" /></li> } @empty { <li class="none muted small">Nothing in this folder yet</li> }</ul> }
        </section>
      }
      <ox-monitoring-playlists />
    }
    <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
    <ox-monitoring-folder [(folder)]="naming" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 72rem; margin: 0 auto; padding-top: 1rem; }
    .find { flex: 1 1 14rem; max-width: 24rem; }
    .find input { width: 100%; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .none { padding: 0.75rem 1rem; }
    .fold { display: inline-flex; align-items: center; gap: 0.625rem; padding: 0.25rem; margin-inline-start: -0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; cursor: pointer; }
    .fold > .pi:first-child { color: var(--p-text-muted-color); font-size: 0.75rem; }
    .off { display: inline-flex; align-items: center; gap: 0.375rem; color: light-dark(var(--p-red-600), var(--p-red-400)); }
    .off i { font-size: 0.8125rem; }
    .tag { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; cursor: pointer; }
    .tag i { margin-inline-start: 0.375rem; font-size: 0.625rem; }
  `],
})
export class BoardsPage {
  protected readonly boards = inject(Boards);
  protected readonly desk = inject(Desk);
  private readonly alerts = inject(Alerts);
  protected readonly words = signal('');
  protected readonly picked = signal<readonly string[]>([]);
  protected readonly naming = signal<Folder | null>(null);
  protected readonly folded = signal<ReadonlySet<string>>(new Set());
  protected readonly tags = computed(() => this.boards.tags().map((own) => ({ id: own, label: own })));
  protected readonly searching = computed(() => !!this.words().trim() || this.picked().length > 0);
  protected readonly found = computed(() => this.boards.all().filter((own) => this.picked().every((tag) => own.tags.includes(tag)) && boardFits(own, this.words(), this.boards.folder(own.folder).name)));
  protected readonly groups = computed(() => {
    const known = this.boards.folders();
    const lost = this.boards.all().filter(({ folder }) => !known.some(({ id }) => id === folder));
    return [...known, ...(lost.length ? [this.boards.folder('')] : [])].map((folder) => ({
      folder,
      boards: known.includes(folder) ? this.boards.all().filter((own) => own.folder === folder.id) : lost,
      off: this.alerts.loud().filter(({ rule }) => rule.folder === folder.id).length,
    }));
  });
  private readonly asked = signal<{ readonly folder: Folder; readonly many: number } | null>(null);
  protected readonly items = computed<MenuItem[]>(() => {
    const own = this.asked();
    return !own ? [] : [
      { label: 'New dashboard here', icon: 'pi pi-plus', command: () => this.desk.adding.set(own.folder.id) },
      { label: 'Rename', icon: 'pi pi-pencil', command: () => this.naming.set(own.folder) },
      { label: own.many ? 'Delete: it is not empty' : 'Delete', icon: 'pi pi-trash', disabled: own.many > 0, command: () => this.boards.removeFolder(own.folder.id) },
    ];
  });
  private readonly menu = viewChild.required(Menu);

  protected ask(folder: Folder, many: number, event: Event): void {
    this.asked.set({ folder, many });
    this.menu().toggle(event);
  }
  protected fold(id: string): void {
    this.folded.update((all) => { const next = new Set(all); if (!next.delete(id)) next.add(id); return next; });
  }
  protected pick(tag: string): void {
    if (!this.picked().includes(tag)) this.picked.update((all) => [...all, tag]);
  }
  protected without(tag: string): void {
    this.picked.update((all) => all.filter((own) => own !== tag));
  }
}
