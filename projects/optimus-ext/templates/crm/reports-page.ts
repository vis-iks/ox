import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UIChart } from '@openng/optimus-ui/chart';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';
import { Book } from './book';
import { Desk } from './desk';
import { Filters } from './filters';
import { LOOK } from './look';
import type { Deal } from './model';
import { SellerFace } from './parts';
import { daysToWin, funnel, perMonth, tally, winRate } from './reports';
import { count, money, monthName, monthOf, moneyShort, sum, today } from './words';

/** Greys that can be read in light and in dark: a canvas does not follow the theme by itself. */
const [TEXT, GRID] = ['#8492a6', 'rgba(132, 146, 166, 0.25)'];
const axis = { ticks: { color: TEXT, maxRotation: 0 }, border: { display: false } };
const OPTIONS = {
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom', labels: { color: TEXT, usePointStyle: true, boxHeight: 7 } }, tooltip: { callbacks: { label: ({ dataset, parsed }: { dataset: { label: string }; parsed: { y: number } }) => ` ${dataset.label}: ${money(parsed.y)}` } } },
  scales: { x: { ...axis, offset: true, grid: { display: false } }, y: { ...axis, beginAtZero: true, ticks: { ...axis.ticks, callback: moneyShort }, grid: { color: GRID } } },
};
const WHOLE = 'all';

/** How it goes: what is won, where deals stop, and why. */
@Component({
  selector: 'ox-crm-reports',
  imports: [FormsModule, OxBulletMeter, OxKpi, ProgressBar, Select, SellerFace, UIChart],
  template: `
    <div class="line wrap">
      <p-select size="small" ariaLabel="Whose" optionLabel="name" optionValue="id" [options]="$any(sellers)" [ngModel]="who()" (ngModelChange)="who.set($event)" />
      <p-select size="small" ariaLabel="How long" optionLabel="label" optionValue="value" [options]="$any(spans)" [ngModel]="span()" (ngModelChange)="span.set($event)" />
      <span class="muted small">{{ period() }}</span>
    </div>
    <div class="numbers">
      <ox-kpi label="Won" [value]="euros(value(won()))" [delta]="change()" [noPrevious]="!change()" comparison="against before" />
      <ox-kpi label="Open now" [value]="euros(value(open()))" [note]="'About ' + euros(book.weighted(open())) + ' will be won'" />
      <ox-kpi label="Won of what ended" [value]="rate() === null ? '–' : rate() + '%'" [note]="won().length + ' won, ' + lost().length + ' lost'" />
      <ox-kpi label="From first word to signature" [value]="days() === null ? '–' : words(days()!, 'day')" [note]="'About ' + euros(average()) + ' a deal'" />
    </div>
    <section class="box"><header><div><h2 class="sub">Won per month</h2><p class="muted small">The line is the target.</p></div></header><p-chart type="bar" height="16rem" [data]="months()" [options]="options" ariaLabel="Value won per month" /></section>
    <div class="two">
      <section class="box" aria-label="How far deals come">
        <header><div><h2 class="sub">How far deals come</h2><p class="muted small">Of all deals from this time, how many came to each stage.</p></div></header>
        <ol class="funnel">@for (step of steps(); track step.id) { <li><span class="cut">{{ step.name }}</span><p-progressbar [attr.aria-label]="step.name" [value]="steps()[0].count ? (step.count / steps()[0].count) * 100 : 0" [showValue]="false" /><span class="number end">{{ step.count }}</span><span class="muted small number on">{{ step.on === null ? '' : step.on + '% go on' }}</span></li> }</ol>
      </section>
      <section class="box" aria-label="Against the target this month">
        <header><div><h2 class="sub">This month</h2><p class="muted small">What everybody won against their target.</p></div></header>
        <ul>@for (own of team(); track own.id) { <li><ox-crm-seller size="small" [id]="own.id" /><button type="button" class="link grow cut" (click)="see(own.id)">{{ own.name }}</button><ox-bullet-meter severity="success" [label]="own.name" [value]="own.won" [target]="own.target" [max]="own.max" [formatter]="euros" /><span class="muted small number money">{{ short(own.won) }} of {{ short(own.target) }}</span></li> }</ul>
      </section>
    </div>
    <div class="two">
      <section class="box" aria-label="Why deals are lost">
        <header><h2 class="sub">Why deals are lost</h2></header>
        <ul>@for (own of reasons(); track own.name) { <li><span class="grow cut">{{ own.name }}</span><p-progressbar class="bad-bar" [attr.aria-label]="own.name" [value]="(own.count / reasons()[0].count) * 100" [showValue]="false" /><span class="number end">{{ own.count }}</span></li> } @empty { <li class="muted">Nothing was lost.</li> }</ul>
      </section>
      <section class="box" aria-label="Where they come from">
        <header><h2 class="sub">Where they come from</h2></header>
        <table><thead><tr><th scope="col">Source</th><th scope="col" class="end">Deals</th><th scope="col" class="end">Won</th><th scope="col" class="end">Value won</th></tr></thead><tbody>@for (own of sources(); track own.name) { <tr><td>{{ own.name }}</td><td class="end number">{{ own.count }}</td><td class="end number">{{ own.rate === null ? '–' : own.rate + '%' }}</td><td class="end number">{{ euros(own.value) }}</td></tr> }</tbody></table>
      </section>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 1.5rem; }
    .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem; }
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
    .box > header { padding-block: 0.75rem; }
    p-chart { display: block; padding: 1rem; }
    li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; box-sizing: border-box; padding: 0.375rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li button { padding: 0; border: 0; background: none; font: inherit; text-align: start; cursor: pointer; }
    .funnel li { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 2rem 5rem; }
    p-progressbar { width: 8rem; --p-progressbar-height: 0.5rem; }
    .funnel p-progressbar { width: auto; }
    .bad-bar { --p-progressbar-value-background: var(--p-red-400); }
    ox-bullet-meter { width: 7rem; }
    .money { width: 7rem; }
    .end, .on, .money { text-align: end; }
    table { width: 100%; border-collapse: collapse; }
    th { color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    th, td { padding: 0.625rem 0.5rem; text-align: start; }
    th:first-child, td:first-child { padding-inline-start: 1rem; }
    th:last-child, td:last-child { padding-inline-end: 1rem; }
    :is(th, td).end { text-align: end; }
    td { border-top: 1px solid var(--p-content-border-color); }
    @container (max-width: 60rem) { .two { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 40rem) { ox-bullet-meter { width: 4rem; } p-progressbar { width: 5rem; } .funnel li { grid-template-columns: 4.5rem minmax(0, 1fr) 1.5rem 4.5rem; } }
  `],
})
export class ReportsPage {
  protected readonly book = inject(Book);
  private readonly desk = inject(Desk);
  private readonly filters = inject(Filters);
  protected readonly options = OPTIONS;
  protected readonly euros = money;
  protected readonly short = moneyShort;
  protected readonly words = count;
  protected readonly sellers = [{ id: WHOLE, name: 'Everybody' }, ...this.desk.team];
  protected readonly spans = [{ value: 1, label: 'This month' }, { value: 3, label: 'Three months' }, { value: 6, label: 'Half a year' }];
  protected readonly who = signal(WHOLE);
  protected readonly span = signal(3);
  private readonly month = monthOf(today());
  private readonly isWon = ({ stage }: Deal): boolean => this.desk.stage(stage).end === 'won';

