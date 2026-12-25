import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { Filing } from './filing';
import { type Dot, around } from './graph-model';
import { GraphPanel } from './graph-panel';
import { GraphSetup } from './graph-setup';
import { GraphView } from './graph-view';
import { Vault } from './vault';
import { Walk, whereOf } from './walk';

/** The graph of all notes, or of those around one. */
@Component({
  selector: 'ox-notes-graph',
  imports: [Button, FormsModule, GraphPanel, GraphView, OxEmptyState, SelectButton],
  template: `
    @if (graph().dots.length) { <ox-notes-graph-view [graph]="graph()" [colors]="setup.colors()" [forces]="setup.forces()" [names]="around() ? 0.9 : setup.names()" [middle]="around() ?? desk.file()?.id ?? null" (onOpen)="open($event.dot, $event.event)" /> }
    @else if (!vault.files().length) { <ox-empty-state title="Nothing to draw yet" text="Notes stand here with a line for every link between them." icon="pi pi-share-alt" actionLabel="New note" actionIcon="pi pi-file-plus" (onAction)="filing.add()" /> }
    @else { <ox-empty-state kind="no-results" title="No notes to draw" text="No note answers the search, or everything is switched off." actionLabel="Show everything" (onAction)="setup.query.set(''); setup.show.set({ tags: false, pictures: false, missing: true, loose: true })" /> }
    <div class="tools">
      @if (around()) { <p-selectbutton size="small" [options]="depths" optionLabel="label" optionValue="value" [ngModel]="depth()" (ngModelChange)="depth.set($event)" [allowEmpty]="false" ariaLabel="How far from the note" /> }
      <p-button size="small" severity="secondary" [outlined]="true" [icon]="settings() ? 'pi pi-times' : 'pi pi-sliders-h'" [ariaLabel]="settings() ? 'Close the settings of the graph' : 'Settings of the graph'" [ariaExpanded]="settings()" (onClick)="settings.set(!settings())" />
    </div>
    @if (settings()) { <div class="panel"><ox-notes-graph-panel /></div> }
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: hidden; }
    .tools { position: absolute; inset-block-start: 0.75rem; inset-inline-end: 0.75rem; z-index: 2; display: flex; align-items: center; gap: 0.5rem; }
    .tools p-button { background: var(--p-content-background); border-radius: var(--p-content-border-radius); }
    .panel { position: absolute; inset-block-start: 3.375rem; inset-inline-end: 0.75rem; z-index: 2; box-sizing: border-box; width: min(19rem, calc(100% - 1.5rem)); max-height: calc(100% - 4.25rem); padding: 0.25rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); overflow: auto; }
  `,
})
export class GraphPage {
  protected readonly desk = inject(Desk);
  protected readonly setup = inject(GraphSetup);
  private readonly walk = inject(Walk);
  protected readonly vault = inject(Vault);
  protected readonly filing = inject(Filing);
  /** The id of the note in the middle, or `null` for all notes. */
  readonly around = input<string | null>(null);
  readonly active = input(true);
  protected readonly settings = signal(false);
  protected readonly depth = signal(1);
  protected readonly depths = [1, 2, 3].map((value) => ({ value, label: value === 1 ? '1 link away' : String(value) }));
  protected readonly graph = computed(() => (this.around() ? around(this.setup.whole(), this.around()!, this.depth()) : this.setup.all()));

  protected open(dot: Dot, event: MouseEvent | KeyboardEvent): void {
    // The graph stays where it is; what you press opens in a new tab, and around one note in this one.
    if (dot.kind === 'tag') return this.walk.to({ tag: dot.label.slice(1) });
    const file = this.vault.file(dot.id);
    if (file) this.desk.openFile(file.id, whereOf(event) === 'here' ? 'tab' : whereOf(event));
    else this.walk.to({ target: dot.label, heading: '' });
  }
}
