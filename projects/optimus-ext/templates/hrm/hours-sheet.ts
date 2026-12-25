import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Hours } from './hours';
import { LOOK } from './look';
import type { Person, Shift } from './model';
import { SHEET_STATES } from './names';
import { NoButton } from './no-button';
import { Office } from './office';
import { StateTag } from './parts';
import { Staff } from './staff';
import { firstName, hours, shortDay, signed, today, weekdayName } from './words';

/** The week of one person, day by day: from when until when, the break, and what it was for. */
@Component({
  selector: 'ox-hrm-sheet',
  imports: [Button, FormsModule, InputNumber, InputText, NoButton, StateTag],
  template: `
    <header><h3 class="grow">{{ self() ? 'Your week' : 'The week of ' + person().name }}</h3>@if (may() && missing()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-copy" label="Fill in as last week" (onClick)="hours.copy(person(), week())" /> }<ox-hrm-state [state]="states[sheet().state]" /></header>
    @if (sheet().state === 'back' && sheet().why) { <p class="back small"><i class="pi pi-replay" aria-hidden="true"></i>Came back: {{ sheet().why }}</p> }
    <ol>
      @for (day of days(); track day.day) {
        <li [class.now]="day.day === now" [class.free]="!day.due && !day.shifts.length">
          <div class="date"><p class="strong">{{ name(day.day) }}</p><p class="small muted">{{ short(day.day) }}</p></div>
          <div class="shifts">
            @if (day.why) { <p class="small muted off"><i class="pi pi-calendar-minus" aria-hidden="true"></i>{{ day.why }}, {{ text(day.off) }}</p> }
            @for (own of day.shifts; track own.id) {
              @if (may() && own.to) {
                <div class="shift">
                  <input pInputText pSize="small" type="time" step="300" [attr.aria-label]="name(day.day) + ', from'" [ngModel]="own.from" (change)="time(own, 'from', $event)" /><span aria-hidden="true">–</span><input pInputText pSize="small" type="time" step="300" [attr.aria-label]="name(day.day) + ', until'" [ngModel]="own.to" (change)="time(own, 'to', $event)" />
                  <p-inputnumber size="small" inputStyleClass="rest" suffix=" min break" [min]="0" [max]="240" [step]="15" [ariaLabel]="name(day.day) + ', break in minutes'" [ngModel]="own.rest" (ngModelChange)="hours.change(own.id, { rest: $event ?? 0 })" />
                  <input pInputText pSize="small" class="note" [attr.aria-label]="name(day.day) + ', what for'" placeholder="What for" [ngModel]="own.note" (change)="hours.change(own.id, { note: $any($event.target).value })" />
                  <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.from + ' to ' + own.to" title="Delete" (onClick)="hours.remove(own.id)" />
                </div>
              } @else { <p class="number read">{{ own.from }} – {{ own.to ?? 'now' }}@if (own.rest) { <span class="small muted">{{ own.rest }} min break</span> }@if (own.note) { <span class="small muted">{{ own.note }}</span> }</p> }
            }
            @if (day.warn) { <p class="small warn"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ day.warn }}</p> }
            @if (may() && day.day <= now) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="day.shifts.length ? 'More on this day' : 'Fill in'" [ariaLabel]="(day.shifts.length ? 'More on ' : 'Fill in ') + name(day.day)" (onClick)="hours.add(person().id, day.day)" /> }
          </div>
          <p class="sum number"><span class="strong">{{ day.worked ? text(day.worked) : '–' }}</span>@if (day.due) { <span class="small muted">of {{ text(day.due) }}</span> }</p>
        </li>
      }
    </ol>
    <footer>
      <dl class="line wrap"><div><dt>Worked</dt><dd class="number">{{ text(sum().worked) }}</dd></div>@if (sum().off) { <div><dt>Free or away</dt><dd class="number">{{ text(sum().off) }}</dd></div> }<div><dt>In the contract</dt><dd class="number">{{ text(sum().due) }}</dd></div><div><dt>Saved up before</dt><dd class="number">{{ plus(balance()) }}</dd></div></dl>
      <span class="grow"></span>
      @if (decides()) { <ox-hrm-no [key]="'sheet-' + person().id" label="Send back" confirm="Send back" question="What has to change?" [about]="'the week of ' + person().name" (refused)="hours.decide([sheet()], false, $event)" /><p-button size="small" label="Agree" (onClick)="hours.decide([sheet()], true)" /> }
      @else if (may() && self()) { <p-button size="small" icon="pi pi-send" [label]="'Send to ' + lead()" [disabled]="wrong() || !sum().worked" [title]="wrong() ? 'Look at the days with a warning first' : ''" (onClick)="hours.send(person().id, week())" /> }
    </footer>
  `,
  styles: [LOOK, `
    :host { display: block; background: var(--p-content-background); }
    .back { display: flex; align-items: center; gap: 0.5rem; padding: 0.625rem 1rem; background: color-mix(in srgb, var(--p-orange-500) 12%, transparent); }
    li { display: grid; grid-template-columns: 6rem minmax(0, 1fr) 4rem; align-items: start; gap: 0.5rem 1rem; padding: 0.625rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .now { background: color-mix(in srgb, var(--p-primary-color) 5%, transparent); }
    .free { background: color-mix(in srgb, var(--p-content-hover-background) 60%, transparent); }
    .date { display: grid; padding-top: 0.125rem; }
    .shifts { display: grid; justify-items: start; gap: 0.375rem; }
    .shift { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; width: 100%; }
    .shift input[type='time'] { width: 6rem; }
    .shift input::-webkit-calendar-picker-indicator { display: none; }
    .shift ::ng-deep .rest { width: 7.5rem; }
    .note { flex: 1 1 6rem; min-width: 6rem; }
    .read { display: flex; flex-wrap: wrap; gap: 0 0.75rem; padding-block: 0.25rem; }
    .off, .warn { display: flex; align-items: center; gap: 0.5rem; padding-block: 0.25rem; }
    .warn { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .sum { display: grid; justify-items: end; padding-top: 0.25rem; }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; padding: 0.875rem 1rem; }
    dl.line { gap: 0.5rem 1.75rem; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { font-weight: 600; }
    @container (max-width: 44rem) { li { grid-template-columns: minmax(0, 1fr) auto; } .shifts { grid-row: 2; grid-column: 1 / -1; } }
  `],
  host: { class: 'box' },
})
export class HoursSheet {
  protected readonly hours = inject(Hours);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  /** The Monday. */
  readonly week = input.required<string>();
  protected readonly states = SHEET_STATES;
  protected readonly now = today();
  protected readonly name = weekdayName;
  protected readonly short = shortDay;
  protected readonly text = hours;
  protected readonly plus = signed;
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly sheet = computed(() => this.hours.sheet(this.person().id, this.week()));
  protected readonly days = computed(() => this.hours.week(this.person(), this.week()));
  protected readonly sum = computed(() => this.hours.sum(this.days()));
  protected readonly balance = computed(() => this.hours.balance(this.person()));
  protected readonly may = computed(() => this.hours.mayEdit(this.person().id, this.week()));
  protected readonly decides = computed(() => !this.self() && this.sheet().state === 'sent' && this.staff.may('work', this.person().id));
  protected readonly missing = computed(() => this.days().some(({ day, due, off, shifts }) => day <= this.now && due && !off && !shifts.length));
  protected readonly wrong = computed(() => this.days().some(({ warn }) => warn));
  protected readonly lead = computed(() => firstName(this.staff.person(this.person().lead).name));

  protected time(own: Shift, side: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.hours.change(own.id, { [side]: value });
  }
}