  private readonly own = computed(() => this.book.deals().filter(({ owner }) => this.who() === WHOLE || owner === this.who()));
  private readonly first = computed(() => monthOf(this.month, 1 - this.span()));
  private readonly ended = computed(() => this.own().filter(({ closed }) => closed && monthOf(closed) >= this.first()));
  protected readonly won = computed(() => this.ended().filter(this.isWon));
  protected readonly lost = computed(() => this.ended().filter((deal) => !this.isWon(deal)));
  protected readonly open = computed(() => this.own().filter(({ closed }) => !closed));
  protected readonly period = computed(() => (this.span() === 1 ? monthName(this.month) : `${monthName(this.first())} until now`));
  protected readonly rate = computed(() => winRate(this.ended(), this.isWon));
  protected readonly days = computed(() => daysToWin(this.won()));
  protected readonly average = computed(() => (this.won().length ? this.value(this.won()) / this.won().length : 0));
  /** Against as many months before; without those there is nothing to compare with. */
  protected readonly change = computed<OxKpiDelta | null>(() => {
    const [from, to] = [monthOf(this.first(), -this.span()), this.first()];
    const before = this.value(this.own().filter((deal) => this.isWon(deal) && monthOf(deal.closed!) >= from && monthOf(deal.closed!) < to));
    if (!before) return null;
    const by = Math.round((this.value(this.won()) / before - 1) * 100);
    return { text: `${by > 0 ? '+' : ''}${by}%`, direction: by > 0 ? 'up' : by < 0 ? 'down' : 'flat', tone: by > 0 ? 'good' : by < 0 ? 'bad' : 'neutral' };
  });

  /** The chart keeps half a year, however short the time is that you look at: one bar says nothing. */
  protected readonly months = computed(() => {
    const months = [5, 4, 3, 2, 1, 0].map((back) => monthOf(this.month, -back));
    const target = sum(this.desk.team.filter(({ id }) => this.who() === WHOLE || id === this.who()).map((own) => own.target));
    return { labels: months.map((month) => monthName(month).slice(0, 3)), datasets: [{ type: 'line', label: 'Target', data: months.map(() => target), borderColor: TEXT, backgroundColor: TEXT, borderDash: [5, 5], borderWidth: 1.5, pointRadius: 0 }, { type: 'bar', label: 'Won', data: perMonth(this.own().filter(this.isWon), months), backgroundColor: '#10b981', borderRadius: 3, maxBarThickness: 40 }] };
  });
  protected readonly steps = computed(() => funnel(this.own().filter(({ made, closed }) => monthOf(closed ?? made) >= this.first() || !closed), this.desk.stages()));
  protected readonly team = computed(() => this.desk.team.map(({ id, name, target }) => {
    const won = this.value(this.book.deals().filter((deal) => deal.owner === id && this.isWon(deal) && monthOf(deal.closed!) === this.month));
    return { id, name, target, won, max: Math.max(target * 1.25, won) };
  }).sort((a, b) => b.won / b.target - a.won / a.target));
  protected readonly reasons = computed(() => tally(this.lost().map(({ reason }) => reason ?? 'Not known')));
  protected readonly sources = computed(() => tally(this.own().filter(({ made, closed }) => !closed || monthOf(closed) >= this.first()).map(({ source }) => source || 'Not known')).map((own) => {
    const ended = this.ended().filter(({ source }) => (source || 'Not known') === own.name);
    return { ...own, rate: winRate(ended, this.isWon), value: this.value(ended.filter(this.isWon)) };
  }));

  protected value(deals: readonly Deal[]): number {
    return sum(deals.map(({ value }) => value));
  }
  protected see(owner: string): void {
    this.filters.deals.clear();
    this.filters.deals.owners.set([owner]);
    this.desk.show('deals');
  }
}
