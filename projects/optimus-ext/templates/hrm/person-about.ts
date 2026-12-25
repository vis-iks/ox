import { Component, computed, inject, input } from '@angular/core';
import { AroundCard } from './around-card';
import { ClothesCard } from './clothes-card';
import { ContactCard } from './contact-card';
import { HealthCard } from './health-card';
import { LOOK } from './look';
import type { Person } from './model';
import { PersonMap } from './person-map';
import { Staff } from './staff';
import { TeamsCard } from './teams-card';
import { ThanksCard } from './thanks-card';
import { VehicleCard } from './vehicle-card';
import { WhereCard } from './where-card';

/** Somebody at a glance: how to reach them, where they are, with whom they work and how they get there. */
@Component({
  selector: 'ox-hrm-about',
  imports: [AroundCard, ClothesCard, ContactCard, HealthCard, PersonMap, TeamsCard, ThanksCard, VehicleCard, WhereCard],
  template: `
    @let own = person();
    <div class="stack">
      <ox-hrm-contact [person]="own" />
      <ox-hrm-health [person]="own" />
      @if (work()) { <ox-hrm-vehicle [person]="own" />@if (own.sizes) { <ox-hrm-clothes [person]="own" /> } }
    </div>
    <div class="stack">
      <ox-hrm-where [person]="own" />
      <ox-hrm-teams [person]="own" />
      <ox-hrm-around [person]="own" />
      <ox-hrm-thanks [person]="own" />
    </div>
    <ox-hrm-person-map class="wide" [person]="own" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1.25rem; }
    .stack { gap: 1.25rem; }
    .wide { grid-column: 1 / -1; }
    @container (max-width: 52rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class PersonAbout {
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly work = computed(() => this.staff.may('work', this.person().id));
}
