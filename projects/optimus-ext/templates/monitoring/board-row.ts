import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Boards } from './boards';
import { Desk } from './desk';
import { download, fileName, toFile } from './file';
import { LOOK } from './look';
import { panelsOf } from './make';
import type { Board } from './model';
import { Face, PlaceLink } from './parts';
import { titled } from './variables';
import { count } from './words';

/** A dashboard in a list: its name, tags, who saved it last, and a star. */
@Component({
  selector: 'ox-monitoring-board-row',
  imports: [Button, Face, Menu, OxTimeAgo, PlaceLink],
  template: `
    @let own = board();
    <p-button size="small" [severity]="starred() ? 'warn' : 'secondary'" [text]="true" [rounded]="true" [icon]="starred() ? 'pi pi-star-fill' : 'pi pi-star'" [ariaLabel]="(starred() ? 'Take the star off ' : 'Star ') + own.title" (onClick)="boards.star(own.id)" />
    <div class="text grow">
      <a class="link strong" [oxPlace]="{ page: 'boards', board: own.id }">{{ own.title }}</a>
      <span class="muted small">{{ folder() ? boards.folder(own.folder).name + ', ' : '' }}{{ detail() }}</span>
      @if (panels().length) { <span class="small panels">@for (one of panels(); track one.id) { <a class="link" [oxPlace]="{ page: 'boards', board: own.id, panel: one.id, view: 'full' }"><i class="pi pi-chart-line" aria-hidden="true"></i>{{ one.title }}</a> }</span> }
    </div>
    <div class="tags">@for (one of own.tags; track one) { <button type="button" (click)="tag.emit(one)">{{ one }}</button> }</div>
    @if (last(); as version) { <span class="last muted small"><ox-monitoring-face alone size="small" [id]="version.by" /><ox-time-ago [at]="version.at" /></span> }
    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'Menu of ' + own.title" (onClick)="menu().toggle($event)" />
    <p-menu [popup]="true" appendTo="body" [model]="items()" />
  `,
  styles: [LOOK, `
    :host { display: flex; align-items: center; gap: 0.75rem; min-width: 0; padding: 0.5rem 0.5rem 0.5rem 0.75rem; }
    .text { display: grid; }
    .text > a { justify-self: start; overflow-wrap: anywhere; }
    .strong { font-weight: 500; }
    .panels { display: flex; flex-wrap: wrap; gap: 0.125rem 1rem; }
    .panels i { margin-inline-end: 0.375rem; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .tags { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.25rem; }
    .tags button { padding: 0 0.5rem; border: 0; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; line-height: 1.5rem; white-space: nowrap; cursor: pointer; }
    .tags button:hover { color: var(--p-text-color); }
    .last { display: inline-flex; align-items: center; gap: 0.5rem; width: 9rem; }
    @container (max-width: 44rem) { .tags, .last { display: none; } }
  `],
})
export class BoardRow {
  protected readonly boards = inject(Boards);
  private readonly desk = inject(Desk);
  readonly board = input.required<Board>();
  /** What was searched: panels that have it are shown too. */
  readonly words = input('');
  readonly folder = input(false);
  readonly tag = output<string>();
  protected readonly menu = viewChild.required(Menu);
  protected readonly starred = computed(() => this.boards.isStarred(this.board().id));
  protected readonly last = computed(() => this.boards.versions()[this.board().id]?.[0]);
  protected readonly detail = computed(() => this.board().note || count(panelsOf(this.board()).length, 'panel'));
  protected readonly panels = computed(() => {
    const words = this.words().toLowerCase().split(/\s+/).filter(Boolean);
    return !words.length ? [] : panelsOf(this.board()).filter(({ title }) => words.some((word) => title.toLowerCase().includes(word))).slice(0, 4).map(({ id, title }) => ({ id, title: titled(title, {}) }));
  });
  protected readonly items = computed<MenuItem[]>(() => {
    const own = this.board();
    return [
      { label: 'Download as a file', icon: 'pi pi-download', command: () => download(fileName(own.title, 'json'), toFile(own)) },
      ...(this.desk.edits() ? [
        { label: 'Make a copy', icon: 'pi pi-copy', command: () => this.desk.open(this.boards.copy(own.id)) },
        { separator: true },
        ...this.boards.folders().filter(({ id }) => id !== own.folder).map(({ id, name, icon }) => ({ label: `Move to ${name}`, icon, command: () => this.boards.move([own.id], id) })),
        { separator: true },
        { label: 'Delete', icon: 'pi pi-trash', command: () => this.boards.remove([own.id]) },
      ] : []),
    ];
  });
}
