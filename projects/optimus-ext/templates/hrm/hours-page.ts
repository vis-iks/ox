import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ClockCard } from './clock-card';
import { HoursSheet } from './hours-sheet';
import { HoursTeam } from './hours-team';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';
import { addDays, mondayOf, span, today } from './words';

/** What everybody worked, a week at a time. */
@Component({
  selector: 'ox-hrm-hours',
  imports: [Button, ClockCard, FormsModule, HoursSheet, HoursTeam, SelectButton],
  template: `
    <div class="line wrap">
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="A week back" title="A week back" (onClick)="step(-7)" />
      <h2 class="sub week" aria-live="polite">{{ name() }}</h2>
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="A week on" title="A week on" [disabled]="week() === current" (onClick)="step(7)" />
      @if (week() !== current) { <p-button size="small" severity="secondary" [outlined]="true" label="This week" (onClick)="week.set(current)" /> }
      <span class="grow"></span>
      @if (office.access() !== 'member') { <p-selectbutton size="small" ariaLabel="Whose hours" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(views)" [ngModel]="person() === office.viewer() ? 'own' : 'team'" (ngModelChange)="person.set($event === 'own' ? office.viewer() : null)" /> }
    </div>
    @if (person(); as id) {
      @if (id !== office.viewer()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Everybody" (onClick)="person.set(null)" /> }
      <div class="both" [class.one]="id !== office.viewer()"><ox-hrm-sheet [person]="staff.person(id)" [week]="week()" />@if (id === office.viewer()) { <ox-hrm-clock class="box" /> }</div>
    } @else { <ox-hrm-hours-team [week]="week()" (picked)="person.set($event)" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: stretch; gap: 1rem; }
    :host > p-button { justify-self: start; }
    .week { min-width: 9.5rem; text-align: center; }
    .both { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; align-items: start; gap: 1.25rem; }
    .one { grid-template-columns: minmax(0, 60rem); }
    @container (max-width: 60rem) { .both { grid-template-columns: minmax(0, 1fr); } ox-hrm-clock { order: -1; } }
  `],
})
export class HoursPage {
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  protected readonly current = mondayOf(today());
  protected readonly week = signal(this.current);
  protected readonly views = [{ id: 'own', name: 'Your week' }, { id: 'team', name: 'Everybody' }];
  /** Whose week is open; `null` is everybody. */
  protected readonly person = linkedSignal<string | null>(() => this.office.viewer());
  protected readonly name = computed(() => span(this.week(), addDays(this.week(), 6)));

  protected step(days: number): void {
    this.week.update((week) => addDays(week, days));
  }
}
