import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Hiring } from './hiring';
import { Leaves } from './leaves';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';
import { addDays, byName, firstName, listed, today, weekday } from './words';

/** A talk with a candidate: when, how long, where and with whom. It says who cannot be there. */
@Component({
  selector: 'ox-hrm-meeting-dialog',
  imports: [Button, Dialog, FormsModule, MultiSelect, OxDatetimePicker, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Talk with ' + (candidate()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="!!candidate()" (visibleChange)="hiring.planning.set(null)">
      <form class="form" (ngSubmit)="save()">
        <div class="field wide"><label for="hrm-meet-with">With</label><p-multiselect inputId="hrm-meet-with" name="with" fluid appendTo="body" display="chip" optionLabel="name" optionValue="id" [options]="$any(people())" [ngModel]="own().with" (ngModelChange)="set({ with: $event ?? [] })" /></div>
        <div class="field"><label for="hrm-meet-at">When</label><ox-datetime-picker inputId="hrm-meet-at" name="at" [clearable]="false" [min]="now + 'T00:00'" [ngModel]="own().at" (ngModelChange)="$event && set({ at: $event })" /></div>
        <div class="field"><label for="hrm-meet-long">How long</label><p-select inputId="hrm-meet-long" name="minutes" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="lengths" [ngModel]="own().minutes" (ngModelChange)="set({ minutes: $event })" /></div>
        <div class="field wide"><label for="hrm-meet-where">Where</label><p-select inputId="hrm-meet-where" name="where" fluid appendTo="body" [editable]="true" [options]="places()" [ngModel]="own().where" (ngModelChange)="set({ where: $event ?? '' })" /></div>
        @if (trouble(); as text) { <p class="wide small warn" role="status"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ text }}</p> }
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="hiring.planning.set(null)" /><p-button label="Plan it" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; } .warn { display: flex; align-items: baseline; gap: 0.5rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); } @media (max-width: 40rem) { .form { grid-template-columns: minmax(0, 1fr); } }`],
})
export class MeetingDialog {
  protected readonly hiring = inject(Hiring);
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly now = today();
  protected readonly lengths = [{ id: 30, name: 'Half an hour' }, { id: 45, name: 'Three quarters' }, { id: 60, name: 'An hour' }, { id: 90, name: 'An hour and a half' }, { id: 240, name: 'Half a day' }, { id: 480, name: 'A day along' }];
  protected readonly candidate = computed(() => this.hiring.candidate(this.hiring.planning()));
  protected readonly people = computed(() => [...this.staff.here()].sort(byName));
  protected readonly places = computed(() => ['Video call', ...this.office.sites().map(({ name }) => name)]);
  protected readonly own = linkedSignal(() => {
    const own = this.candidate();
    const along = own?.step === 'trial';
    return { at: `${this.nextDay(own ? this.hiring.job(own.job).lead : null)}T${along ? '08:00' : '10:00'}`, minutes: along ? 480 : 60, with: own ? [this.hiring.job(own.job).lead] : [], where: along ? '' : 'Video call' };
  });
  protected readonly ready = computed(() => !!this.own().with.length && !!this.own().where.trim());
  /** Who is away or does not work then, and whether they are talking with somebody else. */
  protected readonly trouble = computed(() => {
    const { at, minutes, with: ids } = this.own();
    const day = at.slice(0, 10);
    const free = this.office.free().get(day);
    if (free) return `That is ${free}: nobody works.`;
    const away = new Set(this.leaves.away(day).map(({ person }) => person));
    const missing = ids.filter((id) => away.has(id) || !this.staff.person(id).days.includes(weekday(day)));
    const from = Date.parse(at);
    const busy = ids.filter((id) => !missing.includes(id) && this.hiring.meetings().some((own) => own.with.includes(id) && Date.parse(own.at) < from + minutes * 60_000 && Date.parse(own.at) + own.minutes * 60_000 > from));
    const names = (all: readonly string[]): string => listed(all.map((id) => (id === this.office.viewer() ? 'you' : firstName(this.staff.person(id).name))));
    return [missing.length ? `Not at work that day: ${names(missing)}.` : '', busy.length ? `In another talk then: ${names(busy)}.` : ''].filter(Boolean).join(' ');
  });

  /** The next day that somebody works, and has no leave. */
  private nextDay(lead: string | null, day = addDays(today(), 1), left = 60): string {
    const own = this.staff.person(lead);
    const works = !this.office.free().has(day) && (lead ? own.days.includes(weekday(day)) && !this.leaves.away(day).some(({ person }) => person === lead) : weekday(day) < 6);
    return works || !left ? day : this.nextDay(lead, addDays(day, 1), left - 1);
  }
  protected set(patch: Partial<{ at: string; minutes: number; with: string[]; where: string }>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    const own = this.candidate();
    if (!own || !this.ready()) return;
    this.hiring.meet({ candidate: own.id, ...this.own(), where: this.own().where.trim() });
    this.hiring.planning.set(null);
  }
}
