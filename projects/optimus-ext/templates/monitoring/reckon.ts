import type { Both, Call, Group, Selector, Tree } from './language';
import { patternOf } from './language';
import { lengthOf, lengthText, mistake } from './lexer';
import { type Measured, counted, metricOf } from './metrics';
import type { Labels, Matcher, Span } from './model';
import { MINUTE } from './noise';

/** The values that `$service` and the like stand for now. */
export type Values = Readonly<Record<string, readonly string[]>>;
/** A line while it is worked out: labels and a value for each moment. */
export interface Row {
  readonly labels: Labels;
  readonly values: readonly (number | null)[];
}
export type Result = number | readonly Row[];

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Puts the values of variables in a text. In a pattern several values become `one|other`. */
export function fill(text: string, values: Values, pattern = false): string {
  return text.replace(/\$(?:\{(\w+)\}|(\w+))/g, (whole, long: string | undefined, short: string | undefined) => {
    const own = values[(long ?? short)!];
    return own ? own.map((value) => (pattern ? escaped(value) : value)).join('|') : whole;
  });
}
/** Whether something with these labels is meant. */
export function fits(labels: Labels, matchers: readonly Matcher[], values: Values = {}): boolean {
  return matchers.every(({ label, op, value }) => {
    const own = labels[label] ?? '';
    if (op === '=' || op === '!=') return (own === fill(value, values)) === (op === '=');
    return (patternOf(fill(value, values, true))?.test(own) ?? false) === (op === '=~');
  });
}
export const keyOf = (labels: Labels): string => Object.keys(labels).sort().map((name) => `${name}="${labels[name]}"`).join(',');

/** The moments of a span. They lie on round times, so a line keeps its shape while time goes on. */
export function momentsOf({ from, to, step }: Span): readonly number[] {
  const first = Math.ceil(from / step) * step;
  return Array.from({ length: Math.max(0, Math.floor((to - first) / step) + 1) }, (_, at) => first + at * step);
}
const STEPS: readonly number[] = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10_800, 21_600, 43_200, 86_400].map((seconds) => seconds * 1000);
/** A round step that gives at most so many moments. */
export const stepFor = (length: number, most: number): number => STEPS.find((step) => length / step <= most) ?? STEPS.at(-1)!;
/** The window that suits a step: never shorter than a minute, or a line shows only noise. */
const windowFor = (step: number): number => Math.max(MINUTE, step);

class Reckoner {
  private readonly times: readonly number[];
  constructor(private readonly span: Span, private readonly values: Values) {
    this.times = momentsOf(span);
  }

  of(tree: Tree): Result {
    switch (tree.kind) {
      case 'number': return tree.value;
      case 'minus': return this.each(this.of(tree.of), (value) => -value);
      case 'selector': return this.selected(tree);
      case 'call': return this.called(tree);
      case 'group': return this.grouped(tree);
      case 'both': return this.both(tree);
    }
  }

  private found({ metric, matchers }: Selector): readonly Measured[] {
    return metricOf(metric)!.all.filter(({ labels }) => fits(labels, matchers, this.values));
  }
  private earlier({ offset }: Selector): number {
    return offset ? lengthOf(offset)! : 0;
  }
  /** The length of `[5m]` or `[$__interval]`. */
  private window(selector: Selector): number {
    const text = fill(selector.window!, { ...this.values, __interval: [lengthText(windowFor(this.span.step))], __range: [lengthText(Math.max(MINUTE, Math.round((this.span.to - this.span.from) / 1000) * 1000))] });
    const length = lengthOf(text);
    if (!length) throw mistake(`${selector.window} is not a length of time`, selector, 'Use 5m, $__interval or $__range.');
    return length;
  }

