import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { OxMapDirections, OxMapDirectionsDeparture, OxMapDirectionsStop, localDateTime } from 'optimus-ext/map-directions';
import { OxReorderList, applyReorder } from 'optimus-ext/reorder-list';
import { LOOK } from './look';
import { Places } from './places';
import { StopField } from './stop-field';
import { Trip } from './trip';

/** Getting there: the stops to search, drag and swap, how and when, the ways to choose from and their steps. */
@Component({
  selector: 'ox-explore-directions',
  imports: [Button, CdkDrag, CdkDropList, Checkbox, FormsModule, OxDatetimePicker, OxMapDirections, OxMapDirectionsDeparture, OxMapDirectionsStop, OxReorderList, Select, StopField],
  template: `
    <div cdkDropList [oxReorderList]="ids()" (onReorder)="trip.stops.set(reorder(trip.stops(), $event))">
      <ox-map-directions
        [map]="places.map()?.controller ?? null" [(stops)]="trip.stops" [(mode)]="trip.mode" [modes]="trip.modes()" [(departAt)]="trip.departAt" [(arriveBy)]="trip.arriveBy"
        [(selectedId)]="trip.chosen" [routes]="trip.routes()" [state]="trip.state()" (onRequest)="trip.ask($event)" (onStepSelect)="trip.step.set(+$event.id)"
      >
        <ng-template oxMapDirectionsStop let-stop let-placeholder="placeholder" let-set="set" let-remove="remove">
          <ox-explore-stop cdkDrag cdkDragLockAxis="y" [attr.data-reorder-label]="stop.name || placeholder" [stop]="stop" [placeholder]="placeholder" [removable]="trip.stops().length > 2" (onPick)="set({ name: $event.title, position: $event.position })" (onClear)="set({ name: '', position: null })" (onRemove)="remove()" />
        </ng-template>
        <ng-template oxMapDirectionsDeparture>
          <div class="when">
            <p-select size="small" ariaLabel="When" [options]="whens" optionLabel="label" optionValue="value" [ngModel]="when()" (ngModelChange)="setWhen($event)" />
            <p-button size="small" severity="secondary" [text]="true" [icon]="wishes() ? 'pi pi-chevron-up' : 'pi pi-sliders-h'" label="Options" [pt]="{ root: { 'aria-expanded': wishes() } }" (onClick)="wishes.set(!wishes())" />
            @if (trip.departAt(); as at) {
              <ox-datetime-picker class="all" [ariaLabel]="trip.arriveBy() ? 'Arrive by' : 'Leave at'" [clearable]="false" [min]="now()" [ngModel]="at" (ngModelChange)="trip.departAt.set($event)" />
            }
            @if (wishes()) {
              <div class="all options">
                <label><p-checkbox binary [ngModel]="trip.quiet()" (ngModelChange)="trip.quiet.set($event); trip.again()" />Avoid main roads</label>
                <label><p-checkbox binary [ngModel]="trip.noTunnels()" (ngModelChange)="trip.noTunnels.set($event); trip.again()" />Avoid tunnels</label>
              </div>
            }
          </div>
        </ng-template>
      </ox-map-directions>
    </div>
    @if (trip.state() === 'idle') {
      <h3>Go to</h3>
      <ul class="rows">
        @for (it of near(); track it.id) {
          <li class="row"><i [class]="it.icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="trip.to(it.title, it.position)">{{ it.title }}</button><span class="muted short">{{ it.subtitle }}</span></span></li>
        }
      </ul>
    }
    @if (trip.state() === 'ready' && trip.answer() && !trip.following()) {
      <div class="foot">
        <span class="muted">{{ trip.arrival() }}</span>
        <div class="line">
          <p-button size="small" icon="pi pi-send" label="Start" (onClick)="trip.start()" />
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-share-alt" label="Share" (onClick)="share()" />
        </div>
      </div>
    }
  `,
  styles: [LOOK, `
    ox-map-directions { margin-inline: -0.75rem; }
    .when { display: flex; flex-wrap: wrap; flex: 1; align-items: center; justify-content: space-between; gap: 0.5rem; min-width: 0; }
    .all { flex: 1 1 100%; }
    .options { display: grid; gap: 0.5rem; padding: 0.25rem 0; font-size: 0.875rem; }
    .options label { display: flex; align-items: center; gap: 0.5rem; }
    .foot { position: sticky; bottom: -1rem; display: grid; gap: 0.5rem; margin: 0 -1rem -1rem; padding: 0.75rem 1rem 1rem; border-top: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
    ::ng-deep .cdk-drag-preview { border-radius: var(--p-content-border-radius); box-shadow: var(--p-overlay-popover-shadow); }
    ::ng-deep .cdk-drag-placeholder { opacity: 0.4; }
  `],
})
export class DirectionsPanel {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  protected readonly reorder = applyReorder;
  protected readonly wishes = signal(false);
  protected readonly ids = computed(() => this.trip.stops().map((stop) => stop.id));
  /** Where you may want to go: work, what you looked at, and what you keep. */
  protected readonly near = computed(() => {
    const kept = this.places.lists().flatMap((list) => list.places.flatMap((own) => { const it = this.places.spot(own.id); return it ? [{ id: it.id, title: it.title, subtitle: list.name, icon: list.icon, position: it.position }] : []; }));
    const own = [{ id: 'work', title: 'Work', subtitle: this.places.work().address, icon: 'pi pi-briefcase', position: this.places.work().position }, ...this.places.recent().map((it) => ({ id: it.id, title: it.title, subtitle: it.subtitle, icon: 'pi pi-history', position: it.position })), ...kept];
    return own.filter((it, index) => own.findIndex((one) => one.id === it.id) === index).slice(0, 7);
  });
  protected readonly whens = [{ value: 'now', label: 'Leave now' }, { value: 'leave', label: 'Leave at' }, { value: 'arrive', label: 'Arrive by' }];
  protected readonly when = computed(() => (!this.trip.departAt() ? 'now' : this.trip.arriveBy() ? 'arrive' : 'leave'));
  protected readonly now = computed(() => localDateTime(this.places.now()));

  protected setWhen(when: string): void {
    this.trip.departAt.set(when === 'now' ? null : (this.trip.departAt() ?? localDateTime(new Date(Date.now() + 30 * 60_000))));
    this.trip.arriveBy.set(when === 'arrive');
  }

  protected share(): void {
    const stops = this.trip.stops();
    this.places.share(`${stops[0].name} to ${stops.at(-1)!.name}`, `${this.trip.arrival()}, ${this.trip.answer()!.summary}`, `directions/${this.trip.mode()}/${stops.map((stop) => stop.position?.map((own) => own.toFixed(5)).join()).join('/')}`);
  }
}
