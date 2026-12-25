import { Component, computed, inject, input } from '@angular/core';
import { LEASERS } from './data';
import type { Person } from './model';
import { Office } from './office';
import { type MapPlace, PlacesMap } from './places-map';
import { Staff } from './staff';
import { listed, people, today } from './words';

/** Where the company is, where the cars come from, and where people worked before. Homes only for who may know them. */
@Component({
  selector: 'ox-hrm-people-map',
  imports: [PlacesMap],
  template: `<ox-hrm-map label="Places of the company" [places]="places()" [off]="['former', 'lease']" />`,
  styles: `:host { display: block; flex: 1; min-height: 24rem; padding-bottom: 1rem; } ox-hrm-map { height: 100%; }`,
})
export class PeopleMap {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly places = computed<readonly MapPlace[]>(() => {
    const all = this.people();
    const sites = this.office.sites().map((site): MapPlace => {
      const often = all.filter((own) => own.days.some((day) => own.where[day] === site.id));
      const now = all.filter((own) => this.staff.whereOn(own, today()) === site.id);
      return { id: site.id, kind: 'site', name: `${site.kind} ${site.name}`, text: site.address, more: `${people(now.length)} today, ${often.length} in a week`, spot: site.spot, people: now.map(({ id }) => id) };
    });
    const homes = all.filter(({ id, spot }) => spot && this.staff.may('home', id)).map((own): MapPlace => ({ id: `home-${own.id}`, kind: 'home', name: own.name, text: own.address, spot: own.spot!, people: [own.id] }));
    const leases = LEASERS.map((own): MapPlace => {
      const drivers = all.filter(({ vehicle }) => vehicle?.company === own.name);
      return { id: own.name, kind: 'lease', name: own.name, text: own.city, more: drivers.length ? `Cars of ${people(drivers.length)}` : 'No cars', spot: own.spot, people: drivers.map(({ id }) => id) };
    });
    // Two who worked at the same company share a place.
    const former = new Map<string, MapPlace>();
    for (const own of all) for (const job of own.before) {
      const before = former.get(job.company);
      const who = [...(before?.people ?? []), ...(before?.people?.includes(own.id) ? [] : [own.id])];
      former.set(job.company, { id: job.company, kind: 'former', name: job.company, text: job.city, more: listed(who.map((id) => this.staff.person(id).name)), spot: job.spot, people: who });
    }
    return [...sites, ...homes, ...leases, ...former.values()];
  });
}
