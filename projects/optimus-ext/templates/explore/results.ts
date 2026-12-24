import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Chip } from '@openng/optimus-ui/chip';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxMapFilter } from 'optimus-ext/map-filter';
import { KINDS } from './data';
import { LOOK } from './look';
import type { Label, Sort } from './model';
import { Places } from './places';
import { SpotList } from './spot-list';
import { Trip, timeText } from './trip';

/** What there is to find: your labels, kinds of places, and the list with its filters. */
@Component({
  selector: 'ox-explore-results',
  imports: [Button, Chip, FormsModule, MultiSelect, OxEmptyState, OxMapFilter, Select, SpotList, ToggleButton],
  template: `
    @if (!searching()) {
      <div class="labels">
        @for (label of labels(); track label.name) {
          <button type="button" [attr.aria-label]="'Directions to ' + label.name" (click)="trip.to(label.name, label.position)"><i [class]="label.icon" aria-hidden="true"></i><span class="text"><strong>{{ label.name }}</strong><span class="muted short">{{ label.time }}</span></span></button>
        }
      </div>
    }
    <ox-map-filter ariaLabel="Kinds of places" [map]="places.map()?.controller ?? null" [places]="places.spots()" [categories]="kinds" [selected]="places.kinds()" (selectedChange)="places.kinds.set($event)" [showSummary]="false" [sortByCount]="false" />
    <div class="line filters">
      <p-togglebutton size="small" onLabel="Open now" offLabel="Open now" ariaLabel="Open now" [ngModel]="places.filters().open" (ngModelChange)="patch({ open: $event })" />
      <p-select size="small" ariaLabel="Stars" [options]="stars" optionLabel="label" optionValue="value" [ngModel]="places.filters().rating" (ngModelChange)="patch({ rating: $event })" />
      <p-multiselect size="small" ariaLabel="Price" placeholder="Price" [filter]="false" [showHeader]="false" [options]="prices" optionLabel="label" optionValue="value" [ngModel]="places.filters().prices" (ngModelChange)="patch({ prices: $event })" />
    </div>
    <div class="line between">
      <span class="muted" role="status">{{ places.found().length }} {{ places.found().length === 1 ? 'place' : 'places' }}{{ places.term() ? ' for "' + places.term() + '"' : '' }}</span>
      <p-select class="quiet" size="small" ariaLabel="Order" [options]="sorts" optionLabel="label" optionValue="value" [ngModel]="places.sort()" (ngModelChange)="places.sort.set($event)" />
    </div>
    @if (places.area() || places.filterCount()) {
      <div class="line">
        @if (places.area()) {
          <p-chip label="In this part of the map" removable (onRemove)="places.area.set(null)" />
        }
        <p-button size="small" severity="secondary" [text]="true" label="Clear all" (onClick)="places.reset()" />
      </div>
    }
    @if (places.found().length) {
      <ox-explore-spots [spots]="places.found()" />
    } @else {
      <ox-empty-state kind="no-results" title="Nothing found" text="Try fewer filters, or another part of the map." (onAction)="places.reset()" />
      <p-button class="center" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a missing place" (onClick)="add()" />
    }
  `,
  styles: [LOOK, `
    .labels { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .labels button { display: flex; align-items: center; gap: 0.625rem; min-width: 0; padding: 0.5rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .labels button:hover { background: var(--p-content-hover-background); }
    .labels button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .labels i { color: var(--p-primary-color); }
    .labels strong { font-weight: 500; }
    .filters { flex-wrap: nowrap; }
    .filters > * { flex: 1 1 auto; min-width: 0; }
    .filters p-multiselect { min-width: 5.75rem; }
    .quiet { border-color: transparent; background: none; box-shadow: none; }
    .center { justify-self: center; }
    ox-map-filter { width: 100%; min-width: 0; }
  `],
})
export class Results {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  protected readonly kinds = KINDS;
  protected readonly stars = [{ value: 0, label: 'Any stars' }, { value: 4, label: '4.0 and up' }, { value: 4.5, label: '4.5 and up' }];
  protected readonly sorts: { readonly value: Sort; readonly label: string }[] = [{ value: 'best', label: 'Best match' }, { value: 'distance', label: 'Nearest first' }, { value: 'rating', label: 'Most stars' }, { value: 'reviews', label: 'Most reviews' }];
  protected readonly prices = [{ value: 0, label: 'Free' }, { value: 1, label: '€' }, { value: 2, label: '€€' }, { value: 3, label: '€€€' }, { value: 4, label: '€€€€' }];
  protected readonly searching = computed(() => !!this.places.term() || !!this.places.kinds().length || !!this.places.area());
  protected readonly labels = computed(() => {
    const label = (it: Label, icon: string) => ({ ...it, icon, time: it.name === 'Home' ? it.address : `${timeText(this.places.away(it) * 0.36)} by bike` });
    return [label(this.places.home(), 'pi pi-home'), label(this.places.work(), 'pi pi-briefcase')];
  });

  protected patch(change: Partial<ReturnType<Places['filters']>>): void {
    this.places.filters.update((filters) => ({ ...filters, ...change }));
  }

  protected add(): void {
    this.places.edit(null, this.places.map()?.controller.camera()?.center);
  }
}
