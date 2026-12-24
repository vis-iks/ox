import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { MapPlace } from 'optimus-ext/geo';
import { type DirectionsStop } from 'optimus-ext/map-directions';
import { OxMapSearch } from 'optimus-ext/map-search';
import { Places } from './places';

/** One stop of the trip: a handle to drag it by, and a search that knows your places. */
@Component({
  selector: 'ox-explore-stop',
  imports: [Button, CdkDragHandle, OxMapSearch],
  template: `
    <i cdkDragHandle class="pi pi-bars" aria-hidden="true"></i>
    <ox-map-search [ariaLabel]="placeholder()" [placeholder]="placeholder()" [(value)]="text" [map]="places.map()?.controller ?? null" [results]="results()" [recent]="known()" [flyOnSelect]="false" (onSearch)="search($event)" (onSelect)="onPick.emit($event)" (onClear)="onClear.emit()" />
    @if (removable()) {
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove ' + (stop().name || 'this stop')" (onClick)="onRemove.emit()" />
    }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.25rem; background: var(--p-content-background); }
    ox-map-search { flex: 1; min-width: 0; }
    i { padding: 0.375rem 0.125rem; color: var(--p-text-muted-color); font-size: 0.875rem; cursor: grab; }
  `,
})
export class StopField {
  protected readonly places = inject(Places);
  readonly stop = input.required<DirectionsStop>();
  readonly placeholder = input('');
  readonly removable = input(false);
  readonly onPick = output<MapPlace>();
  readonly onClear = output<void>();
  readonly onRemove = output<void>();
  protected readonly text = linkedSignal(() => this.stop().name);
  protected readonly results = signal<readonly MapPlace[]>([]);
  protected readonly known = computed<readonly MapPlace[]>(() => [
    { id: 'home', title: 'Home', subtitle: this.places.home().address, icon: 'pi pi-home', position: this.places.home().position },
    { id: 'work', title: 'Work', subtitle: this.places.work().address, icon: 'pi pi-briefcase', position: this.places.work().position },
    ...this.places.recent().slice(0, 4),
  ]);

  protected search(text: string): void {
    this.results.set(this.places.matches(text).filter((it) => !it.id.startsWith('kind:')));
  }
}
