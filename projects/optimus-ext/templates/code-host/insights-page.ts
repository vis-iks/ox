import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UIChart } from '@openng/optimus-ui/chart';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxSparkline } from 'optimus-ext/sparkline';
import { Code } from './code';
import { LOOK } from './look';
import { Face, Go } from './parts';
import { Repo } from './repo';
import { Topics } from './topics';

const WEEK = 7 * 86_400_000;
const DAY = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });
/** Greys that can be read in light and in dark: a canvas does not follow the theme by itself. */
const [TEXT, GRID] = ['#8492a6', 'rgba(132, 146, 166, 0.25)'];
const axis = { ticks: { color: TEXT, precision: 0, maxRotation: 0, autoSkipPadding: 12 }, border: { display: false } };
const options = (legend: boolean, stacked = false) => ({ maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: legend, position: 'bottom', labels: { color: TEXT, usePointStyle: true, boxHeight: 7 } } }, scales: { x: { ...axis, stacked, grid: { display: false } }, y: { ...axis, stacked, beginAtZero: true, grid: { color: GRID } } } });
const bars = { borderRadius: 3, maxBarThickness: 28 };

/** How the work goes: commits, lines, issues, and who did what, counted from the repository itself. */
@Component({
  selector: 'ox-code-host-insights',
  imports: [Face, FormsModule, Go, OxSparkline, SelectButton, UIChart],
  template: `
    <div class="line wrap">
      <h2 class="grow">Insights</h2>
      <p-selectbutton size="small" ariaLabel="How far back" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="spans" [ngModel]="many()" (ngModelChange)="many.set($event)" />
    </div>
    <dl class="numbers">@for (number of numbers(); track number.name) { <div><dt class="muted small">{{ number.name }}</dt><dd>{{ number.value }}</dd></div> }</dl>
    <div class="charts">
      <section class="box"><header><h3>Commits per week</h3></header><p-chart type="bar" height="14rem" [data]="commits()" [options]="plain" ariaLabel="Commits per week" /></section>
      <section class="box"><header><h3>Issues opened and closed</h3></header><p-chart type="bar" height="14rem" [data]="issues()" [options]="two" ariaLabel="Issues opened and closed per week" /></section>
      <section class="box wide"><header><h3>Lines added and removed</h3></header><p-chart type="bar" height="14rem" [data]="lines()" [options]="stacked" ariaLabel="Lines added and removed per week" /></section>
    </div>
    <section class="box" aria-label="People">
      <header><h3>Who did what</h3></header>
      <ul class="rows">
        @for (person of people(); track person.id) {
          <li><ox-code-host-face [id]="person.id" /><a class="link strong grow cut" [oxGo]="{ tab: 'code', view: 'commits', section: person.id }">{{ repo.person(person.id).name }}</a><ox-sparkline class="spark" kind="area" [values]="person.weeks" [label]="'Commits per week of ' + repo.person(person.id).name" /><span class="small count">{{ person.commits }} commits</span><span class="small count wide-only"><span class="good">+{{ person.added }}</span>&ngsp;<span class="bad">-{{ person.removed }}</span></span></li>
        }
      </ul>
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
      .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; }
      .numbers dd { font-size: 1.5rem; font-weight: 600; font-variant-numeric: tabular-nums; }
      .charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; }
      .charts .wide { grid-column: 1 / -1; }
      p-chart { display: block; padding: 1rem; }
      .spark { width: 8rem; height: 1.75rem; }
      .count { width: 6.5rem; text-align: end; font-variant-numeric: tabular-nums; }
      @media (max-width: 56rem) { .charts { grid-template-columns: minmax(0, 1fr); } .wide-only, .spark { display: none; } }
    `,
  ],
})
export class InsightsPage {
  protected readonly repo = inject(Repo);
  private readonly code = inject(Code);
  private readonly topics = inject(Topics);
  protected readonly spans = [{ label: '6 weeks', value: 6 }, { label: '16 weeks', value: 16 }];
  protected readonly many = signal(16);
  protected readonly plain = options(false);
  protected readonly two = options(true);
  protected readonly stacked = options(true, true);

  /** The start of each week, the oldest first. */
  private readonly weeks = computed(() => Array.from({ length: this.many() }, (_, i) => Date.now() - (this.many() - i) * WEEK));
  private readonly labels = computed(() => this.weeks().map((start) => DAY.format(start)));
  private perWeek(items: readonly { readonly at: string; readonly many?: number }[]): number[] {
    return this.weeks().map((start) => items.filter(({ at }) => Date.parse(at) > start && Date.parse(at) <= start + WEEK).reduce((sum, item) => sum + (item.many ?? 1), 0));
  }
  private readonly own = computed(() =>
    this.code
      .commits(this.code.main())
      .filter(({ parents, at }) => parents.length < 2 && Date.parse(at) > this.weeks()[0])
      .map((commit) => {
        const files = this.code.changes(commit);
        return { author: commit.author, at: commit.at, added: files.reduce((sum, file) => sum + file.added, 0), removed: files.reduce((sum, file) => sum + file.removed, 0) };
      }),
  );
  private readonly closed = computed(() => this.topics.issues().filter((topic) => topic.state !== 'open').map((topic) => ({ at: topic.entries.at(-1)?.at ?? topic.at })));

  protected readonly commits = computed(() => ({ labels: this.labels(), datasets: [{ label: 'Commits', data: this.perWeek(this.own()), backgroundColor: '#0ea5e9', ...bars }] }));
  protected readonly issues = computed(() => ({ labels: this.labels(), datasets: [{ label: 'Opened', data: this.perWeek(this.topics.issues()), backgroundColor: '#f59e0b', ...bars }, { label: 'Closed', data: this.perWeek(this.closed()), backgroundColor: '#a78bfa', ...bars }] }));
  protected readonly lines = computed(() => ({
    labels: this.labels(),
    datasets: [
      { label: 'Added', data: this.perWeek(this.own().map(({ at, added }) => ({ at, many: added }))), backgroundColor: '#10b981', ...bars },
      { label: 'Removed', data: this.perWeek(this.own().map(({ at, removed }) => ({ at, many: -removed }))), backgroundColor: '#f87171', ...bars },
    ],
  }));
  protected readonly numbers = computed(() => {
    const since = this.weeks()[0];
    const merged = this.topics.pulls().filter((topic) => topic.state === 'merged' && Date.parse(topic.at) > since);
    const hours = merged.map((topic) => (Date.parse(topic.entries.at(-1)!.at) - Date.parse(topic.at)) / 3_600_000).sort((a, b) => a - b);
    return [
      { name: 'Commits', value: this.own().length },
      { name: 'Pull requests merged', value: merged.length },
      { name: 'Issues closed', value: this.closed().filter(({ at }) => Date.parse(at) > since).length },
      { name: 'Usual time to merge', value: hours.length ? `${Math.round(hours[Math.floor(hours.length / 2)])} hours` : 'None yet' },
    ];
  });
  protected readonly people = computed(() =>
    [...new Set(this.own().map(({ author }) => author))]
      .map((id) => {
        const own = this.own().filter(({ author }) => author === id);
        return { id, commits: own.length, added: own.reduce((sum, { added }) => sum + added, 0), removed: own.reduce((sum, { removed }) => sum + removed, 0), weeks: this.perWeek(own) };
      })
      .sort((a, b) => b.commits - a.commits),
  );
}
