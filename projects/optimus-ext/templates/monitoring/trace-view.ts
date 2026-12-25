import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxLogViewer } from 'optimus-ext/log-viewer';
import { OxSpanWaterfall } from 'optimus-ext/span-waterfall';
import { Clock } from './clock';
import { Explorer } from './explorer';
import { LOOK } from './look';
import { query } from './make';
import { MINUTE } from './noise';
import { SERVICES, type Service } from './story';
import { type Trace, linesOfTrace } from './traces';
import { format } from './units';
import { count, moment } from './words';

/** One request from begin to end: every step, what is known about it, and what was written meanwhile. */
@Component({
  selector: 'ox-monitoring-trace',
  imports: [Button, OxCopyField, OxLogViewer, OxSpanWaterfall, Tag],
  template: `
    @let own = trace();
    <div class="line wrap head">
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" ariaLabel="All requests" title="All requests" (onClick)="closed.emit()" />
      <h2 class="sub">{{ own.name }}</h2>
      @if (own.failed) { <p-tag severity="danger" icon="pi pi-times-circle" value="Failed" /> }
      <span class="muted small">{{ time() }}, took {{ took(own.duration) }}</span>
      <ox-copy-field class="id" [value]="own.id" ariaLabel="Number of the request" />
    </div>
    <section class="box"><ox-span-waterfall ariaLabel="Steps of the request" [spans]="own.spans" [selectedId]="picked()" (onSelect)="picked.set($event.id)" /></section>
    @if (step(); as one) {
      <section class="box" [attr.aria-label]="one.name">
        <header><h3 class="grow">{{ one.name }}</h3><span class="muted small">{{ one.group }}, {{ took(one.duration) }}</span></header>
        <dl>@for (fact of facts(); track fact[0]) { <dt>{{ fact[0] }}</dt><dd class="code" [class.bad]="fact[0] === 'error'">{{ fact[1] }}</dd> }</dl>
        @if (service(); as name) {
          <div class="line wrap more">
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-list" [label]="'Log of ' + name" (onClick)="log(name)" />
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-chart-line" [label]="'Numbers of ' + name" (onClick)="numbers(name)" />
          </div>
        }
      </section>
    }
    <section class="box" aria-label="What was written meanwhile">
      <header><h3>What was written meanwhile</h3><span class="muted small">{{ many() }}</span></header>
      <ox-log-viewer height="12rem" ariaLabel="Lines of this request" [entries]="lines()" [columns]="columns" [timeZone]="clock.zone()" [showToolbar]="false" [showHeadings]="false" [follow]="false" [(selectedId)]="picked" />
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .head { gap: 0.25rem 0.75rem; }
    .id { width: 13rem; max-width: 100%; margin-inline-start: auto; }
    dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.375rem 1.5rem; padding: 0.75rem 1rem; font-size: 0.875rem; }
    dt { color: var(--p-text-muted-color); }
    dd { overflow-wrap: anywhere; }
    .more { padding: 0 1rem 0.75rem; }
    ox-log-viewer { --p-content-border-radius: 0; margin: -1px; }
  `],
})
export class TraceView {
  protected readonly clock = inject(Clock);
  private readonly explorer = inject(Explorer);
  readonly trace = input.required<Trace>();
  /** The side of the page it is on. */
  readonly pane = input.required<string>();
  readonly closed = output<void>();
  protected readonly columns = [{ id: 'service', label: 'Service', value: (own: object) => (own as { service: string }).service, width: '5.5rem', minWidth: 420, accent: true }];
  /** It opens on the step where it went wrong. */
  protected readonly picked = linkedSignal<string | null>(() => this.trace().spans.filter(({ error }) => error).at(-1)?.id ?? null);
  protected readonly step = computed(() => this.trace().spans.find(({ id }) => id === this.picked()));
  protected readonly facts = computed(() => Object.entries(this.step()?.facts ?? {}));
  protected readonly service = computed(() => SERVICES.find((own) => own === this.step()?.group));
  protected readonly lines = computed(() => linesOfTrace(this.trace()));
  protected readonly many = computed(() => count(this.lines().length, 'line'));
  protected readonly time = computed(() => moment(this.trace().at, this.clock.zone()));

  protected took(ms: number): string {
    return format(ms / 1000, 'seconds');
  }
  /** What a service wrote around that time, on the other side. */
  protected log(service: Service): void {
    this.explorer.beside(this.pane(), { kind: 'logs', log: `{service="${service}"}` });
    this.around();
  }
  protected numbers(service: Service): void {
    this.explorer.beside(this.pane(), { kind: 'metrics', queries: [query(`histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{service="${service}"}[$__interval])))`, `95% of ${service} within`)] });
    this.around();
  }
  private around(): void {
    const { at } = this.trace();
    this.explorer.zoom(this.pane(), at - 15 * MINUTE, Math.min(this.clock.now(), at + 15 * MINUTE));
  }
}
