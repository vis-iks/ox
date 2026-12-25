import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { type Dot, around } from './graph-model';
import { GraphSetup } from './graph-setup';
import { GraphView } from './graph-view';
import { Vault } from './vault';
import { Walk, whereOf } from './walk';

/** The note that shows and all it is tied to, small at the side. */
@Component({
  selector: 'ox-notes-around',
  imports: [Button, GraphView, OxEmptyState],
  template: `
    @if (desk.file(); as file) {
      @for (id of [file.id]; track id) { <ox-notes-graph-view [graph]="graph()" [colors]="setup.colors()" [forces]="setup.forces()" [names]="0.95" [middle]="file.id" [controls]="false" label="Notes around this one. Go through them with the arrow keys and open with Enter." (onOpen)="open($event.dot, $event.event)" /> }
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-window-maximize" label="Open large" (onClick)="desk.open({ kind: 'graph', around: file.id }, 'beside')" />
    } @else { <ox-empty-state title="Open a note to see what is around it" icon="pi pi-share-alt" /> }
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: hidden; }
    p-button { position: absolute; inset-block-end: 0.75rem; inset-inline-end: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
  `,
})
export class AroundPanel {
  protected readonly desk = inject(Desk);
  protected readonly setup = inject(GraphSetup);
  private readonly walk = inject(Walk);
  private readonly vault = inject(Vault);
  protected readonly graph = computed(() => around(this.setup.whole(), this.desk.file()?.id ?? '', 1));
  protected open(dot: Dot, event: MouseEvent | KeyboardEvent): void {
    const file = this.vault.file(dot.id);
    if (file) this.desk.openFile(file.id, whereOf(event));
    else this.walk.to(dot.kind === 'tag' ? { tag: dot.label.slice(1) } : { target: dot.label, heading: '' }, event);
  }
}
