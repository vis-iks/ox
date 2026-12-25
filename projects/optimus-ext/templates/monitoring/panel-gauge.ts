import { Component, computed, inject, input } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { Ink, TONES } from './colours';
import { TONE_ICONS, drawnFrom, toneOf } from './drawn';
import type { Answer, Panel } from './model';
import { parts, reduced } from './units';

const OPTIONS = { cutout: '68%', rotation: -120, circumference: 240, maintainAspectRatio: false, responsive: true, animation: false, events: [], plugins: { legend: { display: false }, tooltip: { enabled: false } } };

/** How far something is on a scale, on an arc with its limits at the outside. */
@Component({
  selector: 'ox-monitoring-gauge',
  imports: [UIChart],
  template: `
    @for (own of all(); track own.id) {
      <div class="one" role="meter" [attr.aria-label]="own.name" [attr.aria-valuemin]="own.min" [attr.aria-valuemax]="own.max" [attr.aria-valuenow]="own.at" [attr.aria-valuetext]="own.text + own.unit">
        <div class="arc"><p-chart aria-hidden="true" type="doughnut" width="100%" height="100%" [data]="own.data" [options]="options" /><p class="value" [style.color]="own.colour" aria-hidden="true">@if (own.icon) { <i [class]="own.icon"></i> }<strong>{{ own.text }}</strong><small>{{ own.unit }}</small></p></div>
        <span class="name" aria-hidden="true">{{ own.name }}</span>
      </div>
    } @empty { <p class="none">No numbers in this time</p> }
  `,
  styles: `
    :host { container-type: size; display: flex; gap: 0.5rem; height: 100%; min-height: 0; }
    .one { container-type: size; display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
    .arc { position: relative; flex: 1; min-height: 0; }
    p-chart { position: absolute; inset: 0; }
    p { margin: 0; }
    .value { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 0.25rem; padding-top: 6cqh; white-space: nowrap; }
    strong { font-size: clamp(0.875rem, min(20cqh, 14cqw), 3rem); font-weight: 600; font-variant-numeric: tabular-nums; }
    small { font-size: clamp(0.6875rem, min(11cqh, 7cqw), 1.5rem); font-weight: 500; opacity: 0.8; }
    /* Over the number, where the arc leaves room. */
    i { position: absolute; bottom: calc(50% + min(10cqh, 9cqw)); font-size: clamp(0.75rem, min(10cqh, 8cqw), 1.25rem); }
    .name { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.8125rem; text-align: center; text-overflow: ellipsis; white-space: nowrap; }
    .none { margin: auto; color: var(--p-text-muted-color); }
  `,
})
export class GaugePanel {
  private readonly ink = inject(Ink);
  readonly panel = input.required<Panel>();
  readonly answer = input.required<Answer>();
  protected readonly options = OPTIONS;
  protected readonly all = computed(() => {
    const { options } = this.panel();
    const lines = drawnFrom(this.answer(), options);
    const values = lines.map(({ series }) => reduced(series, options.reduce));
    const min = options.min ?? 0;
    const max = options.max ?? (Math.max(1, ...values.map((value) => value ?? 0), ...options.thresholds.map(({ from }) => from)) * 1.1);
    const inside = (value: number): number => Math.min(max, Math.max(min, value));
    const edges = [min, ...options.thresholds.map(({ from }) => inside(from)).sort((a, b) => a - b), max];
    const track = this.ink.of('var(--p-content-border-color)');
    const ground = this.ink.of('var(--p-content-background)');
    return lines.map(({ id, name }, at) => {
      const value = values[at];
      const tone = toneOf(value, options);
      const colour = this.ink.of(TONES[tone === 'none' ? 'info' : tone]);
      const place = inside(value ?? min);
      const [text, unit] = value === null ? ['–', ''] : parts(value, options.unit, options.decimals);
      const bands = edges.slice(1).map((edge, band) => ({ size: edge - edges[band], colour: this.ink.of(TONES[toneOf((edges[band] + edge) / 2, options)], 0.75) }));
      return {
        id, name, min, max, at: place, text, unit, icon: TONE_ICONS[tone], colour: tone === 'warn' || tone === 'bad' ? TONES[tone] : null,
        data: {
          datasets: [
            { data: bands.map(({ size }) => size), backgroundColor: options.thresholds.length ? bands.map((own) => own.colour) : [ground], borderColor: ground, borderWidth: 1, weight: 0.22 },
            { data: [place - min, max - place], backgroundColor: [colour, track], borderColor: ground, borderWidth: 1, weight: 1 },
          ],
        },
      };
    });
  });
}
