import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { UIChart } from '@openng/optimus-ui/chart';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';
import { download, toCsv } from './csv';
import { EndingCard } from './ending-card';
import { Hiring } from './hiring';
import { Hours } from './hours';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Person } from './model';
import { VEHICLES } from './names';
import { Office } from './office';
import { Faces } from './parts';
import { fullJobs, lastDay, lastMonths, missing, perMonth, sickShare, spread, turnover } from './reports';
import { Staff } from './staff';
import { addDays, ageOn, count, daysBetween, hours, money, monthName, people, signed, sum, today } from './words';

/** Greys that can be read in light and in dark: a canvas does not follow the theme by itself. */
const [TEXT, GRID] = ['#8492a6', 'rgba(132, 146, 166, 0.25)'];
const axis = { ticks: { color: TEXT, maxRotation: 0 }, border: { display: false } };
const base = { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false } } };
const scales = { x: { ...axis, offset: true, grid: { display: false } }, y: { ...axis, beginAtZero: true, ticks: { ...axis.ticks, precision: 0 }, grid: { color: GRID } } };
const WHOLE = 'all';
const YEAR = 365.25;

/** The company in numbers: who comes and goes, who is ill, what it costs, and what is missing. */
@Component({
  selector: 'ox-hrm-reports',
  imports: [Button, EndingCard, Faces, FormsModule, OxKpi, ProgressBar, Select, UIChart],
  template: `
    <div class="line wrap">
      <p-select size="small" ariaLabel="Which team" optionLabel="name" optionValue="id" [options]="$any(teams())" [ngModel]="team()" (ngModelChange)="team.set($event)" />
      <span class="grow"></span>
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-download" label="For a spreadsheet" (onClick)="save()" />
    </div>
    <div class="numbers">
      <ox-kpi label="People" [value]="'' + here().length" [delta]="grown()" [noPrevious]="!grown()" comparison="in a year" />
      <ox-kpi label="Sick in the last three months" [value]="sick() + '%'" [delta]="sicker()" [noPrevious]="!sicker()" comparison="against the three before" />
      <ox-kpi label="Left in the last year" [value]="gone() + '%'" [note]="left().length ? names(left()) : 'Nobody left'" />
      <ox-kpi label="Pay a month" [value]="euros(pay())" [note]="words(jobs(), 'full job')" />
    </div>
    <div class="two">
      <section class="box" aria-label="People per month"><header><div><h2 class="sub">People</h2><p class="muted small">At the end of each month.</p></div></header><p-chart type="bar" height="14rem" [data]="$any(crowd())" [options]="crowdOptions" ariaLabel="People at the end of each month" /></section>
      <section class="box" aria-label="Sick per month"><header><div><h2 class="sub">Sick</h2><p class="muted small">Of all days that people should have worked.</p></div></header><p-chart type="line" height="14rem" [data]="$any(illness())" [options]="sickOptions" ariaLabel="Part of the working days that people were ill, per month" /></section>
    </div>
    <section class="box scroll" aria-label="Per team">
      <header><h2 class="sub">Per team</h2></header>
      <table>
        <thead><tr><th scope="col">Team</th><th scope="col" class="end">People</th><th scope="col" class="end">Full jobs</th><th scope="col" class="end">Sick this year</th><th scope="col" class="end">Holiday left, each</th><th scope="col" class="end">Hours saved up, each</th><th scope="col" class="end">Jobs open</th><th scope="col" class="end">Pay a month</th></tr></thead>
        <tbody>@for (own of perTeam(); track own.id) { <tr [class.here]="own.id === team()"><th scope="row"><button type="button" class="link" [attr.aria-pressed]="own.id === team()" (click)="team.set(own.id === team() ? 'all' : own.id)">{{ own.name }}</button></th><td class="end number">{{ own.people }}</td><td class="end number">{{ own.jobs }}</td><td class="end number">{{ own.sick }}%</td><td class="end number">{{ own.days }}</td><td class="end number">{{ own.over }}</td><td class="end number">{{ own.open || '–' }}</td><td class="end number">{{ euros(own.pay) }}</td></tr> }</tbody>
      </table>
    </section>
    <div class="two">
      <ox-hrm-ending [people]="here()" />
      <section class="box" aria-label="Skills that are missing">
        <header><div><h2 class="sub">Skills that are missing</h2><p class="muted small">Asked for by the job, and not there yet.</p></div></header>
        <ul>@for (own of gaps(); track own.name) { <li><span class="grow cut">{{ own.name }}</span><ox-hrm-faces [ids]="own.people" /><span class="muted small number many">{{ who(own.people.length) }}</span></li> } @empty { <li class="muted">Everybody can do what their job asks.</li> }</ul>
      </section>
    </div>
    <div class="three">
      @for (part of parts(); track part.title) {
        <section class="box" [attr.aria-label]="part.title"><header><h2 class="sub">{{ part.title }}</h2></header><ul>@for (own of part.rows; track own.name) { <li><span class="grow cut">{{ own.name }}</span><p-progressbar [attr.aria-label]="own.name" [value]="(own.count / here().length) * 100" [showValue]="false" /><span class="number end few">{{ own.count }}</span></li> }</ul>@if (part.note) { <p class="note muted small">{{ part.note }}</p> }</section>
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 1.5rem; }
    .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr)); gap: 1rem; }
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1.25rem; }
    .three { display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); align-items: start; gap: 1.25rem; }
    .box > header { padding-block: 0.75rem; }
    p-chart { display: block; padding: 1rem; }
    li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; box-sizing: border-box; padding: 0.375rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    p-progressbar { width: 7rem; --p-progressbar-height: 0.5rem; }
    .many { width: 4.5rem; text-align: end; }
    .few { width: 1.5rem; }
    .note { padding: 0.625rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .scroll { overflow-x: auto; }
    table { width: 100%; min-width: 46rem; border-collapse: collapse; }
    thead th { color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    th, td { padding: 0.625rem 0.5rem; text-align: start; }
    tbody th { font-weight: 500; }
    :is(th, td):first-child { padding-inline-start: 1rem; }
    :is(th, td):last-child { padding-inline-end: 1rem; }
    .end { text-align: end; }
    tbody :is(th, td) { border-top: 1px solid var(--p-content-border-color); }
    .here { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    th button { padding: 0; border: 0; background: none; font: inherit; text-align: start; cursor: pointer; }
    @container (max-width: 60rem) { .two { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class ReportsPage {
  private readonly hiring = inject(Hiring);
  private readonly clock = inject(Hours);
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly euros = money;
  protected readonly words = count;
  protected readonly who = people;
  protected readonly team = signal(WHOLE);
  protected readonly teams = computed(() => [{ id: WHOLE, name: 'The whole company' }, ...this.office.teams()]);
  private readonly now = today();
  private readonly months = lastMonths(12);

  private readonly all = computed(() => this.staff.all().filter((own) => this.team() === WHOLE || own.team === this.team()));
  protected readonly here = computed(() => this.staff.working().filter((own) => this.team() === WHOLE || own.team === this.team()));
  protected readonly left = computed(() => this.all().filter(({ left }) => left && left <= this.now && left > addDays(this.now, -365)));
  protected readonly gone = computed(() => turnover(this.all()));
  protected readonly pay = computed(() => this.paid(this.here()));
  protected readonly jobs = computed(() => fullJobs(this.here()));
  protected readonly grown = computed<OxKpiDelta | null>(() => {
    const before = this.all().filter(({ started, left }) => started <= addDays(this.now, -365) && (!left || left > addDays(this.now, -365))).length;
    const by = this.here().length - before;
    return before ? { text: `${by > 0 ? '+' : ''}${by}`, direction: by > 0 ? 'up' : by < 0 ? 'down' : 'flat', tone: 'neutral' } : null;
  });
  protected readonly sick = computed(() => this.illBetween(this.all(), -91, 0));
  protected readonly sicker = computed<OxKpiDelta | null>(() => {
    const by = Math.round((this.sick() - this.illBetween(this.all(), -182, -92)) * 10) / 10;
    return { text: `${by > 0 ? '+' : ''}${by}%`, direction: by > 0 ? 'up' : by < 0 ? 'down' : 'flat', tone: by > 0 ? 'bad' : by < 0 ? 'good' : 'neutral' };
  });

  private readonly labels = this.months.map((month) => monthName(month).slice(0, 3));
  private readonly flow = computed(() => perMonth(this.all(), this.months));
  protected readonly crowd = computed(() => ({ labels: this.labels, datasets: [{ label: 'People', data: this.flow().map(({ there }) => there), backgroundColor: '#10b981', borderRadius: 3, maxBarThickness: 32 }] }));
  protected readonly crowdOptions = { ...base, scales, plugins: { ...base.plugins, tooltip: { callbacks: { label: ({ parsed }: { parsed: { y: number } }) => ` ${people(parsed.y)}`, afterBody: (items: readonly { readonly dataIndex: number }[]) => this.moves(items[0].dataIndex) } } } };
  protected readonly illness = computed(() => ({ labels: this.labels, datasets: [{ label: 'Sick', data: this.months.map((month) => sickShare(this.all(), this.leaves.all(), this.office.free(), `${month.slice(0, 7)}-01`, lastDay(month))), borderColor: '#f97316', backgroundColor: 'rgba(249, 115, 22, 0.15)', fill: true, borderWidth: 2, pointRadius: 2, tension: 0.3 }] }));
  protected readonly sickOptions = { ...base, scales: { ...scales, y: { ...scales.y, ticks: { ...scales.y.ticks, callback: (value: number) => `${value}%` } } }, plugins: { ...base.plugins, tooltip: { callbacks: { label: ({ parsed }: { parsed: { y: number } }) => ` ${parsed.y}%` } } } };

  protected readonly perTeam = computed(() => this.office.teams().map(({ id, name }) => {
    const own = this.staff.working().filter(({ team }) => team === id);
    const each = (total: number): number => (own.length ? total / own.length : 0);
    return {
      id, name, people: own.length, jobs: fullJobs(own), pay: this.paid(own),
      sick: sickShare(this.staff.all().filter(({ team }) => team === id), this.leaves.all(), this.office.free(), `${this.now.slice(0, 4)}-01-01`, this.now),
      days: Math.round(each(sum(own.map((person) => this.leaves.balance(person, 'holiday').left))) * 10) / 10,
      over: signed(each(sum(own.map((person) => this.clock.balance(person))))),
      open: this.hiring.jobs().filter(({ team, open }) => team === id && open).length,
    };
  }));
  protected readonly gaps = computed(() => missing(this.here()).slice(0, 7));
  protected readonly parts = computed(() => {
    const rides = Object.entries(VEHICLES).map(([id, { name }]) => ({ name, count: this.here().filter(({ vehicle }) => vehicle?.kind === id).length }));
    const cars = this.here().flatMap(({ vehicle }) => (vehicle?.kind === 'lease' ? [vehicle] : []));
    const over = cars.filter(({ km, most }) => km > most).length;
    return [
      { title: 'How old', rows: spread(this.here().filter(({ born }) => born).map(({ born }) => ageOn(born, this.now)), [{ name: 'Under 25', until: 25 }, { name: '25 to 34', until: 35 }, { name: '35 to 44', until: 45 }, { name: '45 to 54', until: 55 }, { name: '55 and older', until: 200 }]), note: '' },
      { title: 'How long here', rows: spread(this.here().map(({ started }) => daysBetween(started, this.now) / YEAR), [{ name: 'Under a year', until: 1 }, { name: '1 to 2 years', until: 3 }, { name: '3 to 4 years', until: 5 }, { name: '5 to 9 years', until: 10 }, { name: '10 years or more', until: 200 }]), note: '' },
      { title: 'How they travel', rows: rides, note: cars.length ? `${count(cars.length, 'lease car')} from ${count(new Set(cars.map(({ company }) => company)).size, 'company', 'companies')}, ${cars.filter(({ power }) => power === 'Electric').length} electric.${over ? ` ${over} drive more than the contract allows.` : ''}` : '' },
    ];
  });

  private paid(all: readonly Person[]): number {
    return sum(all.map(({ pay }) => pay));
  }
  private illBetween(all: readonly Person[], from: number, to: number): number {
    return sickShare(all, this.leaves.all(), this.office.free(), addDays(this.now, from), addDays(this.now, to));
  }
  private moves(at: number): string[] {
    const { came, went } = this.flow()[at];
    return [came ? `${came} came` : '', went ? `${went} left` : ''].filter(Boolean);
  }
  protected names(all: readonly Person[]): string {
    return all.map(({ name }) => name).join(', ');
  }
  protected save(): void {
    download(`people-${this.now}.csv`, toCsv([
      ['Name', 'Job', 'Team', 'Lead', 'Contract', 'Hours', 'Began', 'Pay', 'Holiday left', 'Hours saved up'],
      ...this.here().map((own) => [own.name, own.role, this.office.team(own.team).name, own.lead ? this.staff.person(own.lead).name : '', own.contract, own.hours, own.started, own.pay, this.leaves.balance(own, 'holiday').left, hours(this.clock.balance(own))]),
    ]));
  }
}
