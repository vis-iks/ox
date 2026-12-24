import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMapSearch } from 'optimus-ext/map-search';
import { clock } from './hours';
import { LOOK } from './look';
import { Places } from './places';
import { MOVES, type Mode, Timeline, type Visit } from './timeline';

const minutes = (text: string): number => Number(text.slice(0, 2)) * 60 + Number(text.slice(3, 5));

/** Where it was, from when to when, and how you came there. */
@Component({
  selector: 'ox-explore-visit-form',
  imports: [Button, FormsModule, InputText, OxMapSearch, Select],
  template: `
    <form class="fields" (ngSubmit)="save()" (keydown.escape)="onClose.emit()">
      <span class="label">Place</span>
      <ox-map-search ariaLabel="Place" placeholder="Place or street" [(value)]="text" [map]="places.map()?.controller ?? null" [results]="results()" [recent]="places.recent()" [flyOnSelect]="false" (onSearch)="results.set(found($event))" (onSelect)="place.set($event)" (onClear)="place.set(null)" />
      <div class="times">
        <label>From<input pInputText pSize="small" type="time" name="from" [ngModel]="from()" (ngModelChange)="from.set($event)" /></label>
        <label>Until<input pInputText pSize="small" type="time" name="to" [ngModel]="to()" (ngModelChange)="to.set($event)" /></label>
        <label>Came by<p-select size="small" name="mode" ariaLabel="Came by" [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" /></label>
      </div>
      @if (wrong()) { <span class="shut small" role="alert">Until has to be later than from.</span> }
      <div class="line end">
        @if (visit(); as own) { <p-button type="button" size="small" severity="danger" [text]="true" label="Delete" (onClick)="timeline.remove(own.id)" /><span class="grow"></span> }
        <p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="onClose.emit()" />
        <p-button type="submit" size="small" label="Save" [disabled]="!place() || wrong()" />
      </div>
    </form>
  `,
  styles: [LOOK, `
    form { padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
    .times { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin: 0.5rem 0; }
    .times label { display: grid; gap: 0.375rem; min-width: 0; }
    .times label:last-child { grid-column: 1 / -1; }
    .small { font-size: 0.875rem; }
  `],
})
export class VisitForm {
  protected readonly places = inject(Places);
  protected readonly timeline = inject(Timeline);
  /** The visit to change; none makes a new one. */
  readonly visit = input<Visit | null>(null);
  readonly onClose = output<void>();
  protected readonly modes = (Object.keys(MOVES) as Mode[]).map((value) => ({ value, label: MOVES[value].text }));
  protected readonly place = linkedSignal<MapPlace | null>(() => {
    const own = this.visit();
    return own ? { id: own.spot ?? own.name, title: own.name, position: own.position } : null;
  });
  protected readonly text = linkedSignal(() => this.place()?.title ?? '');
  protected readonly from = linkedSignal(() => clock(this.visit()?.from ?? 12 * 60));
  protected readonly to = linkedSignal(() => clock(Math.min(1439, this.visit()?.to ?? 13 * 60)));
  protected readonly mode = linkedSignal<Mode>(() => this.visit()?.mode ?? 'walk');
  protected readonly results = signal<readonly MapPlace[]>([]);
  protected readonly wrong = computed(() => minutes(this.to()) <= minutes(this.from()));

  protected found(text: string): readonly MapPlace[] {
    return this.places.matches(text).filter((it) => !it.id.startsWith('kind:'));
  }

  protected save(): void {
    const [place, own] = [this.place(), this.visit()];
    if (!place || this.wrong()) return;
    this.timeline.save({ id: own?.id, spot: this.places.spot(place.id)?.id ?? null, name: place.title, position: place.position, city: own?.name === place.title ? own.city : 'Amsterdam', from: minutes(this.from()), to: minutes(this.to()), mode: this.mode() });
  }
}