  private selected(selector: Selector): Result {
    if (selector.window) throw mistake('A window needs a function around it', selector, 'Such as rate(…[5m]).');
    const metric = metricOf(selector.metric)!;
    const back = this.earlier(selector);
    return this.found(selector).map((own) => ({ labels: own.labels, values: this.times.map((time) => (metric.kind === 'counter' ? counted(metric.name, own, time - back) : own.at(time - back, this.span.step))) }));
  }

  private called({ name, args }: Call): Result {
    if (name === 'histogram_quantile') return this.quantile((args[0] as { value: number }).value, args[1]);
    if (name === 'abs' || name === 'ceil' || name === 'floor' || name === 'round') return this.each(this.of(args[0]), Math[name]);
    if (name === 'clamp_min' || name === 'clamp_max') {
      const edge = (args[1] as { value: number }).value;
      return this.each(this.of(args[0]), (value) => (name === 'clamp_min' ? Math.max(value, edge) : Math.min(value, edge)));
    }
    const selector = args[0] as Selector;
    const { kind } = metricOf(selector.metric)!;
    if ((name === 'rate' || name === 'increase') && kind === 'gauge') throw mistake(`${selector.metric} goes up and down, so ${name} says nothing about it`, selector, 'Take avg_over_time, or no function at all.');
    if (name.endsWith('_over_time') && kind === 'counter') throw mistake(`${selector.metric} only goes up`, selector, 'Take rate or increase.');
    const window = this.window(selector);
    const back = this.earlier(selector);
    // A few looks inside the window, more when it is long.
    const looks = Math.min(name === 'increase' ? 96 : 12, Math.max(1, Math.ceil(window / (2 * MINUTE))));
    const part = window / looks;
    return this.found(selector).map((own) => ({
      labels: own.labels,
      values: this.times.map((time) => {
        const seen = Array.from({ length: looks }, (_, at) => own.at(time - back - (at + 0.5) * part, part));
        if (name === 'min_over_time') return Math.min(...seen);
        if (name === 'max_over_time') return Math.max(...seen);
        const mean = seen.reduce((sum, value) => sum + value, 0) / looks;
        return name === 'increase' ? mean * (window / 1000) : mean;
      }),
    }));
  }

  /** The value below which a share of the requests stays, from how many there are in each step. */
  private quantile(share: number, tree: Tree): Result {
    const rows = this.of(tree);
    if (typeof rows === 'number' || !rows.length) return [];
    if (!rows.every(({ labels }) => labels['le'])) throw mistake('histogram_quantile needs the label le', tree, 'Keep it in the sum: sum by (le) (…).');
    const sets = new Map<string, { labels: Labels; steps: { most: number; values: readonly (number | null)[] }[] }>();
    for (const { labels, values } of rows) {
      const { le, ...rest } = labels;
      const key = keyOf(rest);
      if (!sets.has(key)) sets.set(key, { labels: rest, steps: [] });
      sets.get(key)!.steps.push({ most: le === '+Inf' ? Infinity : Number(le), values });
    }
    return [...sets.values()].map(({ labels, steps }) => {
      steps.sort((a, b) => a.most - b.most);
      return {
        labels,
        values: this.times.map((_, at) => {
          const all = steps.at(-1)!.values[at] ?? 0;
          if (!all) return null;
          const found = steps.findIndex(({ values }) => (values[at] ?? 0) >= share * all);
          const { most, values } = steps[found];
          const low = found ? steps[found - 1].most : 0;
          if (most === Infinity) return low;
          const before = found ? (steps[found - 1].values[at] ?? 0) : 0;
          return low + (most - low) * ((share * all - before) / Math.max(1e-12, (values[at] ?? 0) - before));
        }),
      };
    });
  }

