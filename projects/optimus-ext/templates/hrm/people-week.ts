import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { PersonLink } from './parts';
import { Staff } from './staff';
import { addDays, mondayOf, shortDay, span, today, weekday, weekdayName } from './words';

/** Who works where on each day of a week, and how many come to each place. */
@Component({
  selector: 'ox-hrm-week',
  imports: [Button, PersonLink],
  template: `
    <div class="line"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-chevron-left" ariaLabel="The week before" title="The week before" (onClick)="move(-7)" /><h2 class="sub number">{{ title() }}</h2><p-button size="small" severity="secondary" [text]="true" icon="pi pi-chevron-right" ariaLabel="The week after" title="The week after" (onClick)="move(7)" />@if (monday() !== thisWeek) { <p-button size="small" severity="secondary" [outlined]="true" label="This week" (onClick)="monday.set(thisWeek)" /> }</div>
    <div class="scroll box">
      <table>
        <thead><tr><th scope="col" class="first">Name</th>@for (day of days(); track day) { <th scope="col" [class.now]="day === now">{{ name(day) }} <span class="number">{{ short(day) }}</span></th> }</tr></thead>
        <tbody>
          @for (row of rows(); track row.person.id) {
            <tr><th scope="row" class="first"><ox-hrm-person small [id]="row.person.id" /></th>@for (cell of row.cells; track cell.day) { <td [class.now]="cell.day === now">@if (cell.icon) { <span class="cell" [attr.data-hue]="cell.hue"><i [class]="cell.icon" aria-hidden="true"></i>{{ cell.text }}</span> } @else { <span class="muted">{{ cell.text }}</span> }</td> }</tr>
          }
        </tbody>
        <tfoot>@for (place of sums(); track place.id) { <tr><th scope="row" class="first"><span class="line"><i class="muted" [class]="place.icon" aria-hidden="true"></i>{{ place.name }}</span></th>@for (many of place.many; track $index) { <td class="number" [class.muted]="!many">{{ many }}</td> }</tr> }</tfoot>
      </table>
    </div>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 0.75rem; flex: 1; min-height: 0; padding-bottom: 1rem; }
    .scroll { overflow: auto; flex: 0 1 auto; min-height: 0; }
    table { width: 100%; border-collapse: separate; border-spacing: 0; }
    th, td { box-sizing: border-box; min-width: 9rem; padding: 0.375rem 0.625rem; border-bottom: 1px solid var(--p-content-border-color); text-align: start; white-space: nowrap; font-weight: 400; }
    thead th { position: sticky; top: 0; z-index: 1; background: var(--p-content-background); font-weight: 600; }
    thead th span { color: var(--p-text-muted-color); font-weight: 400; }
    thead th.now { color: var(--p-primary-color); }
    .first { position: sticky; inset-inline-start: 0; min-width: 12rem; background: var(--p-content-background); }
    thead .first { z-index: 2; }
    tfoot tr:first-child > * { border-top: 1px solid var(--p-content-border-color); }
    tfoot tr:last-child > * { border-bottom: 0; }
    tfoot > tr > * { background: color-mix(in srgb, var(--p-content-hover-background) 45%, var(--p-content-background)); }
    .cell { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.1875rem 0.5rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--hue) 14%, transparent); font-size: 0.875rem; }
    .cell i { color: var(--hue); font-size: 0.8125rem; }
    [data-hue='site'] { --hue: var(--p-primary-color); }
    [data-hue='home'] { --hue: var(--p-teal-500); }
    [data-hue='road'] { --hue: var(--p-orange-500); }
    [data-hue='away'] { --hue: var(--p-slate-400); }
  `],
})
export class PeopleWeek {
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly people = input.required<readonly Person[]>();
  protected readonly now = today();
  /** In the weekend, the week that comes. */
  protected readonly thisWeek = mondayOf(weekday(this.now) > 5 ? addDays(this.now, 3) : this.now);
  protected readonly monday = signal(this.thisWeek);
  protected readonly name = weekdayName;
  protected readonly short = shortDay;
  protected readonly days = computed(() => [0, 1, 2, 3, 4].map((more) => addDays(this.monday(), more)));
  protected readonly title = computed(() => span(this.monday(), addDays(this.monday(), 4)));
  protected readonly rows = computed(() => this.people().map((person) => ({ person, cells: this.days().map((day) => this.cell(person, day)) })));
  protected readonly sums = computed(() => this.office.wheres().map((own) => ({ ...own, many: this.days().map((_, at) => this.rows().filter(({ cells }) => cells[at].where === own.id).length) })));

  protected move(days: number): void {
    this.monday.update((own) => addDays(own, days));
  }
  private cell(person: Person, day: string): { readonly day: string; readonly text: string; readonly icon?: string; readonly hue?: string; readonly where?: string } {
    if (person.started > day || (person.left && person.left < day)) return { day, text: '' };
    const free = this.office.free().get(day);
    if (free) return { day, text: free };
    const place = this.office.where(this.staff.whereOn(person, day));
    if (!place) return { day, text: '–' };
    const leave = this.leaves.away(day).find((own) => own.person === person.id);
    if (leave && !leave.half) {
      const kind = this.leaves.kindFor(leave);
      return { day, text: kind.name, icon: kind.icon, hue: 'away' };
    }
    return { day, text: place.name, icon: place.icon, hue: place.id === 'home' || place.id === 'road' ? place.id : 'site', where: place.id };
  }
}
