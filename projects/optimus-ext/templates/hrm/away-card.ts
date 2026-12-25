import { Component, computed, inject } from '@angular/core';
import { Leaves } from './leaves';
import { LOOK } from './look';
import { Office } from './office';
import { PersonLink, PlaceLink } from './parts';
import { Staff } from './staff';
import { shortDay, today, weekday } from './words';

/** Who is where today, and who is not there. */
@Component({
  selector: 'ox-hrm-away',
  imports: [PersonLink, PlaceLink],
  template: `
    <header><h2 class="sub grow">Today</h2><a class="link muted small" [oxPlace]="{ page: 'leave' }">Calendar</a></header>
    @if (free()) { <p class="muted small pad">{{ free() }}: nobody has to work.</p> }
    @else {
      <dl class="small">@for (own of places(); track own.id) { <dt><i [class]="own.icon" aria-hidden="true"></i>{{ own.name }}</dt><dd class="number">{{ own.many }}</dd> }</dl>
    }
    @if (away().length) {
      <h3 class="small muted">Away</h3>
      <ul>@for (own of away(); track own.id) { <li><ox-hrm-person [id]="own.person" [detail]="own.text" /></li> }</ul>
    } @else if (!free()) { <p class="muted small pad">Everybody is there.</p> }
  `,
  styles: [LOOK, `
    :host { display: block; }
    dl { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.5rem 1rem; padding: 0.75rem 1rem; }
    dt { display: flex; align-items: center; gap: 0.5rem; }
    dt i { color: var(--p-text-muted-color); }
    h3 { padding: 0.5rem 1rem 0; border-top: 1px solid var(--p-content-border-color); font-weight: 400; }
    ul { display: grid; gap: 0.625rem; padding: 0.5rem 1rem 0.875rem; }
    .pad { padding: 0.75rem 1rem; }
  `],
  host: { class: 'box' },
})
export class AwayCard {
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly free = computed(() => this.office.free().get(today()));
  protected readonly away = computed(() => this.leaves.away(today()).filter(({ person }) => this.staff.person(person).days.includes(weekday(today()))).map((own) => ({ id: own.id, person: own.person, text: [this.leaves.kindFor(own).name, own.half ? `this ${own.half}` : own.to > today() ? `until ${shortDay(own.to)}` : ''].filter(Boolean).join(', ') })));
  protected readonly places = computed(() => {
    const gone = new Set(this.leaves.away(today()).filter(({ half }) => !half).map(({ person }) => person));
    const there = this.staff.working().filter(({ id }) => !gone.has(id));
    return this.office.wheres().map((own) => ({ ...own, many: there.filter((person) => this.staff.whereOn(person, today()) === own.id).length })).filter(({ many }) => many);
  });
}
