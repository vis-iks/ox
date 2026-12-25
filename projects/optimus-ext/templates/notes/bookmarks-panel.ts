import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxReorderList, applyReorder } from 'optimus-ext/reorder-list';
import { Bookmarks, type ShownBookmark } from './bookmarks';
import { LOOK } from './look';
import { whereOf } from './walk';

/** The bookmarks, in an order of your own. */
@Component({
  selector: 'ox-notes-bookmarks',
  imports: [Button, CdkDrag, CdkDropList, InputText, Menu, OxEmptyState, OxReorderList],
  template: `
    <div class="panel-head"><h2 class="cut">Bookmarks</h2></div>
    <ul cdkDropList [oxReorderList]="ids()" (onReorder)="bookmarks.all.set(order($event))">
      @for (own of bookmarks.shown(); track own.mark.id) {
        <li cdkDrag [attr.data-reorder-label]="own.title">
          <i [class]="own.icon" aria-hidden="true"></i>
          @if (naming() === own.mark.id) {
            <input #name pInputText pSize="small" class="grow" [value]="own.title" aria-label="Name of the bookmark" (blur)="bookmarks.rename(own.mark.id, name.value); naming.set('')" (keydown.enter)="name.blur()" (keydown.escape)="name.value = own.title; name.blur(); $event.stopPropagation()" />
          } @else {
            <button type="button" class="plain focus" (click)="bookmarks.open(own.mark, whereOf($event))"><span class="cut name">{{ own.title }}</span>@if (own.detail) { <span class="cut muted tiny">{{ own.detail }}</span> }</button>
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" [ariaLabel]="'More for ' + own.title" (onClick)="items.set(more(own)); menu.toggle($event)" />
          }
        </li>
      } @empty { <li class="none"><ox-empty-state title="No bookmarks yet" text="Bookmark a note, a heading or a search to find it here." icon="pi pi-bookmark" /></li> }
    </ul>
    <p-menu #menu [model]="items()" [popup]="true" appendTo="body" />
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; min-height: 0; height: 100%; }
    ul { flex: 1; min-height: 0; padding: 0 0.5rem 2rem; overflow: auto; }
    li { display: flex; align-items: center; gap: 0.5rem; min-height: 2.25rem; padding-inline: 0.5rem 0; border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
    li:not(.none):hover { background: var(--p-content-hover-background); }
    li > .pi { flex: none; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .plain { display: grid; flex: 1; padding-block: 0.3125rem; }
    p-button { opacity: 0; }
    li:is(:hover, :focus-within) p-button { opacity: 1; }
    @media (hover: none) { p-button { opacity: 1; } }
    .none { display: block; padding: 0; }
    .cdk-drag-preview { box-shadow: var(--p-overlay-popover-shadow); }
    .cdk-drag-placeholder { opacity: 0.4; }
    .cdk-drop-list-dragging li:not(.cdk-drag-placeholder) { transition: transform var(--p-transition-duration); }
  `],
})
export class BookmarksPanel {
  protected readonly bookmarks = inject(Bookmarks);
  protected readonly whereOf = whereOf;
  protected readonly naming = signal('');
  protected readonly items = signal<MenuItem[]>([]);
  protected readonly ids = computed(() => this.bookmarks.shown().map(({ mark }) => mark.id));
  protected order(move: Parameters<typeof applyReorder>[1]): ReturnType<typeof this.bookmarks.all> {
    const shown = applyReorder(this.bookmarks.shown().map(({ mark }) => mark), move);
    return [...shown, ...this.bookmarks.all().filter((own) => !shown.includes(own))];
  }
  protected more({ mark }: ShownBookmark): MenuItem[] {
    return [
      ...(mark.kind === 'search' ? [] : [{ label: 'Open in a new tab', icon: 'pi pi-plus', command: () => this.bookmarks.open(mark, 'tab') }]),
      { label: 'Rename', icon: 'pi pi-pencil', command: () => (this.naming.set(mark.id), setTimeout(() => document.querySelector<HTMLInputElement>('ox-notes-bookmarks li input')?.select(), 30)) },
      { label: 'Remove', icon: 'pi pi-trash', command: () => this.bookmarks.remove(mark.id) },
    ];
  }
}
