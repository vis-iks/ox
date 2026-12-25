import { type CdkDragDrop, type CdkDragMove } from '@angular/cdk/drag-drop';
import { Component, ElementRef, computed, effect, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { OX_DOC_TABS_IMPORTS } from 'optimus-ext/doc-tabs';
import type { ReorderMove } from 'optimus-ext/reorder-list';
import { Commands } from './commands';
import { Desk } from './desk';
import { Menus } from './menus';
import type { Mode, Pane, Tab } from './model';
import { tabOf } from './panes';
import { chordText } from './keys';
import { ViewPage } from './view-page';
import { Vault } from './vault';
import { Views } from './views';

const MODES: readonly { readonly id: Mode; readonly name: string; readonly icon: string }[] = [
  { id: 'write', name: 'Write', icon: 'pi pi-pencil' },
  { id: 'read', name: 'Read', icon: 'pi pi-book' },
  { id: 'source', name: 'Markdown', icon: 'pi pi-code' },
];

/** One pane: its tabs, a bar with where you are, and what the open tab shows. */
@Component({
  selector: 'ox-notes-pane',
  imports: [Button, ContextMenu, Menu, OX_DOC_TABS_IMPORTS, OxContextMenuTrigger, Tooltip, ViewPage],
  template: `
    @let own = tab();
    <div class="strip">
      <p-tabs [value]="own.id" (valueChange)="desk.show($any($event))" scrollable [showNavigators]="false" [selectOnFocus]="true">
        <p-tablist cdkDropList cdkDropListOrientation="horizontal" [cdkDropListLockAxis]="null" [cdkDropListData]="pane().id" oxDocTabs #strip="oxDocTabs" [oxReorderList]="ids()" (onReorder)="reorder($event)" (cdkDropListDropped)="drop($event)">
          @for (one of pane().tabs; track one.id) {
            <p-tab cdkDrag [cdkDragData]="one.id" (cdkDragMoved)="over($event)" (cdkDragEnded)="ended()" oxDocTab [value]="one.id" [oxDocTabClosable]="!one.pinned" [oxDocTabLabel]="views.title(one.view)" [oxDocTabPanelId]="'panel-' + one.id" (onClose)="desk.close(one.id)" [oxContextMenuTrigger]="menu" (contextmenu)="items.set(menus.tab(one, pane().tabs.length))">
              <i class="{{ one.pinned ? 'pi pi-thumbtack' : views.icon(one.view) }} kind" aria-hidden="true"></i><span class="ox-doc-tab-label">{{ views.title(one.view) }}</span>
            </p-tab>
          }
        </p-tablist>
      </p-tabs>
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" ariaLabel="New tab" [pTooltip]="'New tab, ' + key('new-tab')" tooltipPosition="bottom" (onClick)="desk.add(pane().id)" />
      @if (strip.overflowing()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-angle-down" ariaLabel="All tabs" (onClick)="tabs.toggle($event)" /> }
      <p-menu #tabs [model]="all()" [popup]="true" appendTo="body" />
      <span class="room"></span>
      @if (corner()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-align-right" ariaLabel="Right panel" [ariaPressed]="!desk.folded().right" [pTooltip]="'Right panel, ' + key('right')" tooltipPosition="left" (onClick)="desk.fold('right')" /> }
    </div>
    <div class="bar">
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" ariaLabel="Back" [pTooltip]="'Back, ' + key('back')" tooltipPosition="bottom" [disabled]="!own.past.length" (onClick)="desk.focus(pane().id); desk.back()" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-right" ariaLabel="Forward" [pTooltip]="'Forward, ' + key('forward')" tooltipPosition="bottom" [disabled]="!own.next.length" (onClick)="desk.focus(pane().id); desk.forward()" />
      <div class="path" aria-label="Where this is">
        @for (folder of folders(); track $index) { <span class="folder">{{ folder }}</span><i class="pi pi-angle-right" aria-hidden="true"></i> }
        <strong>{{ views.title(own.view) }}</strong>
      </div>
      @if (file()?.kind === 'note') {
        <div class="modes" role="group" aria-label="How the note shows">
          @for (mode of modes; track mode.id) { <button type="button" [attr.aria-pressed]="own.mode === mode.id" [attr.aria-label]="mode.name" [pTooltip]="mode.name + (mode.id === 'read' ? ', ' + key('read') : mode.id === 'source' ? ', ' + key('source') : '')" tooltipPosition="bottom" (click)="desk.setMode(mode.id, own.id)"><i [class]="mode.icon" aria-hidden="true"></i></button> }
        </div>
      }
      @if (file(); as file) {
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More for this file" (onClick)="items.set(menus.file(file, file.kind === 'note' ? 'note' : 'tree')); more.toggle($event)" />
        <p-menu #more [model]="items()" [popup]="true" appendTo="body" />
      }
    </div>
    <div class="body" [attr.data-pane]="pane().id">
      @for (one of alive(); track one.id) { <div class="view" role="tabpanel" [id]="'panel-' + one.id" [attr.aria-label]="views.title(one.view)" [hidden]="one.id !== own.id"><ox-notes-view [tab]="one" [active]="one.id === desk.tab().id" /></div> }
      @if (desk.zone()?.pane === pane().id) { <div class="zone {{ desk.zone()!.side }}"></div> }
    </div>
    <p-contextmenu #menu [model]="items()" appendTo="body" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; box-sizing: border-box; min-width: 0; height: 100%; container: pane / inline-size; background: var(--p-content-background); }
    :is(p-menu, p-contextmenu) { display: contents; }
    .strip { display: flex; flex: none; align-items: center; gap: 0.125rem; min-width: 0; height: 2.5rem; padding-inline: 0.25rem; border-bottom: 1px solid var(--p-content-border-color); }
    p-tabs { flex: 0 1 auto; min-width: 0; --p-tabs-tab-padding: 0.5rem 0.75rem; --p-tabs-tablist-border-width: 0; font-size: 0.875rem; }
    .kind { margin-inline-end: 0.5rem; color: var(--p-text-muted-color); font-size: 0.8125rem; }
    [data-p-active=true] .kind { color: inherit; }
    .room { flex: 1; }
    .bar { display: flex; flex: none; align-items: center; gap: 0.125rem; min-width: 0; height: 2.5rem; padding-inline: 0.375rem; }
    .path { display: flex; flex: 1; align-items: center; justify-content: center; gap: 0.375rem; min-width: 0; padding-inline: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; white-space: nowrap; }
    .path .folder { flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; }
    .path .pi { font-size: 0.6875rem; }
    .path strong { flex: 0 1 auto; min-width: 2rem; overflow: hidden; color: var(--p-text-color); font-weight: 500; text-overflow: ellipsis; }
    .modes { display: flex; flex: none; gap: 0.125rem; }
    .modes button { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 0 none; border-radius: var(--p-content-border-radius); background: transparent; color: var(--p-text-muted-color); cursor: pointer; }
    .modes button:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    .modes [aria-pressed=true], .modes [aria-pressed=true]:hover { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .modes button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -1px; box-shadow: var(--p-focus-ring-shadow); }
    .body { position: relative; flex: 1; min-height: 0; }
    .view { height: 100%; }
    .zone { position: absolute; inset: 0; z-index: 5; border: 2px solid var(--p-primary-color); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-primary-color), transparent 85%); pointer-events: none; }
    .zone.left { inset-inline-end: 50%; } .zone.right { inset-inline-start: 50%; } .zone.top { inset-block-end: 50%; } .zone.bottom { inset-block-start: 50%; }
    .cdk-drag-placeholder { opacity: 0.35; }
    @container pane (max-width: 34rem) { .folder, .path .pi { display: none; } }
  `,
})
export class PaneView {
  protected readonly desk = inject(Desk);
  protected readonly views = inject(Views);
  protected readonly menus = inject(Menus);
  private readonly commands = inject(Commands);
  private readonly vault = inject(Vault);
  readonly pane = input.required<Pane>();
  /** It is at the top right, where the button for the right panel stands. */
  readonly corner = input(false);
  protected readonly modes = MODES;
  protected readonly items = signal<MenuItem[]>([]);
  protected readonly menu = viewChild.required<ContextMenu>('menu');
  protected readonly tab = computed(() => tabOf(this.pane()));
  protected readonly ids = computed(() => this.pane().tabs.map(({ id }) => id));
  protected readonly file = computed(() => {
    const { view } = this.tab();
    return view.kind === 'file' ? this.vault.file(view.file) : undefined;
  });
  protected readonly folders = computed(() => this.file()?.folder.split('/').filter(Boolean) ?? []);
  /** Tabs that were seen stay as they are behind the open one: their scroll, their caret and their undo. */
  private readonly seen = linkedSignal<string, ReadonlySet<string>>({ source: () => this.tab().id, computation: (id, before) => new Set([...(before?.value ?? []), id]) });
  protected readonly alive = computed<readonly Tab[]>(() => this.pane().tabs.filter(({ id }) => this.seen().has(id)));
  protected readonly all = computed<MenuItem[]>(() => this.pane().tabs.map(({ id, view }) => ({ label: this.views.title(view), icon: id === this.tab().id ? 'pi pi-check' : this.views.icon(view), command: () => this.desk.show(id) })));

  constructor() {
    // A new name can make the open tab wider than the room it has.
    const own = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      this.views.title(this.tab().view);
      requestAnimationFrame(() => own.querySelector('.strip [role=tab][data-p-active=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    });
  }

  protected key(id: string): string {
    const [chord] = this.commands.get(id).chords;
    return chord ? chordText(chord) : 'no keys yet';
  }
  protected reorder({ id, toIndex }: ReorderMove): void {
    if (!this.desk.zone()) this.desk.move(id, this.pane().id, toIndex);
  }
  /** A tab that is held over a pane shows where it would go: to that pane, or to an edge of it. */
  protected over({ pointerPosition: { x, y } }: CdkDragMove<string>): void {
    for (const body of document.querySelectorAll<HTMLElement>('ox-notes-page [data-pane]')) {
      const box = body.getBoundingClientRect();
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
      const [across, down] = [(x - box.left) / box.width, (y - box.top) / box.height];
      const side = across < 0.25 ? 'left' : across > 0.75 ? 'right' : down < 0.25 ? 'top' : down > 0.75 ? 'bottom' : 'middle';
      const pane = body.dataset['pane']!;
      const now = this.desk.zone();
      if (now?.pane !== pane || now.side !== side) this.desk.zone.set({ pane, side });
      return;
    }
    if (this.desk.zone()) this.desk.zone.set(null);
  }
  protected drop({ item, container, previousContainer, currentIndex }: CdkDragDrop<string>): void {
    const id = item.data as string | undefined;
    const zone = this.desk.zone();
    // Ctrl, Shift and an arrow give the same event, without data.
    if (!id) return;
    if (zone) {
      if (zone.side !== 'middle') this.desk.tear(id, zone.pane, zone.side);
      else if (!this.desk.panes().find((own) => own.id === zone.pane)?.tabs.some((own) => own.id === id)) this.desk.move(id, zone.pane, this.desk.panes().find((own) => own.id === zone.pane)!.tabs.length);
    } else if (container !== previousContainer) this.desk.move(id, container.data, currentIndex);
  }
  protected ended(): void {
    // The drop comes right after this and still needs to know.
    setTimeout(() => this.desk.zone.set(null));
  }
}
