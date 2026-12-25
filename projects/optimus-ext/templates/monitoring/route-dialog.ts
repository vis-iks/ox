import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { Alerts } from './alerts';
import { DIALOG } from './dialog';
import { LabelMatchers } from './label-matchers';
import { LOOK } from './look';
import type { Route } from './model';
import { MINUTE } from './noise';
import { longLength, newId } from './words';

const AGAIN = [15, 30, 60, 240, 720, 1440];
const EMPTY: Route = { id: '', matchers: [], contact: '', goesOn: false, again: 240 };

/** One route: for which alerts it is, and who hears about them. */
@Component({
  selector: 'ox-monitoring-route',
  imports: [Button, Checkbox, DIALOG, FormsModule, LabelMatchers, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="route()?.id ? 'Change the route' : 'New route'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!route()" (visibleChange)="$event || route.set(null)">
      @if (route()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><span class="label">Alerts where</span>
            @if (last()) { <p class="muted small">This is the last route: it takes whatever is left.</p> } @else { <ox-monitoring-label-matchers none="Choose at least one label" [matchers]="own().matchers" (matchersChange)="set({ matchers: $event })" /> }
          </div>
          <div class="two">
            <div class="field"><label for="monitoring-route-contact">Go to</label><p-select inputId="monitoring-route-contact" name="contact" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(alerts.contacts())" [ngModel]="own().contact" (ngModelChange)="set({ contact: $event })" /></div>
            <div class="field"><label for="monitoring-route-again">Said again after</label><p-select inputId="monitoring-route-again" name="again" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="lengths" [ngModel]="own().again" (ngModelChange)="set({ again: $event })" /></div>
          </div>
          @if (!last()) { <label class="line check"><p-checkbox name="on" [binary]="true" [ngModel]="own().goesOn" (ngModelChange)="set({ goesOn: $event })" />Look further for others to tell</label> }
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="route.set(null)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.check { cursor: pointer; }`],
})
export class RouteDialog {
  protected readonly alerts = inject(Alerts);
  /** Without an id it is a new one. */
  readonly route = model<Route | null>(null);
  protected readonly lengths = AGAIN.map((id) => ({ id, name: longLength(id * MINUTE) }));
  protected readonly own = linkedSignal<Route>(() => this.route() ?? EMPTY);
  protected readonly last = computed(() => !!this.own().id && this.alerts.routes().at(-1)?.id === this.own().id);
  protected readonly ready = computed(() => !!this.own().contact && (this.last() || (this.own().matchers.length > 0 && this.own().matchers.every(({ value }) => value))));

  protected set(patch: Partial<Route>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (!this.ready()) return;
    this.alerts.saveRoute({ ...this.own(), id: this.own().id || newId('route') });
    this.route.set(null);
  }
}
