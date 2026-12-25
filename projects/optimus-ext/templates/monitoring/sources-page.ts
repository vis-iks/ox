import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Boards } from './boards';
import { LOOK } from './look';
import { panelsOf } from './make';
import type { Source, SourceKind } from './model';
import { SourceDialog } from './source-dialog';
import { Sources, type Tested, probe } from './sources';
import { count } from './words';

const SOURCE_KINDS: Readonly<Record<SourceKind, { readonly name: string; readonly icon: string }>> = {
  metrics: { name: 'Numbers', icon: 'pi pi-chart-line' },
  logs: { name: 'Log', icon: 'pi pi-list' },
  traces: { name: 'Requests', icon: 'pi pi-share-alt' },
};

/** Where the numbers, the log and the requests come from. */
@Component({
  selector: 'ox-monitoring-sources',
  imports: [Button, SourceDialog, Tag],
  template: `
    <ul class="box">
      @for (own of rows(); track own.source.id) {
        <li>
          <i [class]="kinds[own.source.kind].icon" aria-hidden="true"></i>
          <div class="text">
            <div class="line wrap"><button type="button" class="link strong" (click)="editing.set(own.source)">{{ own.source.name }}</button>@if (own.source.main) { <p-tag severity="secondary" [value]="'Main source of ' + kinds[own.source.kind].name.toLowerCase()" /> }</div>
            <span class="muted small address">{{ own.source.address }}</span>
            <span class="muted small">{{ own.used }}</span>
            @if (tested()[own.source.id]; as result) { <span class="small result" role="status" [class.bad]="!result.good"><i [class]="result.good ? 'pi pi-check-circle' : 'pi pi-times-circle'" aria-hidden="true"></i>{{ result.text }}</span> }
          </div>
          <div class="line">
            <p-button size="small" severity="secondary" [outlined]="true" label="Test" [ariaLabel]="'Test ' + own.source.name" (onClick)="test(own.source)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.source.name" [title]="own.source.main ? 'Make another one the main source first' : 'Delete'" [disabled]="own.source.main" (onClick)="sources.remove(own.source.id)" />
          </div>
        </li>
      }
    </ul>
    <ox-monitoring-source [(source)]="editing" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 60rem; margin: 0 auto; padding-top: 1rem; }
    li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 0.875rem; padding: 0.875rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > .pi { margin-top: 0.25rem; color: var(--p-text-muted-color); font-size: 1.125rem; }
    .text { display: grid; gap: 0.125rem; }
    .address { overflow-wrap: anywhere; }
    .result { display: inline-flex; align-items: center; gap: 0.375rem; }
    .result:not(.bad) i { color: light-dark(var(--p-green-600), var(--p-green-400)); }
    @container (max-width: 34rem) { li > .line { grid-column: 2; } }
  `],
})
export class SourcesPage {
  protected readonly sources = inject(Sources);
  private readonly boards = inject(Boards);
  protected readonly kinds = SOURCE_KINDS;
  protected readonly editing = signal<Source | null>(null);
  protected readonly tested = signal<Readonly<Record<string, Tested>>>({});
  protected readonly rows = computed(() => this.sources.all().map((source) => {
    const boards = this.boards.all().filter((own) => panelsOf(own).some((panel) => panel.source === source.id && panel.queries.length));
    return { source, used: boards.length ? `${count(boards.length, 'dashboard')} ${boards.length === 1 ? 'asks' : 'ask'} it` : 'No dashboard asks it' };
  }));

  add(): void {
    this.editing.set({ id: '', name: '', kind: 'metrics', address: '', timeout: 30, user: '', secret: '', main: false });
  }
  protected test(source: Source): void {
    this.tested.update((all) => ({ ...all, [source.id]: probe(source) }));
  }
}
