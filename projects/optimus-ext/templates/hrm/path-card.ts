import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Card } from './card';
import { CITIES } from './data';
import { LOOK } from './look';
import type { Former, Person } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { isoDay, monthName, stay, toDate, today } from './words';

interface Draft {
  readonly id: string | null;
  readonly company: string;
  readonly role: string;
  readonly city: string;
  readonly from: Date | null;
  readonly to: Date | null;
  readonly text: string;
}
const EMPTY: Draft = { id: null, company: '', role: '', city: '', from: null, to: null, text: '' };

/** The way somebody came here: this job, the ones before it, and school. They keep it up to date themselves. */
@Component({
  selector: 'ox-hrm-path',
  imports: [Button, Card, DatePicker, Dialog, FormsModule, InputText, Select, Textarea],
  template: `
    @let own = person();
    <ox-hrm-card title="Work until now">
      @if (may()) { <p-button acts size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a job" (onClick)="edit()" /> }
      <ol>
        <li class="now"><p class="strong">{{ own.role }}</p><p class="small muted">Zonnekade, {{ month(own.started) }} – {{ own.left && own.left < now ? month(own.left) : 'now' }}, {{ length(own.started, own.left && own.left < now ? own.left : now) }}</p></li>
        @for (job of before(); track job.id) {
          <li>
            <div class="line"><p class="strong grow">{{ job.role }}</p>@if (may()) { <span class="acts"><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + job.role + ' at ' + job.company" title="Change" (onClick)="edit(job)" /></span> }</div>
            <p class="small muted">{{ job.company }}, {{ job.city }}, {{ month(job.from) }} – {{ month(job.to) }}, {{ length(job.from + '-01', job.to + '-01') }}</p>
            @if (job.text) { <p class="small text">{{ job.text }}</p> }
          </li>
        }
      </ol>
      @if (own.schools.length) {
        <h4 class="small muted">School</h4>
        <ul>@for (school of schools(); track school.name + school.what) { <li class="line"><i class="pi pi-graduation-cap" aria-hidden="true"></i><span class="grow"><span class="strong">{{ school.what }}</span><span class="small muted block">{{ school.name }}</span></span><span class="small muted number">{{ school.year }}</span></li> }</ul>
      }
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" [header]="draft().id ? 'Change this job' : 'A job before this one'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [(visible)]="open">
      @let job = draft();
      <form id="hrm-job-before" class="fields" (ngSubmit)="save()">
        <div class="field"><label for="hrm-before-role">Job</label><input pInputText id="hrm-before-role" name="role" autocomplete="off" [ngModel]="job.role" (ngModelChange)="set({ role: $event })" /></div>
        <div class="field"><label for="hrm-before-company">Company</label><input pInputText id="hrm-before-company" name="company" autocomplete="off" [ngModel]="job.company" (ngModelChange)="set({ company: $event })" /></div>
        <div class="field wide"><label for="hrm-before-city">Town</label><p-select inputId="hrm-before-city" name="city" fluid appendTo="body" filterBy="name" optionLabel="name" optionValue="name" [filter]="true" [options]="cities()" [ngModel]="job.city" (ngModelChange)="set({ city: $event })" /></div>
        <div class="field"><label for="hrm-before-from">From</label><p-datepicker inputId="hrm-before-from" name="from" fluid appendTo="body" view="month" dateFormat="M yy" [maxDate]="job.to" [ngModel]="job.from" (ngModelChange)="set({ from: $event })" /></div>
        <div class="field"><label for="hrm-before-to">Until</label><p-datepicker inputId="hrm-before-to" name="to" fluid appendTo="body" view="month" dateFormat="M yy" [minDate]="job.from" [maxDate]="begun()" [ngModel]="job.to" (ngModelChange)="set({ to: $event })" /></div>
        <div class="field wide"><label for="hrm-before-text">What they did there</label><textarea pTextarea id="hrm-before-text" name="text" rows="3" [ngModel]="job.text" (ngModelChange)="set({ text: $event })"></textarea></div>
      </form>
      <ng-template #footer>@if (draft().id) { <p-button severity="secondary" [text]="true" label="Delete" (onClick)="remove()" /><span class="grow"></span> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button type="submit" label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ol > li { position: relative; padding: 0 0 1.125rem 1.5rem; }
    ol > li:last-child { padding-bottom: 0; }
    ol > li::before { position: absolute; top: 0.375rem; left: 0; box-sizing: border-box; width: 0.75rem; height: 0.75rem; border: 2px solid var(--p-content-border-color); border-radius: 50%; background: var(--p-content-background); content: ''; }
    ol > li:not(:last-child)::after { position: absolute; top: 1.375rem; bottom: -0.125rem; left: calc(0.375rem - 1px); border-inline-start: 2px solid var(--p-content-border-color); content: ''; }
    .now::before { border-color: var(--p-primary-color) !important; background: var(--p-primary-color) !important; }
    .line { min-height: 1.5rem; }
    .acts { height: 1.5rem; display: flex; align-items: center; }
    .text { margin-top: 0.25rem; }
    h4 { margin: 1.125rem 0 0.625rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); font-weight: 400; }
    ul { display: grid; gap: 0.625rem; }
    ul i { width: 1.25rem; color: var(--p-text-muted-color); }
    .block { display: block; }
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .wide { grid-column: 1 / -1; }
    @media (max-width: 40rem) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class PathCard {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly month = monthName;
  protected readonly length = stay;
  protected readonly may = computed(() => this.person().id === this.office.viewer() || this.office.access() === 'hr');
  protected readonly begun = computed(() => toDate(this.person().started));
  protected readonly before = computed(() => [...this.person().before].sort((a, b) => b.to.localeCompare(a.to)));
  protected readonly schools = computed(() => [...this.person().schools].sort((a, b) => b.year - a.year));
  protected readonly open = signal(false);
  protected readonly draft = signal<Draft>(EMPTY);
  /** The towns, and the one that is there already when it is not one of them. */
  protected readonly cities = computed(() => [...CITIES, ...this.person().before.filter(({ city }) => !CITIES.some(({ name }) => name === city)).map(({ city, spot }) => ({ name: city, spot }))].filter((own, at, all) => all.findIndex(({ name }) => name === own.name) === at).sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly ready = computed(() => {
    const { company, role, city, from, to } = this.draft();
    return !!(company.trim() && role.trim() && city && from && to && from <= to);
  });

  protected edit(job?: Former): void {
    this.draft.set(job ? { ...job, from: toDate(`${job.from}-01`), to: toDate(`${job.to}-01`) } : EMPTY);
    this.open.set(true);
  }
  protected set(patch: Partial<Draft>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (!this.ready()) return;
    const { id: own, before } = this.person();
    const { id, company, role, city, from, to, text } = this.draft();
    const job: Former = { id: id ?? `own-${Date.now()}`, company: company.trim(), role: role.trim(), city, spot: this.cities().find(({ name }) => name === city)!.spot, from: isoDay(from!).slice(0, 7), to: isoDay(to!).slice(0, 7), text: text.trim() };
    this.open.set(false);
    this.staff.own(own, { before: [...before.filter((other) => other.id !== id), job] }, id ? 'The job is changed' : `${job.role} at ${job.company} added`);
  }
  protected remove(): void {
    const { id, before } = this.person();
    this.open.set(false);
    this.staff.own(id, { before: before.filter((own) => own.id !== this.draft().id) }, 'The job is gone');
  }
}
