import { Component, computed, inject, input, viewChild } from '@angular/core';
import { haversineDistance } from 'optimus-ext/geo';
import { Card } from './card';
import { LEASERS } from './data';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { type MapPlace, PLACE_KINDS, PlacesMap } from './places-map';
import { Staff } from './staff';
import { addDays, listed, mondayOf, today, weekdayName } from './words';

/** The places of somebody's life with us: home, where they work, where the car comes from and where they worked before. */
@Component({
  selector: 'ox-hrm-person-map',
  imports: [Card, PlacesMap],
  template: `
    <ox-hrm-card flush title="On the map">
      <div class="both">
        <ox-hrm-map [label]="'Places of ' + person().name" [places]="places()" [from]="home() ? person().spot : null" [off]="far() ? ['former'] : []" />
        <ul class="small">
          @for (own of places(); track own.id) {
            <li><button type="button" (click)="map()?.show(own.id)"><span class="dot" [style.background]="kinds[own.kind].color"><i class="pi" [class]="kinds[own.kind].icon" aria-hidden="true"></i></span><span class="grow"><span class="strong block cut">{{ own.name }}</span><span class="muted block cut">{{ own.more || own.text }}</span></span>@if (away(own); as km) { <span class="muted number">{{ km }}</span> }</button></li>
          }
        </ul>
      </div>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .both { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; height: 24rem; }
    ox-hrm-map { min-height: 0; --p-oxmap-border-radius: 0; --p-oxmap-border-width: 0; }
    ul { overflow: auto; padding: 0.375rem; border-inline-start: 1px solid var(--p-content-border-color); }
    button { display: flex; align-items: center; gap: 0.625rem; width: 100%; padding: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    .dot { display: grid; flex: none; width: 1.75rem; height: 1.75rem; place-items: center; border-radius: 50%; color: #fff; }
    .dot i { font-size: 0.8125rem; }
    .block { display: block; }
    .strong { font-weight: 500; }
    @container (max-width: 44rem) { .both { grid-template-columns: minmax(0, 1fr); grid-template-rows: 18rem auto; height: auto; } ul { border: 0; border-top: 1px solid var(--p-content-border-color); } }
  `],
})
export class PersonMap {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly kinds = PLACE_KINDS;
  protected readonly map = viewChild(PlacesMap);
  protected readonly home = computed(() => !!this.person().spot && this.staff.may('home', this.person().id));
  /** A job in another country would make the rest one dot. */
  protected readonly far = computed(() => this.person().before.some(({ spot }) => haversineDistance([...spot], [5.3, 52.2]) > 260_000));
  protected readonly places = computed<readonly MapPlace[]>(() => {
    const own = this.person();
    const monday = mondayOf(today());
    const sites = this.office.sites().map((site) => ({ site, days: own.days.filter((day) => own.where[day] === site.id) })).filter(({ days }) => days.length)
      .map(({ site, days }): MapPlace => ({ id: site.id, kind: 'site', name: `${site.kind} ${site.name}`, text: site.address, more: listed(days.map((day) => weekdayName(addDays(monday, day - 1)))), spot: site.spot }));
    const lease = LEASERS.find(({ name }) => name === own.vehicle?.company);
    return [
      ...(this.home() ? [{ id: 'home', kind: 'home' as const, name: 'Home', text: own.address, spot: own.spot! }] : []),
      ...sites,
      ...(lease ? [{ id: 'lease', kind: 'lease' as const, name: lease.name, text: `Garage in ${lease.city}`, more: `${own.vehicle!.model}, ${lease.city}`, spot: lease.spot }] : []),
      ...own.before.map((job): MapPlace => ({ id: job.id, kind: 'former', name: job.company, text: `${job.role}, ${job.city}`, more: `${job.from.slice(0, 4)} – ${job.to.slice(0, 4)}, ${job.city}`, spot: job.spot })),
    ];
  });

  /** How far it is from home as the crow flies, for who may know where that is. */
  protected away({ kind, spot }: MapPlace): string | null {
    const { spot: home } = this.person();
    return this.home() && home && kind === 'site' ? `${Math.round(haversineDistance([...home], [...spot]) / 1000)} km` : null;
  }
}
