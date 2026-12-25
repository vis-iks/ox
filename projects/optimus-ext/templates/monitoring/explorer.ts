import { Injectable, computed, inject, signal } from '@angular/core';
import { type TimeRange, absoluteRange } from 'optimus-ext/time-range';
import { Clock, spanOf } from './clock';
import { Desk } from './desk';
import { query } from './make';
import type { Panel, Query, SourceKind, Span } from './model';
import { MINUTE } from './noise';
import { type Values, fill } from './reckon';
import type { TraceSearch } from './traces';
import { newId } from './words';

/** One side of the page where you look around. */
export interface Pane {
  readonly id: string;
  readonly kind: SourceKind;
  readonly queries: readonly Query[];
  readonly log: string;
  readonly search: TraceSearch;
  /** The request that is open. */
  readonly trace: string | null;
  /** Its own time, when the two sides do not go together. */
  readonly range: TimeRange | null;
}
/** Something that was asked before. */
export interface Asked {
  readonly kind: 'metrics' | 'logs';
  readonly text: string;
  readonly at: number;
  readonly starred: boolean;
}
const FIRST: Omit<Pane, 'id'> = { kind: 'metrics', queries: [query('sum by (service) (rate(http_requests_total{code=~"5.."}[$__interval]))', '{{service}}')], log: '{service="payments", level=~"warn|error"}', search: { service: null, slower: 0, failed: false }, trace: null, range: null };
const ASKED: readonly Asked[] = [
  { kind: 'metrics', text: 'db_connections{machine="db-1"}', at: Date.now() - 88 * MINUTE, starred: true },
  { kind: 'logs', text: '{service="payments"} |= "connection"', at: Date.now() - 96 * MINUTE, starred: true },
  { kind: 'metrics', text: 'histogram_quantile(0.95, sum by (service, le) (rate(http_request_duration_seconds_bucket[$__interval])))', at: Date.now() - 104 * MINUTE, starred: false },
  { kind: 'metrics', text: 'topk(3, machine_cpu_percent)', at: Date.now() - 1500 * MINUTE, starred: false },
];

/** Looking around without a dashboard: one side or two, each with its own questions. */
@Injectable()
export class Explorer {
  private readonly clock = inject(Clock);
  private readonly desk = inject(Desk);
  readonly panes = signal<readonly Pane[]>([{ ...FIRST, id: 'left' }]);
  readonly asked = signal<readonly Asked[]>(ASKED);
  /** The side whose questions go to a dashboard. */
  readonly keeping = signal<Pane | null>(null);
  /** Both sides show the same time. */
  readonly together = computed(() => this.panes().every(({ range }) => !range));

  rangeOf({ range }: Pane): TimeRange {
    return range ?? this.clock.range();
  }
  spanOf({ range }: Pane): Span {
    return range ? spanOf(range, this.clock.now()) : this.clock.span();
  }
  set(id: string, patch: Partial<Pane>): void {
    this.panes.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  setRange(id: string, range: TimeRange): void {
    if (this.together()) this.clock.set(range);
    else this.set(id, { range });
  }
  zoom(id: string, from: number, to: number): void {
    if (this.together()) this.clock.zoom(from, to);
    else this.set(id, { range: absoluteRange(Math.round(from), Math.round(to), this.clock.zone()) });
  }
  /** Puts a second side next to the first, with the same in it. */
  split(kind?: SourceKind): void {
    const [first, second] = this.panes();
    if (!second) this.panes.set([first, { ...first, id: 'right', ...(kind ? { kind, trace: null } : {}) }]);
  }
  /** Shows something on the other side, which is made when there is none. */
  beside(id: string, patch: Partial<Pane>): void {
    const own = this.panes().find((one) => one.id === id)!;
    const other = this.panes().find((one) => one.id !== id);
    if (other) this.set(other.id, patch);
    else this.panes.set([own, { ...FIRST, range: own.range, ...patch, id: 'right' }]);
  }
  close(id: string): void {
    const left = this.panes().filter((own) => own.id !== id);
    if (left.length && left.length < this.panes().length) this.panes.set(left.map((own) => ({ ...own, id: 'left', range: null })));
  }
  sync(on: boolean): void {
    this.panes.update((all) => all.map((own) => ({ ...own, range: on ? null : this.rangeOf(own) })));
  }

  /** Remembers what was asked, to ask it again later. */
  remember(kind: Asked['kind'], text: string): void {
    if (!text.trim()) return;
    this.asked.update((all) => [{ kind, text, at: Date.now(), starred: all.find((own) => own.text === text)?.starred ?? false }, ...all.filter((own) => own.text !== text)].slice(0, 40));
  }
  star(text: string): void {
    this.asked.update((all) => all.map((own) => (own.text === text ? { ...own, starred: !own.starred } : own)));
  }

  private show(panes: readonly Pane[]): void {
    this.desk.go({ page: 'explore' });
    if (this.desk.place().page === 'explore') this.panes.set(panes);
  }
  /** Takes what a panel asks along, with its variables filled in. */
  fromPanel(panel: Panel, values: Values): void {
    const own: Pane = { ...FIRST, id: 'left', kind: panel.kind === 'logs' ? 'logs' : 'metrics' };
    const filled = panel.queries.map((one) => ({ ...one, text: fillText(one.text, values), name: fill(one.name, values), hidden: false }));
    this.show([panel.kind === 'logs' ? { ...own, log: filled[0]?.text ?? FIRST.log } : { ...own, queries: filled.length ? filled : FIRST.queries }]);
  }
  /** What a service wrote around a moment. */
  showLog(at: number, service: string | null): void {
    const range = absoluteRange(at - 10 * MINUTE, Math.min(this.clock.now(), at + 10 * MINUTE), this.clock.zone());
    this.show([{ ...FIRST, id: 'left', kind: 'logs', log: service ? `{service="${service}"}` : '{level=~"warn|error"}' }]);
    if (this.desk.place().page === 'explore') this.clock.set(range);
  }
  /** A request, beside what is open already. */
  showTrace(trace: string): void {
    const here = this.desk.place().page === 'explore' ? this.panes() : [];
    const own: Pane = { ...FIRST, id: 'left', kind: 'traces', trace };
    if (!here.length) this.show([own]);
    else this.panes.set([here[0].kind === 'traces' && here.length === 1 ? { ...here[0], trace } : here[0], ...(here[0].kind === 'traces' && here.length === 1 ? [] : [{ ...own, id: 'right', range: here[0].range }])]);
  }
  /** Asks something in place of what a side asks now. */
  ask(kind: Asked['kind'], text: string, id = this.panes()[0].id): void {
    this.set(id, kind === 'logs' ? { kind, log: text } : { kind, queries: [query(text, '')] });
  }
}
/** Variables written out: in a pattern as `one|other`, and otherwise as they are. */
function fillText(text: string, values: Values): string {
  return text.replace(/(=~|!~)\s*"([^"]*)"/g, (_, op: string, value: string) => `${op}"${fill(value, values, true)}"`).replace(/"\$(\w+)"/g, (whole, name: string) => (values[name] ? `"${values[name].join('|')}"` : whole));
}
/** The first letter that no query has yet. */
export const freeId = (queries: readonly Query[]): string => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((own) => !queries.some(({ id }) => id === own)) ?? newId('query');
