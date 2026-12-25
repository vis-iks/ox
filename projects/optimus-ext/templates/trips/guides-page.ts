import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GUIDES } from './data-guides';
import { Desk } from './desk';
import { GuideCard } from './guide-card';
import { GuideView } from './guide-view';
import { CITIES } from './kinds';
import { LOOK } from './look';

/** Guides: a list of them by country, or one that is open. */
@Component({
  selector: 'ox-trips-guides',
  imports: [FormsModule, GuideCard, GuideView, SelectButton],
  template: `
    @if (open(); as guide) { <ox-trips-guide-view [guide]="guide" /> }
    @else {
      <div class="page">
        <div class="line wrap"><p class="grow muted">What others did there, day by day. Take one place out of it, a day, or all of it.</p><p-selectbutton size="small" ariaLabel="Where" [allowEmpty]="false" [options]="countries" [ngModel]="country()" (ngModelChange)="country.set($event)" /></div>
        <div class="cards">@for (guide of shown(); track guide.id) { <ox-trips-guide-card [guide]="guide" /> }</div>
      </div>
    }
  `,
  styles: [LOOK, `:host { display: block; height: 100%; } .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr)); gap: 1rem; } .grow { flex-basis: 16rem; }`],
})
export class GuidesPage {
  private readonly desk = inject(Desk);
  protected readonly countries = ['Everywhere', ...new Set(GUIDES.map(({ city }) => CITIES[city].country))];
  protected readonly country = signal('Everywhere');
  protected readonly open = computed(() => GUIDES.find(({ id }) => id === this.desk.place().guide) ?? null);
  protected readonly shown = computed(() => GUIDES.filter(({ city }) => this.country() === 'Everywhere' || CITIES[city].country === this.country()));
}
