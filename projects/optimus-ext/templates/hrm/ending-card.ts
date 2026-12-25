import { Component, computed, inject, input } from '@angular/core';
import { Files } from './files';
import { LOOK } from './look';
import type { Person, Tab } from './model';
import { Face, PlaceLink } from './parts';
import { dayFromNow, shortDay, today } from './words';

/** How far ahead to look, in days. */
const AHEAD = 180;

/** Contracts, trials, lease cars and certificates that end: what somebody has to decide on or renew. */
@Component({
  selector: 'ox-hrm-ending',
  imports: [Face, PlaceLink],
  template: `
    <header><div><h2 class="sub">What ends in the next half year</h2><p class="muted small">Contracts, trial times, lease cars and certificates.</p></div></header>
    <ul>
      @for (own of all(); track own.id) { <li><ox-hrm-face size="small" [id]="own.person" /><a class="link grow cut" [oxPlace]="{ page: 'people', person: own.person, tab: own.tab }">{{ own.name }}</a><span class="what cut muted small">{{ own.what }}</span><span class="day number small" [class.bad]="own.day < now">{{ own.day < now ? 'Over since ' + day(own.day) : day(own.day) }}</span></li> }
      @empty { <li class="muted">Nothing ends.</li> }
    </ul>
  `,
  styles: [LOOK, `:host { display: block; } header { padding-block: 0.75rem !important; } li { display: grid; grid-template-columns: 1.5rem minmax(0, 1fr) minmax(0, 1.3fr) 8rem; align-items: center; gap: 0.75rem; min-height: 2.75rem; box-sizing: border-box; padding: 0.375rem 1rem; } li + li { border-top: 1px solid var(--p-content-border-color); } li.muted { display: flex; } .day { text-align: end; } @media (max-width: 40rem) { li { grid-template-columns: 1.5rem minmax(0, 1fr) auto; } .what { grid-row: 2; grid-column: 2 / -1; } }`],
  host: { class: 'box' },
})
export class EndingCard {
  private readonly files = inject(Files);
  readonly people = input.required<readonly Person[]>();
  protected readonly now = today();
  protected readonly day = shortDay;
  protected readonly all = computed(() => {
    const until = dayFromNow(AHEAD);
    const here = new Map(this.people().map((own) => [own.id, own]));
    const rows: { readonly id: string; readonly person: string; readonly name: string; readonly what: string; readonly day: string; readonly tab: Tab }[] = [];
    for (const { id, name, until: contract, trial, vehicle } of here.values()) {
      if (contract) rows.push({ id: `c-${id}`, person: id, name, what: 'Temporary contract', day: contract, tab: 'pay' });
      if (trial && trial >= this.now) rows.push({ id: `t-${id}`, person: id, name, what: 'Trial time', day: trial, tab: 'reviews' });
      if (vehicle?.kind === 'lease') rows.push({ id: `v-${id}`, person: id, name, what: `Lease of the ${vehicle.model}`, day: vehicle.until, tab: 'about' });
    }
    for (const { id, person, name, ends } of this.files.papers()) if (ends && here.has(person)) rows.push({ id: `p-${id}`, person, name: here.get(person)!.name, what: name, day: ends, tab: 'papers' });
    return rows.filter(({ day }) => day <= until).sort((a, b) => a.day.localeCompare(b.day));
  });
}
