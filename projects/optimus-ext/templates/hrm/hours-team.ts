import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Hours } from './hours';
import { LOOK } from './look';
import { SHEET_STATES } from './names';
import { NoButton } from './no-button';
import { Office } from './office';
import { Face, StateTag } from './parts';
import { Staff } from './staff';
import { addDays, byName, hours, signed, today, weekdayName } from './words';

/** A week of everybody you lead, to agree with in one go. What asks for a look stays out of that. */
@Component({
  selector: 'ox-hrm-hours-team',
  imports: [Button, Face, NoButton, StateTag, TableModule],
  template: `
    @if (clear().length > 1) { <p class="line"><span class="grow small muted">{{ clear().length }} weeks are sent and have nothing strange in them.</span><p-button size="small" [outlined]="true" icon="pi pi-check" label="Agree to all of them" (onClick)="hours.decide(sheets(), true)" /></p> }
    <div class="box">
      <p-table dataKey="id" size="small" [value]="$any(rows())" [tableStyle]="{ 'min-width': '58rem' }">
        <ng-template #header><tr><th>Name</th>@for (day of days(); track day.day) { <th class="end">{{ day.word }}</th> }<th class="end">Week</th><th class="end">More or less</th><th>State</th><th><span class="hidden">Decide</span></th></tr></ng-template>
        <ng-template #body let-row>
          <tr>
            <td><button type="button" class="who" (click)="picked.emit(row.id)"><ox-hrm-face size="small" [id]="row.id" />{{ row.name }}</button></td>
            @for (day of row.days; track day.day) { <td class="end number" [class.muted]="!day.worked" [class.warn]="day.warn" [title]="day.warn ?? day.why ?? ''">{{ day.worked ? text(day.worked) : day.off ? 'Away' : '–' }}@if (day.warn) { <i class="pi pi-exclamation-triangle" role="img" [attr.aria-label]="day.warn"></i> }</td> }
            <td class="end number strong">{{ text(row.sum.worked + row.sum.off) }}</td>
            <td class="end number" [class.muted]="!row.sum.over">{{ plus(row.sum.over) }}</td>
            <td><ox-hrm-state [state]="row.state" /></td>
            <td class="end">@if (row.sheet.state === 'sent') { <span class="line acts"><ox-hrm-no [key]="'team-' + row.id" label="Send back" confirm="Send back" question="What has to change?" [about]="'the week of ' + row.name" (refused)="hours.decide([row.sheet], false, $event)" /><p-button size="small" label="Agree" [ariaLabel]="'Agree to the week of ' + row.name" (onClick)="hours.decide([row.sheet], true)" /></span> }</td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .box { overflow: auto; }
    .end { text-align: end; }
    .who { display: inline-flex; align-items: center; gap: 0.625rem; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-weight: 500; white-space: nowrap; cursor: pointer; }
    .who:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
    .warn { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .warn i { margin-inline-start: 0.25rem; font-size: 0.75rem; }
    .acts { justify-content: flex-end; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `],
})
export class HoursTeam {
  protected readonly hours = inject(Hours);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly week = input.required<string>();
  /** The person whose week to open. */
  readonly picked = output<string>();
  protected readonly text = hours;
  protected readonly plus = signed;
  protected readonly days = computed(() => [0, 1, 2, 3, 4].map((at) => addDays(this.week(), at)).map((day) => ({ day, word: weekdayName(day).slice(0, 3) })));
  protected readonly rows = computed(() => [...this.staff.at(this.week() > today() ? today() : addDays(this.week(), 4))].filter(({ id }) => id !== this.office.viewer() && this.staff.may('work', id)).sort(byName).map((person) => {
    const days = this.hours.week(person, this.week());
    const sheet = this.hours.sheet(person.id, this.week());
    return { id: person.id, name: person.name, days: days.slice(0, 5), sum: this.hours.sum(days), sheet, state: SHEET_STATES[sheet.state], strange: days.some(({ warn }) => warn) };
  }));
  /** Sent, without a warning and less than two hours from the contract. */
  protected readonly clear = computed(() => this.rows().filter(({ sheet, strange, sum }) => sheet.state === 'sent' && !strange && Math.abs(sum.over) < 120));
  protected readonly sheets = computed(() => this.clear().map(({ sheet }) => sheet));
}
