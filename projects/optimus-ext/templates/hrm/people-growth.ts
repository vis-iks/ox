import { Component, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { STANDINGS, fit, standing } from './growth';
import { LOOK } from './look';
import type { Person } from './model';
import { GROWTH_ROOM, GROWTH_WHEN } from './names';
import { Office } from './office';
import { Face, PersonLink, PlaceLink } from './parts';
import { Staff } from './staff';

const SEVERITY = { now: 'success', year: 'info', later: 'secondary' } as const;

/** Who can go on, and who could follow whom. Only for who leads them, and for the office. */
@Component({
  selector: 'ox-hrm-growth-map',
  imports: [Face, OxEmptyState, PersonLink, PlaceLink, Tag],
  template: `
    @if (known().length) {
      <section class="stack tight" aria-label="How people do, and how far they can go">
        <h2 class="sub">How people do, and how far they can go</h2>
        <div class="grid">
          @for (room of [3, 2, 1]; track room) {
            <p class="small muted side">{{ rooms[room] }}</p>
            @for (does of [0, 1, 2]; track does) {
              <div class="cell" [class.hot]="room === 3 && does > 0" [class.warm]="(room === 3 && !does) || (room === 2 && does > 0)">
                @for (own of cells()[room + '-' + does]; track own.id) { <a class="link who" [oxPlace]="{ page: 'people', person: own.id, tab: 'career' }"><ox-hrm-face size="small" [id]="own.id" />{{ own.name }}</a> }
              </div>
            }
          }
          <span></span>@for (name of standings; track name) { <p class="small muted foot">{{ name }}</p> }
        </div>
      </section>
      <section class="box" aria-label="Who could follow">
        <header><div><h2 class="sub">If somebody leaves</h2><p class="muted small">Who could take over, and how much of that job they can do already.</p></div></header>
        <ul>
          @for (own of heads(); track own.person.id) {
            <li><ox-hrm-person detail="" [id]="own.person.id" /><div class="grow line wrap next">@for (next of own.next; track next.id) { <span class="line follower"><ox-hrm-person small [id]="next.id" /><p-tag [severity]="next.severity" [value]="next.when" /><span class="muted small number">{{ next.fit }}%</span></span> } @empty { <span class="small none"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>Nobody yet</span> }</div></li>
          }
        </ul>
      </section>
    } @else { <ox-empty-state icon="pi pi-chart-line" title="Nothing to show" text="Write down on somebody’s career page how they can go on." [showActionButton]="false" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.5rem; padding-bottom: 1.5rem; }
    .grid { display: grid; grid-template-columns: 7rem repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
    .side { align-self: center; }
    .foot { text-align: center; }
    .cell { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0.375rem; box-sizing: border-box; min-height: 6.5rem; padding: 0.625rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 60%, var(--p-content-background)); }
    .warm { background: color-mix(in srgb, var(--p-primary-color) 8%, var(--p-content-background)); }
    .hot { background: color-mix(in srgb, var(--p-primary-color) 17%, var(--p-content-background)); }
    .who { display: inline-flex; align-items: center; gap: 0.375rem; height: 1.875rem; box-sizing: border-box; padding: 0.1875rem 0.625rem 0.1875rem 0.1875rem; border-radius: 1rem; background: var(--p-content-background); font-size: 0.875rem; }
    li { display: flex; align-items: center; gap: 0.75rem 1rem; padding: 0.625rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > ox-hrm-person { flex: 0 0 15rem; }
    .next { gap: 0.5rem 1.25rem; }
    .none { display: inline-flex; align-items: center; gap: 0.375rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    @container (max-width: 44rem) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .side { grid-column: 1 / -1; margin-top: 0.5rem; } .grid > span { display: none; } li { flex-direction: column; align-items: stretch; } li > ox-hrm-person { flex: none; } }
  `],
})
export class PeopleGrowth {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly rooms = GROWTH_ROOM;
  protected readonly standings = STANDINGS;
  protected readonly known = computed(() => this.people().filter((own) => own.growth && own.id !== this.office.viewer() && this.staff.may('work', own.id)));
  protected readonly cells = computed(() => {
    const all: Record<string, Person[]> = {};
    for (const own of this.known()) (all[`${own.growth!.room}-${standing(own)}`] ??= []).push(own);
    return all;
  });
  /** Everybody who leads somebody, with who wants or can do that job. */
  protected readonly heads = computed(() => {
    const all = this.staff.here().filter((own) => this.staff.under(own.id).length && (this.office.access() === 'hr' || own.id === this.office.viewer() || this.staff.leads(this.office.viewer(), own.id)));
    const order = { now: 0, year: 1, later: 2 };
    return all.map((person) => ({
      person,
      next: this.staff.here().filter((own) => own.id !== person.id && own.growth?.next === person.role && this.staff.may('work', own.id))
        .sort((a, b) => order[a.growth!.when] - order[b.growth!.when])
        .map((own) => ({ id: own.id, when: GROWTH_WHEN[own.growth!.when], severity: SEVERITY[own.growth!.when], fit: fit(own, person.role) })),
    }));
  });
}
