import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { CanvasPage } from './canvas-page';
import { Desk } from './desk';
import { EmptyTab } from './empty-tab';
import { GraphPage } from './graph-page';
import type { Tab } from './model';
import { NotePage } from './note-page';
import { Vault } from './vault';

/** What a tab shows: a note, a canvas, a picture, the graph, or where to begin. */
@Component({
  selector: 'ox-notes-view',
  imports: [Button, CanvasPage, EmptyTab, GraphPage, NotePage],
  template: `
    @let view = tab().view;
    @if (view.kind === 'graph') { <ox-notes-graph [around]="view.around ?? null" [active]="active()" /> }
    @else if (view.kind === 'empty') { <ox-notes-empty /> }
    @else {
      <!-- Another file is another page: the editor of the one before does not stay. -->
      @for (id of ids(); track id) {
        @if (file(); as file) {
          @switch (file.kind) {
            @case ('note') { <ox-notes-note [file]="file" [tab]="tab()" [active]="active()" /> }
            @case ('canvas') { <ox-notes-canvas [file]="file" [active]="active()" /> }
            @default {
              <figure><img [src]="file.text" [alt]="file.name" /><figcaption>{{ file.name }}<p-button size="small" severity="secondary" [text]="true" icon="pi pi-search-plus" label="Show large" (onClick)="desk.picture.set(file.id)" /></figcaption></figure>
            }
          }
        }
      }
    }
  `,
  styles: `
    :host { display: block; height: 100%; min-height: 0; }
    figure { display: grid; place-content: safe center; justify-items: center; gap: 0.75rem; box-sizing: border-box; height: 100%; margin: 0; padding: 1.5rem; overflow: auto; }
    img { max-width: 100%; max-height: 70vh; border-radius: var(--p-content-border-radius); }
    figcaption { display: flex; align-items: center; gap: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class ViewPage {
  protected readonly desk = inject(Desk);
  private readonly vault = inject(Vault);
  readonly tab = input.required<Tab>();
  readonly active = input(true);
  private readonly id = computed(() => {
    const { view } = this.tab();
    return view.kind === 'file' ? view.file : '';
  });
  protected readonly ids = computed(() => (this.id() ? [this.id()] : []));
  protected readonly file = computed(() => this.vault.file(this.id()));
}
