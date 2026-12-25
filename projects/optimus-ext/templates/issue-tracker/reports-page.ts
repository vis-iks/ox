import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UIChart } from '@openng/optimus-ui/chart';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import { pointsOf } from './names';
import { Face, IssueLinkTo, KindIcon } from './parts';
import { Project } from './project';
import { Sprints, burndown } from './sprints';
import { DAY, addDays, count, daysBetween, isoDay, shortDay, today } from './words';

/** Greys that can be read in light and in dark: a canvas does not follow the theme by itself. */
const [TEXT, GRID] = ['#8492a6', 'rgba(132, 146, 166, 0.25)'];
const axis = { ticks: { color: TEXT, precision: 0, maxRotation: 0, autoSkipPadding: 12 }, border: { display: false } };
const options = { maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { color: TEXT, usePointStyle: true, boxHeight: 7 } } }, scales: { x: { ...axis, grid: { display: false } }, y: { ...axis, beginAtZero: true, grid: { color: GRID } } } };
const bars = { ...options, scales: { x: { ...options.scales.x, offset: true }, y: options.scales.y } };
const stacked = { ...options, scales: { x: options.scales.x, y: { ...options.scales.y, stacked: true } } };
const WEEKS = 10;

/** How it goes: does the sprint end in time, how much fits in one, and does the pile get smaller. */
@Component({
  selector: 'ox-tracker-reports',
  imports: [Face, FormsModule, IssueLinkTo, KindIcon, ProgressBar, Select, UIChart],
  template: `
    <dl class="numbers">@for (number of numbers(); track number.name) { <div><dt class="muted small">{{ number.name }}</dt><dd>{{ number.value }}</dd></div> }</dl>
    <section class="box">
      <header><div class="grow"><h2 class="sub">What is left in the sprint</h2><p class="muted small">{{ verdict() }}</p></div><p-select size="small" appendTo="body" ariaLabel="Sprint" optionLabel="name" optionValue="id" [options]="$any(begun())" [ngModel]="picked()" (ngModelChange)="picked.set($event)" /></header>
      <p-chart type="line" height="17rem" [data]="left()" [options]="options" ariaLabel="Points left per day" />
    </section>
    <div class="two">
      <section class="box"><header><div><h2 class="sub">Points per sprint</h2><p class="muted small">About {{ speed() }} points fit in a sprint.</p></div></header><p-chart type="bar" height="15rem" [data]="velocity()" [options]="bars" ariaLabel="Points planned and finished per sprint" /></section>
      <section class="box"><header><div><h2 class="sub">Finished and waiting</h2><p class="muted small">All issues, at the end of each week.</p></div></header><p-chart type="line" height="15rem" [data]="flow()" [options]="stacked" ariaLabel="Issues finished and waiting per week" /></section>
    </div>
    <div class="two">
      <section class="box" aria-label="Who has what">
        <header><h2 class="sub">Who has what in this sprint</h2></header>
        <ul>@for (own of people(); track own.id) { <li><ox-tracker-face size="small" [id]="own.id" /><button type="button" class="link grow cut" (click)="see(own.id)">{{ own.name }}</button><p-progressbar [attr.aria-label]="own.name" [value]="own.share" [showValue]="false" /><span class="muted small number many">{{ own.done }} of {{ own.all }}</span></li> } @empty { <li class="muted">No sprint runs now.</li> }</ul>
      </section>
      <section class="box" aria-label="Waiting the longest">
        <header><h2 class="sub">Open the longest</h2></header>
        <ul>@for (own of oldest(); track own.key) { <li><ox-tracker-kind [kind]="own.kind" /><a class="link grow cut" [oxIssue]="own.key">{{ own.title }}</a><span class="muted small number">{{ own.days }}</span></li> }</ul>
      </section>
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 1.5rem; }
      .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; }
      .numbers dd { font-size: 1.5rem; font-weight: 600; font-variant-numeric: tabular-nums; }
      .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
      .box > header { padding-block: 0.75rem; }
      p-chart { display: block; padding: 1rem; }
      li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; box-sizing: border-box; padding: 0.375rem 1rem; }
      li + li { border-top: 1px solid var(--p-content-border-color); }
      li button { padding: 0; border: 0; background: none; font: inherit; text-align: start; cursor: pointer; }
      p-progressbar { width: 8rem; --p-progressbar-height: 0.375rem; }
      .many { width: 4rem; text-align: end; }
      @container (max-width: 56rem) { .two { grid-template-columns: minmax(0, 1fr); } }
      @media (max-width: 40rem) { p-progressbar { width: 5rem; } }
    `,
  ],
})
export class ReportsPage {
  private readonly issues = inject(Issues);
  private readonly sprints = inject(Sprints);
  private readonly project = inject(Project);
  private readonly filters = inject(Filters);
  protected readonly options = options;
  protected readonly bars = bars;
  protected readonly stacked = stacked;
  /** What began at some time, the newest first. */
  protected readonly begun = computed(() => this.sprints.all().filter(({ state }) => state !== 'planned').reverse());
  protected readonly picked = linkedSignal(() => this.begun()[0]?.id);
  private readonly sprint = computed(() => this.sprints.get(this.picked()));
  private readonly inSprint = computed(() => this.issues.work().filter(({ sprint }) => sprint === this.sprint()?.id));
  private readonly burn = computed(() => (this.sprint() ? burndown(this.sprint()!, this.inSprint()) : { days: [], left: [], even: [] }));
  protected readonly left = computed(() => ({
    labels: this.burn().days.map(shortDay),
    datasets: [
      { label: 'Points left', data: this.burn().left, borderColor: '#0ea5e9', backgroundColor: '#0ea5e9', stepped: true, pointRadius: 0, borderWidth: 2 },
      { label: 'An even pace', data: this.burn().even, borderColor: TEXT, backgroundColor: TEXT, borderDash: [5, 5], pointRadius: 0, borderWidth: 1.5 },
    ],
  }));
  protected readonly verdict = computed(() => {
    const sprint = this.sprint();
    if (!sprint) return 'No sprint has begun yet.';
    if (sprint.state === 'closed') return `${sprint.finished} of ${sprint.planned} points were finished.`;
    const { left, even } = this.burn();
    const at = left.filter((own) => own !== null).length - 1;
    const behind = Math.round((left[at] ?? 0) - (even[at] ?? 0));
    const days = Math.max(0, daysBetween(today(), sprint.to!));
    return `${left[at] ?? 0} points left with ${count(days, 'day')} to go, ${behind > 0 ? `${count(behind, 'point')} behind an even pace` : behind < 0 ? `${count(-behind, 'point')} ahead of an even pace` : 'right on an even pace'}.`;
  });

