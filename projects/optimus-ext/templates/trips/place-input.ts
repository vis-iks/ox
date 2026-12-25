import { Component, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Atlas } from './atlas';
import { placeKind } from './kinds';
import type { Place, PlaceKind } from './model';
import { Trips } from './trips';

/** A place in a form: one that is known, or just what you type. Its value is the id of the place, or the text. */
@Component({
  selector: 'ox-trips-place-input',
  imports: [AutoComplete, FormsModule],
  template: `
    <p-autocomplete fluid appendTo="body" optionLabel="name" scrollHeight="16rem" [minLength]="0" [completeOnFocus]="true" [delay]="100" [inputId]="inputId()" [placeholder]="placeholder()" [suggestions]="$any(found())" [ngModel]="shown()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($event)" (completeMethod)="typed.set({ text: $event.query })">
      <ng-template #item let-own><span class="own"><span>{{ own.name }}</span><small>{{ detail(own) }}</small></span></ng-template>
    </p-autocomplete>
  `,
  styles: `:host { display: block; min-width: 0; } p-autocomplete { width: 100%; } .own { display: grid; line-height: 1.35; white-space: normal; } small { color: var(--p-text-muted-color); font-size: 0.8125rem; }`,
})
export class PlaceInput {
  private readonly atlas = inject(Atlas);
  private readonly trips = inject(Trips);
  readonly inputId = input.required<string>();
  readonly placeholder = input('');
  /** These first: airports for a flight, hotels for a bed. */
  readonly kinds = input<readonly PlaceKind[]>([]);
  readonly place = model('');
  /** What was typed. An object, so that every question gets a new answer: the field waits for one, also after the same words. */
  protected readonly typed = signal({ text: '' });
  protected readonly shown = computed(() => this.atlas.place(this.place()) ?? this.place());
  protected readonly found = computed<Place[]>(() => {
    const cities = this.trips.current()?.cities ?? [];
    const typed = this.typed().text;
    const here = this.atlas.find(typed, cities, this.kinds());
    const rest = this.atlas.find(typed, [], this.kinds()).filter((own) => !here.includes(own));
    return [...here, ...rest].slice(0, 12);
  });
  protected readonly detail = (own: Place): string => `${placeKind(own.kind).name}, ${this.atlas.city(own.city).name}`;

  protected set(value: Place | string | null): void {
    this.place.set(typeof value === 'string' ? value : value?.id ?? '');
  }
}
