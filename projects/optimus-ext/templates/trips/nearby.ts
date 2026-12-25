import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Atlas } from './atlas';
import { placeKind } from './kinds';
import { LOOK } from './look';
import type { Place, Stop, Trip } from './model';
import { PictureView } from './parts';
import { Plan } from './plan';
import { apart } from './routes';
import { distance } from './words';

/** What is close to a stop and not in the plan yet; one press puts it right after it. */
@Component({
  selector: 'ox-trips-nearby',
  imports: [Button, PictureView],
  template: `
    <ul>
      @for (own of rows(); track own.place.id) {
        <li><ox-trips-picture [of]="own.place.picture" /><span class="names grow"><span class="cut">{{ own.place.name }}</span><span class="muted small cut">{{ own.detail }}</span></span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'Put ' + own.place.name + ' in the plan'" title="Put it in the plan" (onClick)="add(own.place)" /></li>
      } @empty { <li class="muted small">Everything around here is in your plan already.</li> }
    </ul>
  `,
  styles: [LOOK, `
    ul { display: grid; gap: 0.5rem; }
    li { display: flex; align-items: center; gap: 0.75rem; }
    ox-trips-picture { flex: none; width: 3.5rem; height: 2.5rem; border-radius: var(--p-content-border-radius); }
    .names { display: grid; line-height: 1.4; }
  `],
})
export class Nearby {
  private readonly atlas = inject(Atlas);
  private readonly plan = inject(Plan);
  readonly trip = input.required<Trip>();
  readonly stop = input.required<Stop>();
  readonly place = input.required<Place>();
  protected readonly rows = computed(() => this.atlas.near(this.place(), this.plan.used()).filter((own) => apart(this.place(), own) < 2500).slice(0, 4).map((place) => ({ place, detail: `${placeKind(place.kind).name}, ${distance(apart(this.place(), place))}` })));

  protected add(place: Place): void {
    const at = (this.plan.byWhere().get(this.stop().where) ?? []).findIndex(({ stop }) => stop.id === this.stop().id);
    this.plan.add(this.trip(), this.stop().where, place, {}, at + 1);
  }
}
