import { Component, computed, inject, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Arrange } from './arrange';
import { BoardTools } from './board-tools';
import { Current } from './current';
import { Desk } from './desk';
import { type Shown, spread } from './grid';
import { PanelActions } from './panel-actions';
import { PanelFrame } from './panel-frame';
import { RowGrid } from './row-grid';
import { RowHead } from './row-head';

/** A dashboard: its rows with panels, or one panel that fills the page. */
@Component({
  selector: 'ox-monitoring-board',
  imports: [BoardTools, Menu, OxEmptyState, PanelFrame, RowGrid, RowHead],
  providers: [Arrange],
  template: `
    @if (current.board(); as own) {
      <ox-monitoring-board-tools class="tools" />
      @if (alone(); as shown) {
        <ox-monitoring-panel class="alone" [shown]="shown" row="" [fixed]="true" (menu)="open($event)" />
      } @else {
        @for (section of own.sections; track section.id) {
          @if (section.title || current.editing()) { <ox-monitoring-row-head [section]="section" /> }
          @if (!current.isFolded(section)) { <ox-monitoring-grid [section]="section" (menu)="open($event)" /> }
        }
        @if (!own.sections.length) { <ox-empty-state title="Nothing on this dashboard yet" [text]="desk.edits() ? '' : 'Whoever made it still has to add a panel.'" [actionLabel]="desk.edits() ? 'Add a panel' : null" [showActionButton]="desk.edits()" (onAction)="add()" /> }
      }
      <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
    } @else { <ox-empty-state kind="no-results" title="This dashboard is not there" text="It may have been deleted." actionLabel="All dashboards" (onAction)="desk.show('boards')" /> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 0.5rem; min-height: 100%; }
    .tools { position: sticky; top: 0; z-index: 6; margin: 0 -1rem; padding: 0.5rem 1rem; background: var(--p-content-background); }
    .alone { flex: 1; min-height: 20rem; }
    p-menu { display: contents; }
    ox-empty-state { margin: auto; }
  `,
})
export class BoardView {
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  private readonly actions = inject(PanelActions);
  private readonly menu = viewChild(Menu);
  /** The panel that has the page for itself. */
  protected readonly alone = computed<Shown | undefined>(() => {
    const { panel, view } = this.desk.place();
    return view === 'full' ? this.current.board()!.sections.flatMap(({ panels }) => spread(panels, this.current.values())).find(({ key }) => key === panel) : undefined;
  });
  /** The panel whose menu is open. */
  private readonly asked = signal<Shown | null>(null);
  protected readonly items = computed<MenuItem[]>(() => (this.asked() ? this.actions.itemsFor(this.asked()!) : []));

  protected open({ event, shown }: { readonly event: Event; readonly shown: Shown }): void {
    this.asked.set(shown);
    this.menu()?.toggle(event);
  }
  protected add(): void {
    this.actions.add('lines');
  }
}
