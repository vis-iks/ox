import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Card } from './card';
import { BANDS } from './data-more';
import { Files } from './files';
import { LOOK } from './look';
import type { Person } from './model';
import { CONTRACTS } from './names';
import { Office } from './office';
import { Staff } from './staff';
import { daysBetween, firstName, longDay, money, monthName, stay, today } from './words';

/** What somebody earns, how it grew, and the contract behind it. Only for them and the office. */
@Component({
  selector: 'ox-hrm-pay',
  imports: [Button, Card, OxInlineEdit],
  template: `
    @let own = person();
    <div class="stack">
      <ox-hrm-card title="Pay">
        @if (hr()) { <p-button acts size="small" severity="secondary" [text]="true" label="Change" ariaLabel="Change the pay or the contract" (onClick)="office.changing.set(own.id)" /> }
        <p class="big number">{{ euros(own.pay) }}<span class="small muted"> a month, before tax</span></p>
        <p class="small muted number">{{ euros(own.pay * 12.96) }} a year with holiday pay</p>
        @if (band(); as range) {
          <div class="band"><span class="track" aria-hidden="true"><span class="at" [style.left.%]="range.at"></span></span><p class="line small muted number"><span class="grow">{{ euros(range.from) }}</span><span>{{ euros(range.to) }}</span></p><p class="small muted">What we pay for {{ own.role }}, for {{ own.hours }} hours. Only the office sees this.</p></div>
        }
      </ox-hrm-card>
      <ox-hrm-card title="How it grew">
        <svg [attr.viewBox]="'0 0 600 ' + height" role="img" [attr.aria-label]="'Pay from ' + euros(steps()[0].euros) + ' to ' + euros(steps().at(-1)!.euros)">
          @for (line of grid(); track line.y) { <line class="grid" x1="0" x2="600" [attr.y1]="line.y" [attr.y2]="line.y" /><text x="0" [attr.y]="line.y - 5">{{ line.text }}</text> }
          <path class="area" [attr.d]="shape().area" /><path class="line-up" [attr.d]="shape().line" />
          @if (shape().plan) { <path class="plan" [attr.d]="shape().plan" /> }
        </svg>
        <ol>@for (step of latest(); track step.from + step.euros) { <li class="line"><span class="grow">{{ step.from > now ? 'From ' + day(step.from) : day(step.from) }}</span>@if (step.up) { <span class="small up number">+{{ step.up }}%</span> }<span class="strong number">{{ euros(step.euros) }}</span></li> }</ol>
      </ox-hrm-card>
    </div>
    <div class="stack">
      <ox-hrm-card title="Contract">
        <dl><dt>Kind</dt><dd>{{ contracts[own.contract] }}</dd><dt>Since</dt><dd>{{ day(own.started) }}<span class="small muted block">{{ length() }}</span></dd>@if (own.until) { <dt>Until</dt><dd>{{ day(own.until) }}<span class="small block" [class.bad]="left() < 60" [class.muted]="left() >= 60">{{ left() }} days left</span></dd> }@if (own.trial && own.trial >= now) { <dt>On trial until</dt><dd>{{ day(own.trial) }}</dd> }<dt>Hours</dt><dd>{{ own.hours }} a week, {{ own.days.length }} days</dd></dl>
      </ox-hrm-card>
      @if (plans().length) {
        <ox-hrm-card title="Planned"><ul>@for (plan of plans(); track plan.id) { <li class="line"><div class="grow"><p class="strong">From {{ day(plan.from) }}</p>@for (text of plan.lines; track text) { <p class="small muted">{{ text }}</p> }</div>@if (hr()) { <p-button size="small" severity="secondary" [text]="true" label="Take off" [ariaLabel]="'Take the change of ' + day(plan.from) + ' off'" (onClick)="staff.cancelPlan(plan.id)" /> }</li> }</ul></ox-hrm-card>
      }
      <ox-hrm-card title="Bank account">
        <ox-inline-edit size="small" ariaLabel="Bank account" [value]="own.bank" [display]="own.bank || 'Not known'" (onCommit)="staff.ask(own.id, 'bank', '' + $event)" />
        @if (staff.requestOf(own.id, 'bank'); as asked) { <p class="small muted asked">{{ hr() ? 'Wants it to be' : 'Asked' }}: {{ asked.value }}</p> }
      </ox-hrm-card>
      <p class="small muted line"><i class="pi pi-lock" aria-hidden="true"></i>Only {{ self() ? 'you' : first() }} and the office see this page.</p>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) 22rem; align-items: start; gap: 1.25rem; }
    .stack { gap: 1.25rem; }
    .big { font-size: 1.75rem; font-weight: 600; line-height: 1.3; }
    .big span { font-weight: 400; }
    .band { margin-top: 1.25rem; }
    .track { position: relative; display: block; height: 0.5rem; margin-bottom: 0.375rem; border-radius: 1rem; background: linear-gradient(90deg, color-mix(in srgb, var(--p-primary-color) 15%, transparent), color-mix(in srgb, var(--p-primary-color) 60%, transparent)); }
    .at { position: absolute; top: -0.25rem; width: 1rem; height: 1rem; margin-inline-start: -0.5rem; border: 3px solid var(--p-content-background); border-radius: 50%; box-sizing: border-box; background: var(--p-primary-color); box-shadow: 0 0 0 1px var(--p-primary-color); }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    .grid { stroke: var(--p-content-border-color); stroke-width: 1; vector-effect: non-scaling-stroke; }
    text { fill: var(--p-text-muted-color); font-size: 12px; }
    .area { fill: color-mix(in srgb, var(--p-primary-color) 12%, transparent); }
    .line-up, .plan { fill: none; stroke: var(--p-primary-color); stroke-width: 2; vector-effect: non-scaling-stroke; }
    .plan { stroke-dasharray: 5 4; }
    ol { margin-top: 1rem; }
    ol li { padding: 0.5rem 0; border-top: 1px solid var(--p-content-border-color); }
    .up { color: light-dark(var(--p-green-700), var(--p-green-400)); }
    dl { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr); gap: 0.625rem 0.5rem; }
    dt { color: var(--p-text-muted-color); }
    .block { display: block; }
    .asked { margin-top: 0.375rem; }
    @container (max-width: 56rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class PayTab {
  private readonly files = inject(Files);
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly height = 180;
  protected readonly euros = money;
  protected readonly day = longDay;
  protected readonly contracts = CONTRACTS;
  protected readonly month = monthName;
  protected readonly hr = computed(() => this.office.access() === 'hr' && !this.self());
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly length = computed(() => stay(this.person().started));
  protected readonly left = computed(() => daysBetween(this.now, this.person().until ?? this.now));
  protected readonly steps = computed(() => this.files.pay(this.person()));
  protected readonly latest = computed(() => this.steps().map((step, at, all) => ({ ...step, up: at ? Math.round((step.euros / all[at - 1].euros - 1) * 1000) / 10 : 0 })).reverse());
  protected readonly plans = computed(() => this.staff.plans().filter(({ person }) => person === this.person().id).map((plan) => ({ ...plan, lines: this.staff.describe(this.person(), plan.patch).map(([, text]) => text[0].toUpperCase() + text.slice(1)) })));
  /** Where the pay is in what the job pays, for the hours they work. */
  protected readonly band = computed(() => {
    const range = this.hr() ? BANDS[this.person().role] : undefined;
    if (!range) return null;
    const [from, to] = range.map((euros) => (euros * this.person().hours) / 40);
    return { from, to, at: Math.min(100, Math.max(0, ((this.person().pay - from) / (to - from)) * 100)) };
  });
  private readonly top = computed(() => Math.ceil((Math.max(...this.steps().map(({ euros }) => euros)) * 1.1) / 1000) * 1000);
  protected readonly grid = computed(() => [0.5, 1].map((part) => ({ y: this.y(this.top() * part), text: money(this.top() * part) })));
  /** Pay goes up in steps, so the line does as well. */
  protected readonly shape = computed(() => {
    const all = this.steps();
    const [begin, end] = [all[0].from, all.at(-1)!.from > this.now ? all.at(-1)!.from : this.now];
    const x = (day: string): number => (daysBetween(begin, day) / Math.max(1, daysBetween(begin, end))) * 600;
    const past = all.filter(({ from }) => from <= this.now);
    const line = past.map(({ from, euros }, at) => `${at ? `H${x(from).toFixed(1)}V` : `M0 `}${this.y(euros).toFixed(1)}`).join('') + `H${x(this.now).toFixed(1)}`;
    const next = all.filter(({ from }) => from > this.now);
    const plan = next.length ? `M${x(this.now).toFixed(1)} ${this.y(past.at(-1)!.euros).toFixed(1)}` + next.map(({ from, euros }) => `H${x(from).toFixed(1)}V${this.y(euros).toFixed(1)}`).join('') : '';
    return { line, area: `${line}V${this.height}H0Z`, plan };
  });

  private y(euros: number): number {
    return this.height - (euros / this.top()) * (this.height - 20);
  }
}
