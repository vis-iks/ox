import { Component, computed, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Boards } from './boards';
import { Current } from './current';
import { Desk } from './desk';
import type { PanelKind } from './model';
import { PanelActions } from './panel-actions';

export const PANEL_KINDS: readonly { readonly id: PanelKind; readonly name: string; readonly icon: string }[] = [
  { id: 'lines', name: 'Chart over time', icon: 'pi pi-chart-line' },
  { id: 'number', name: 'Number', icon: 'pi pi-hashtag' },
  { id: 'gauge', name: 'Gauge', icon: 'pi pi-gauge' },
  { id: 'bars', name: 'Bars', icon: 'pi pi-align-left' },
  { id: 'table', name: 'Table', icon: 'pi pi-table' },
  { id: 'heat', name: 'Heat map', icon: 'pi pi-th-large' },
  { id: 'states', name: 'States', icon: 'pi pi-bars' },
  { id: 'logs', name: 'Log', icon: 'pi pi-list' },
  { id: 'text', name: 'Text', icon: 'pi pi-pencil' },
  { id: 'alerts', name: 'Alerts', icon: 'pi pi-bell' },
];

/** What you can do with the dashboard on the screen: change it, save it, share it. */
@Component({
  selector: 'ox-monitoring-board-actions',
  imports: [Button, Menu],
  template: `
    @if (desk.place().view === 'edit') {
      <p-button size="small" severity="secondary" [text]="true" label="Discard" [disabled]="!actions.changed()" (onClick)="actions.forget()" />
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-save" label="Save" [disabled]="!current.dirty()" (onClick)="current.saving.set(true)" />
      <p-button size="small" icon="pi pi-check" label="Apply" (onClick)="actions.close()" />
    } @else if (current.editing() || current.dirty()) {
      @if (current.editing()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add" (onClick)="add.toggle($event)" /><p-menu #add [popup]="true" appendTo="body" [model]="adds" /> }
      <p-button size="small" severity="secondary" [text]="true" [icon]="current.dirty() ? 'pi pi-times' : 'pi pi-check'" [label]="current.dirty() ? 'Discard' : 'Done'" (onClick)="current.discard()" />
      <p-button size="small" icon="pi pi-save" label="Save" [disabled]="!current.dirty()" (onClick)="current.saving.set(true)" />
    } @else {
      <p-button class="wide" size="small" severity="secondary" [outlined]="true" icon="pi pi-share-alt" label="Share" (onClick)="current.sharing.set('')" />
      @if (desk.edits()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-pencil" label="Change" (onClick)="current.editing.set(true)" /> }
    }
    @if (desk.place().view !== 'edit') {
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More for this dashboard" (onClick)="more.toggle($event)" />
      <p-menu #more [popup]="true" appendTo="body" [model]="items()" />
    }
  `,
  styles: `:host { display: contents; } p-menu { display: contents; } @media (max-width: 40rem) { .wide { display: none; } }`,
})
export class BoardActions {
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  protected readonly actions = inject(PanelActions);
  private readonly boards = inject(Boards);
  protected readonly adds: MenuItem[] = [
    ...PANEL_KINDS.map(({ id, name, icon }) => ({ label: name, icon, command: () => this.actions.add(id) })),
    { separator: true },
    { label: 'Row', icon: 'pi pi-minus', command: () => this.row() },
  ];
  protected readonly items = computed<MenuItem[]>(() => [
    // On a phone these two are only here.
    { label: this.boards.isStarred(this.current.id()!) ? 'Take the star off' : 'Star', icon: this.boards.isStarred(this.current.id()!) ? 'pi pi-star-fill' : 'pi pi-star', command: () => this.boards.star(this.current.id()!) },
    { label: 'Share', icon: 'pi pi-share-alt', command: () => this.current.sharing.set('') },
    { label: 'Show on the wall', icon: 'pi pi-desktop', command: () => this.desk.playing.set({ playlist: null, at: 0, paused: false }) },
    { label: 'Versions', icon: 'pi pi-history', command: () => this.current.history.set(true) },
    ...(this.desk.edits() ? [
      { label: 'Settings', icon: 'pi pi-cog', command: () => { this.current.editing.set(true); this.current.setting.set('general'); } },
      { label: 'Make a copy', icon: 'pi pi-copy', disabled: this.current.dirty(), command: () => this.copy() },
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.boards.remove([this.current.id()!]) },
    ] : []),
  ]);

  private copy(): void {
    const id = this.boards.copy(this.current.id()!);
    this.desk.open(id);
    this.desk.say(`${this.boards.get(id)!.title} is yours to change`);
  }
  /** Brings the new row into view, once it is there. */
  private row(): void {
    this.current.addRow();
    setTimeout(() => document.querySelector('ox-monitoring-board ox-monitoring-row-head:last-of-type')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  }
}
