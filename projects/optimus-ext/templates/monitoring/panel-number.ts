import { Component, computed, inject, input } from '@angular/core';
import { OxSparkline } from 'optimus-ext/sparkline';
import { TONES } from './colours';
import { TONE_ICONS, drawnFrom, toneOf } from './drawn';
import { lengthOf } from './lexer';
import type { Answer, Panel, Span, Tone } from './model';
import { Numbers } from './numbers';
import type { Values } from './reckon';
import { format, parts, reduced } from './units';

const SEVERITY = { good: 'success', warn: 'warn', bad: 'danger', info: 'primary', none: 'secondary' } as const satisfies Record<Tone, string>;
const AGO: Readonly<Record<string, string>> = { '1h': 'an hour ago', '1d': 'yesterday', '7d': 'a week ago' };

/** One value, large, with the line it comes from and what it was before. With several lines there are several. */
@Component({
  selector: 'ox-monitoring-number',
  imports: [OxSparkline],
  template: `
    @for (own of all(); track own.id) {
      <div class="one">
        @if (all().length > 1) { <span class="name">{{ own.name }}</span> }
        <p class="value" [style.color]="own.colour">@if (own.icon) { <i [class]="own.icon" aria-hidden="true"></i> }<span><strong>{{ own.value }}</strong><small>{{ own.unit }}</small></span></p>
        @if (own.change; as change) { <span class="change" [title]="change.title"><i [class]="change.icon" aria-hidden="true"></i>{{ change.text }}</span> }
        @if (panel().options.trend && own.values.length > 2) { <ox-sparkline kind="area" [values]="own.values" [label]="own.name" [severity]="own.severity" [formatter]="text()" /> }
      </div>
    } @empty { <p class="none">No numbers in this time</p> }
  `,
  styles: `
    :host { container-type: size; display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 0.75rem; height: 100%; min-height: 0; }
    .one { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    p { margin: 0; }
    .value { display: flex; align-items: center; gap: 0.5rem; min-width: 0; line-height: 1.1; white-space: nowrap; }
    .value i { font-size: clamp(1rem, 16cqh, 1.5rem); }
    strong { font-size: clamp(1.25rem, min(38cqh, 17cqw), 4rem); font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    small { margin-inline-start: 0.125rem; font-size: clamp(0.875rem, min(18cqh, 8cqw), 1.75rem); font-weight: 500; opacity: 0.8; }
    .name, .change, .none { color: var(--p-text-muted-color); font-size: 0.8125rem; line-height: 1.25rem; }
    .name, .change { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .change i { margin-inline-end: 0.25rem; font-size: 0.6875rem; }
    ox-sparkline { flex: 1 1 0; min-height: 0; width: 100%; height: 100%; margin-top: 0.25rem; overflow: hidden; }
    @container (max-height: 4.5rem) { ox-sparkline { display: none; } }
  `,
})
export class NumberPanel {
  private readonly numbers = inject(Numbers);
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  readonly span = input.required<Span>();
  readonly values = input.required<Values>();
  protected readonly text = computed(() => { const { unit, decimals } = this.panel().options; return (value: number): string => format(value, unit, decimals); });
  /** The same question for an earlier time. */
  private readonly before = computed(() => {
    const { queries, source, options } = this.panel();
    const back = options.compare ? lengthOf(options.compare) : null;
    const { from, to, step } = this.span();
    return back ? this.numbers.ask(queries, { from: from - back, to: to - back, step }, this.values(), source) : null;
  });
  protected readonly all = computed(() => {
    const { options } = this.panel();
    return drawnFrom(this.answer(), options).map(({ id, name, series }) => {
      const value = reduced(series, options.reduce);
      const tone = toneOf(value, options);
      const [text, unit] = value === null ? ['–', ''] : parts(value, options.unit, options.decimals);
      return { id, name, value: text, unit, values: series.values, icon: TONE_ICONS[tone], severity: SEVERITY[tone], colour: tone === 'warn' || tone === 'bad' ? TONES[tone] : null, change: this.changeOf(id, value) };
    });
  });

  private changeOf(id: string, value: number | null): { readonly text: string; readonly icon: string; readonly title: string } | null {
    const { options } = this.panel();
    const own = this.before()?.series.find((one) => one.id === id);
    const was = own ? reduced(own, options.reduce) : null;
    if (value === null || was === null) return null;
    const ago = AGO[options.compare!] ?? `${options.compare} ago`;
    const title = `${ago[0].toUpperCase()}${ago.slice(1)} it was ${format(was, options.unit, options.decimals)}`;
    const by = was ? (value - was) / Math.abs(was) : 0;
    if (Math.abs(by) < 0.005) return { text: `As ${ago}`, icon: 'pi pi-minus', title };
    const much = Math.abs(by) >= 2 ? `${format(value / was, 'plain', 1)} times ${ago}` : `${Math.round(Math.abs(by) * 100)}% ${by > 0 ? 'more' : 'less'} than ${ago}`;
    return { text: much, icon: by > 0 ? 'pi pi-arrow-up' : 'pi pi-arrow-down', title };
  }
}
