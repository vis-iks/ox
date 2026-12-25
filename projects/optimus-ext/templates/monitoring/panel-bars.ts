import { Component, computed, input } from '@angular/core';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';
import { TONES } from './colours';
import { TONE_ICONS, drawnFrom, toneOf } from './drawn';
import type { Answer, Panel, Tone } from './model';
import { format, reduced } from './units';

const SEVERITY = { good: 'success', warn: 'warn', bad: 'danger', info: 'primary', none: 'primary' } as const satisfies Record<Tone, string>;

/** One bar for each line, the longest at the top. */
@Component({
  selector: 'ox-monitoring-bars',
  imports: [OxBulletMeter],
  template: `
    @for (own of all(); track own.id) {
      <span class="name" [title]="own.name">{{ own.name }}</span>
      <ox-bullet-meter [label]="own.name" [value]="own.value" [max]="max()" [severity]="own.severity" [valueText]="own.text" />
      <span class="value" [style.color]="own.colour">@if (own.icon) { <i [class]="own.icon" aria-hidden="true"></i> }{{ own.text }}</span>
    } @empty { <p>No numbers in this time</p> }
  `,
  styles: `
    :host { display: grid; grid-template-columns: fit-content(40%) minmax(3rem, 1fr) auto; grid-auto-rows: minmax(1.5rem, 2.5rem); align-content: safe space-evenly; align-items: center; gap: 0 0.75rem; height: 100%; overflow: auto; scrollbar-width: thin; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .name, .value { font-size: 0.875rem; }
    .value { font-weight: 500; font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; }
    i { margin-inline-end: 0.25rem; font-size: 0.75rem; }
    p { grid-column: 1 / -1; margin: 0; color: var(--p-text-muted-color); }
  `,
})
export class BarsPanel {
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  private readonly lines = computed(() => drawnFrom(this.answer(), this.panel().options).map(({ id, name, series }) => ({ id, name, value: reduced(series, this.panel().options.reduce) })));
  protected readonly max = computed(() => this.panel().options.max ?? Math.max(1e-9, ...this.lines().map(({ value }) => value ?? 0)));
  protected readonly all = computed(() => {
    const { options } = this.panel();
    return this.lines().map((own) => {
      const tone = toneOf(own.value, options);
      return { ...own, text: format(own.value, options.unit, options.decimals), severity: SEVERITY[tone], icon: TONE_ICONS[tone], colour: tone === 'warn' || tone === 'bad' ? TONES[tone] : null };
    }).sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  });
}