  private readonly closed = computed(() => this.sprints.closed().slice(-6));
  protected readonly speed = computed(() => { const last = this.closed().slice(-3); return last.length ? Math.round(last.reduce((sum, { finished }) => sum + (finished ?? 0), 0) / last.length) : 0; });
  protected readonly velocity = computed(() => ({
    labels: this.closed().map(({ name }) => name),
    datasets: [{ label: 'Planned', data: this.closed().map(({ planned }) => planned), backgroundColor: '#cbd5e1', borderRadius: 3, maxBarThickness: 28 }, { label: 'Finished', data: this.closed().map(({ finished }) => finished), backgroundColor: '#10b981', borderRadius: 3, maxBarThickness: 28 }],
  }));
  protected readonly flow = computed(() => {
    const ends = Array.from({ length: WEEKS }, (_, index) => addDays(today(), -7 * (WEEKS - 1 - index)));
    const work = this.issues.work();
    const by = (day: string, at: string | null) => !!at && isoDay(new Date(at)) <= day;
    const area = (label: string, color: string, data: readonly number[]) => ({ label, data, borderColor: color, backgroundColor: `${color}55`, fill: true, pointRadius: 0, borderWidth: 2, tension: 0.2 });
    return { labels: ends.map(shortDay), datasets: [area('Finished', '#10b981', ends.map((day) => work.filter(({ done }) => by(day, done)).length)), area('Waiting', '#f59e0b', ends.map((day) => work.filter(({ made, done }) => by(day, made) && !by(day, done)).length))] };
  });
  protected readonly numbers = computed(() => {
    const work = this.issues.work();
    const since = Date.now() - 14 * DAY;
    const done = work.filter((issue) => issue.done);
    const days = done.map((issue) => (Date.parse(issue.done!) - Date.parse(issue.made)) / DAY).sort((a, b) => a - b);
    return [
      { name: 'Open issues', value: work.length - done.length },
      { name: 'New in two weeks', value: work.filter(({ made }) => Date.parse(made) > since).length },
      { name: 'Finished in two weeks', value: done.filter((issue) => Date.parse(issue.done!) > since).length },
      { name: 'Usual time to finish', value: days.length ? count(Math.round(days[Math.floor(days.length / 2)]), 'day') : 'None yet' },
    ];
  });
  protected readonly people = computed(() => {
    const own = this.issues.work().filter(({ sprint }) => sprint && sprint === this.sprints.running()?.id);
    return this.project.people.map(({ id, name }) => {
      const mine = own.filter(({ assignee }) => assignee === id);
      const [all, done] = [pointsOf(mine), pointsOf(mine.filter((issue) => this.issues.isDone(issue)))];
      return { id, name, all, done, share: all ? (done / all) * 100 : 0 };
    }).filter(({ all }) => all).sort((a, b) => b.all - a.all);
  });
  protected readonly oldest = computed(() => this.issues.work().filter((issue) => !this.issues.isDone(issue)).sort((a, b) => a.made.localeCompare(b.made)).slice(0, 6).map(({ key, title, kind, made }) => ({ key, title, kind, days: count(Math.round((Date.now() - Date.parse(made)) / DAY), 'day') })));

  protected see(person: string): void {
    this.filters.clear();
    this.filters.people.set([person]);
    this.project.show('board');
  }
}