  private grouped({ name, many, by, without, of }: Group): Result {
    const rows = this.of(of);
    if (typeof rows === 'number') throw mistake(`${name} works on lines, and this is one number`, of);
    const sets = new Map<string, { labels: Labels; rows: Row[] }>();
    for (const row of rows) {
      const labels = Object.fromEntries(Object.entries(row.labels).filter(([label]) => by.includes(label) !== without));
      const key = keyOf(labels);
      if (!sets.has(key)) sets.set(key, { labels, rows: [] });
      sets.get(key)!.rows.push(row);
    }
    if (many) {
      // Which ones are the highest is decided over the whole span: otherwise lines come and go halfway.
      const mean = ({ values }: Row): number => values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
      const most = Math.max(0, Math.floor(many.kind === 'number' ? many.value : 0));
      return [...sets.values()].flatMap((set) => set.rows.sort((a, b) => (name === 'topk' ? mean(b) - mean(a) : mean(a) - mean(b))).slice(0, most));
    }
    return [...sets.values()].map((set) => ({
      labels: set.labels,
      values: this.times.map((_, at) => {
        const own = set.rows.map(({ values }) => values[at]).filter((value) => value !== null);
        if (!own.length) return null;
        if (name === 'count') return own.length;
        if (name === 'min') return Math.min(...own);
        if (name === 'max') return Math.max(...own);
        const sum = own.reduce((all, value) => all + value, 0);
        return name === 'avg' ? sum / own.length : sum;
      }),
    }));
  }

  private both({ op, left, right, from, to }: Both): Result {
    const [a, b] = [this.of(left), this.of(right)];
    if (typeof a === 'number' && typeof b === 'number') return work(op, a, b) ?? 0;
    const compares = ['>', '<', '>=', '<=', '==', '!='].includes(op);
    const one = (x: number | null, y: number | null): number | null => (x === null || y === null ? null : work(op, x, y));
    if (typeof b === 'number') return this.kept((a as readonly Row[]).map(({ labels, values }) => ({ labels, values: values.map((value) => one(value, b)) })), compares);
    if (typeof a === 'number') return this.kept(b.map(({ labels, values }) => ({ labels, values: values.map((value) => { const own = one(a, value); return compares && own !== null ? value : own; }) })), compares);
    const others = new Map(b.map((row) => [keyOf(row.labels), row]));
    const pairs = a.flatMap((row) => { const other = others.get(keyOf(row.labels)); return other ? [{ labels: row.labels, values: row.values.map((value, at) => one(value, other.values[at])) }] : []; });
    if (!pairs.length && a.length && b.length) {
      const names = (rows: readonly Row[]): string => Object.keys(rows[0].labels).join(' and ') || 'no labels';
      throw mistake(`Left there is ${names(a)}, right there is ${names(b)}: nothing goes together`, { from, to }, 'Sum both sides by the same labels first.');
    }
    return this.kept(pairs, compares);
  }
  /** After a comparison a line without anything left is gone. */
  private kept(rows: readonly Row[], compares: boolean): readonly Row[] {
    return compares ? rows.filter(({ values }) => values.some((value) => value !== null)) : rows;
  }
  private each(result: Result, change: (value: number) => number): Result {
    return typeof result === 'number' ? change(result) : result.map(({ labels, values }) => ({ labels, values: values.map((value) => (value === null ? null : change(value))) }));
  }
}

/** One step of arithmetic. A comparison keeps the left value, or gives nothing. */
function work(op: string, a: number, b: number): number | null {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b ? a / b : null;
    case '%': return b ? a % b : null;
    case '^': return a ** b;
    case '>': return a > b ? a : null;
    case '<': return a < b ? a : null;
    case '>=': return a >= b ? a : null;
    case '<=': return a <= b ? a : null;
    case '==': return a === b ? a : null;
    default: return a !== b ? a : null;
  }
}

/** Works a query out for a span of time. Throws a `Mistake` for what cannot be done. */
export function reckon(tree: Tree, span: Span, values: Values = {}): readonly Row[] {
  const reckoner = new Reckoner(span, values);
  const result = reckoner.of(tree);
  return typeof result === 'number' ? [{ labels: {}, values: momentsOf(span).map(() => result) }] : result;
}
