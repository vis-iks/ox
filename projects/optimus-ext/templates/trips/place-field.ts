import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { distance } from './words';
import { Atlas } from './atlas';
import { placeKind } from './kinds';
import { LOOK } from './look';
import type { Place } from './model';
import { PictureView } from './parts';
import { Plan } from './plan';
import { apart } from './routes';
import { Trips } from './trips';

/** What can be chosen: a place, or what was typed as something of your own. */
export type Pick = { readonly kind: 'place'; readonly place: Place } | { readonly kind: 'note' | 'new'; readonly text: string };
interface Option {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly icon: string;
  readonly pick: Pick;
}

/** Finds a place while you type. Before that it shows what is near the last stop and not in the plan yet. */
@Component({
  selector: 'ox-trips-place-field',
  imports: [AutoComplete, FormsModule, PictureView],
  template: `
    <p-autocomplete
      fluid appendTo="body" optionLabel="label" scrollHeight="20rem" [size]="size()" [inputId]="inputId()" [ariaLabel]="label()" [placeholder]="placeholder()" [minLength]="0" [completeOnFocus]="true" [showEmptyMessage]="!!typed().text" [delay]="120" [autoHighlight]="typed().text.length > 0" [suggestions]="$any(options())" [ngModel]="value()" [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="value.set($event)" (completeMethod)="typed.set({ text: $event.query })" (onSelect)="choose($event.value)" (onBlur)="value.set('')"
    >
      <ng-template #item let-own>
        <span class="option">
          @if (own.pick.kind === 'place') { <ox-trips-picture [of]="own.pick.place.picture" /> } @else { <span class="icon"><i [class]="own.icon" aria-hidden="true"></i></span> }
          <span class="names"><span>{{ own.label }}</span><small>{{ own.detail }}</small></span>
        </span>
      </ng-template>
    </p-autocomplete>
  `,
  styles: [LOOK, `
    :host { display: block; }
    p-autocomplete { width: 100%; }
    .option { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
    ox-trips-picture, .icon { flex: none; width: 3rem; height: 2.125rem; border-radius: var(--p-content-border-radius); }
    .icon { display: grid; place-items: center; background: var(--p-content-hover-background); }
    .names { display: grid; min-width: 0; line-height: 1.35; white-space: normal; }
    small { color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `],
})
export class PlaceField {
  private readonly atlas = inject(Atlas);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  /** Suggestions begin near this place. */
  readonly near = input<Place | null>(null);
  readonly inputId = input<string | undefined>(undefined);
  readonly label = input('Add a place');
  readonly placeholder = input('Add a place or a note');
  readonly size = input<'small' | undefined>(undefined);
  /** Offers what was typed as a note, or as a new place. */
  readonly free = input(true);
  readonly onPick = output<Pick>();
  protected readonly value = signal<unknown>('');
  /** What was typed. An object, so that every question gets a new answer: the field waits for one, also after the same words. */
  protected readonly typed = signal({ text: '' });

  protected readonly options = computed<Option[]>(() => {
    const [typed, near, trip] = [this.typed().text.trim(), this.near(), this.trips.current()];
    const cities = trip?.cities ?? [];
    const used = this.plan.used();
    const from = near ?? (cities.length ? { at: this.atlas.city(cities[0]).at, city: cities[0] } : null);
    const first = typed ? this.atlas.find(typed, cities) : from ? this.atlas.near(from, used) : [];
    const found = typed && first.length < 3 ? [...first, ...this.atlas.find(typed).filter((own) => !first.includes(own))] : first;
    const places = found.slice(0, 8).map((place): Option => {
      const metres = near ? apart(near, place) : 0;
      return {
        id: place.id, label: place.name, icon: placeKind(place.kind).icon, pick: { kind: 'place', place },
        detail: [placeKind(place.kind).name, this.atlas.city(place.city).name, used.has(place.id) ? 'in the plan already' : near && metres < 100_000 ? `${distance(metres)} away` : ''].filter(Boolean).join(' · '),
      };
    });
    const own: readonly Option[] = typed && this.free() ? [{ id: 'note', label: `“${typed}” as a note`, detail: 'Without a place on the map', icon: 'pi pi-pencil', pick: { kind: 'note', text: typed } }, { id: 'new', label: `“${typed}” as a new place`, detail: 'Point it out on the map', icon: 'pi pi-map-marker', pick: { kind: 'new', text: typed } }] : [];
    return [...places, ...own];
  });

  protected choose(option: Option): void {
    this.onPick.emit(option.pick);
    // The field empties for the next one.
    setTimeout(() => this.value.set(''));
    this.typed.set({ text: '' });
  }
}
