import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Job } from './model';
import { Office } from './office';
import { PersonSelect } from './person-select';
import { Staff } from './staff';

/** A job to find somebody for, and what everybody who talks with them gives a mark for. */
@Component({
  selector: 'ox-hrm-job-dialog',
  imports: [AutoComplete, Button, Dialog, FormsModule, InputNumber, InputText, PersonSelect, Select, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="job()?.id ? 'Change the job' : 'New job'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [focusOnShow]="false" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!job()" (visibleChange)="job.set(null)" (onShow)="first.focus()">
      @let own = draft();
      <form class="form" (ngSubmit)="save()">
        <div class="field wide"><label for="hrm-job-title">Job</label><input #first pInputText id="hrm-job-title" name="title" autocomplete="off" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /></div>
        <div class="field"><label for="hrm-job-team">Team</label><p-select inputId="hrm-job-team" name="team" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(office.teams())" [ngModel]="own.team" (ngModelChange)="set({ team: $event, lead: leadOf($event) })" /></div>
        <div class="field"><label for="hrm-job-lead">Lead</label><ox-hrm-person-select inputId="hrm-job-lead" [person]="own.lead" (personChange)="$event && set({ lead: $event })" /></div>
        <div class="field"><label for="hrm-job-place">Works mostly</label><p-select inputId="hrm-job-place" name="place" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(office.wheres())" [ngModel]="own.place" (ngModelChange)="set({ place: $event })" /></div>
        <div class="field"><label for="hrm-job-hours">Hours a week</label><p-inputnumber inputId="hrm-job-hours" name="hours" fluid [showButtons]="true" [min]="4" [max]="40" [ngModel]="own.hours" (ngModelChange)="set({ hours: $event ?? 40 })" /></div>
        <div class="field wide"><label for="hrm-job-marks">What to give marks for</label><p-autocomplete inputId="hrm-job-marks" name="marks" fluid [multiple]="true" [typeahead]="false" [ngModel]="own.marks" (ngModelChange)="set({ marks: $event ?? [] })" /><p class="small muted">Press Enter after each. The same for every candidate, so you can compare them.</p></div>
        <div class="wide line"><p-toggleswitch inputId="hrm-job-open" name="open" [ngModel]="own.open" (ngModelChange)="set({ open: $event })" /><label for="hrm-job-open">Open for new candidates</label></div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="job.set(null)" /><p-button [label]="job()?.id ? 'Save' : 'Open the job'" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; } @media (max-width: 40rem) { .form { grid-template-columns: minmax(0, 1fr); } }`],
})
export class JobDialog {
  private readonly hiring = inject(Hiring);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  /** The job to change; `{}` is a new one, `null` closes it. */
  readonly job = model<{ readonly id?: string } | null>(null);
  protected readonly draft = linkedSignal<Omit<Job, 'id' | 'made'>>(() => {
    const id = this.job()?.id;
    if (id) return this.hiring.job(id);
    const team = this.office.teams()[0];
    return { title: '', team: team.id, place: this.office.sites()[0].id, hours: 40, lead: this.leadOf(team.id), open: true, marks: ['Knows the craft', 'Works with others'] };
  });
  protected readonly ready = computed(() => !!this.draft().title.trim() && !!this.draft().marks.length);

  /** Whoever leads the most people of a team. */
  protected leadOf(team: string): string {
    return [...this.staff.here()].filter((own) => own.team === team).sort((a, b) => this.staff.under(b.id).length - this.staff.under(a.id).length)[0]?.id ?? this.office.viewer();
  }
  protected set(patch: Partial<Job>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (!this.ready()) return;
    this.hiring.save({ ...this.draft(), title: this.draft().title.trim(), id: this.job()?.id });
    this.job.set(null);
  }
}
