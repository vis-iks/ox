import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { formatLngLat } from 'optimus-ext/geo';
import { LOOK } from './look';
import type { Label } from './model';
import { Notices } from './notice';
import { Places } from './places';
import { SpotList } from './spot-list';
import { Trip } from './trip';

/** A point on the map without a place: its address, and what you can do from there. */
@Component({
  selector: 'ox-explore-pin',
  host: { '(keydown.escape)': 'places.back()' },
  imports: [Button, SpotList],
  template: `
    @let it = pin();
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" [label]="places.backTo()" (onClick)="places.back()" />
    <h2>{{ it.name }}</h2>
    <ul class="rows">
      <li class="row"><i class="pi pi-map-marker" aria-hidden="true"></i><span class="grow">{{ it.address }}</span></li>
      <li class="row"><i class="pi pi-compass" aria-hidden="true"></i><span class="grow number">{{ position() }}</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-copy" ariaLabel="Copy the coordinates" (onClick)="copy()" /></li>
    </ul>
    <div class="line">
      <p-button size="small" icon="pi pi-directions" label="Directions" (onClick)="trip.to(name(), it.position)" />
      <p-button size="small" severity="secondary" [outlined]="true" label="Start from here" (onClick)="trip.from(name(), it.position)" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-share-alt" ariaLabel="Share" (onClick)="places.share(it.name, it.address, 'at/' + exact())" />
    </div>
    <p-button class="start" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a missing place here" (onClick)="places.edit(null, it.position)" />
    <h3>Around here</h3>
    <ox-explore-spots [spots]="around()" />
  `,
  styles: [LOOK, `
    .number { font-variant-numeric: tabular-nums; }
    .start { justify-self: start; margin-inline-start: -0.5rem; }
  `],
})
export class PinPanel {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  private readonly notices = inject(Notices);
  readonly pin = input.required<Label>();
  protected readonly name = computed(() => (this.pin().name === 'Dropped pin' ? this.pin().address : this.pin().name));
  protected readonly position = computed(() => formatLngLat(this.pin().position));
  protected readonly around = computed(() => {
    const [lng, lat] = this.pin().position;
    const away = (at: readonly [number, number]): number => Math.hypot((at[0] - lng) * 0.61, at[1] - lat);
    return [...this.places.spots()].sort((a, b) => away(a.position) - away(b.position)).slice(0, 4);
  });

  /** To the metre. */
  protected readonly exact = computed(() => `${this.pin().position[1].toFixed(5)},${this.pin().position[0].toFixed(5)}`);

  protected copy(): void {
    void navigator.clipboard?.writeText(this.exact());
    this.notices.say('Coordinates copied');
  }
}
