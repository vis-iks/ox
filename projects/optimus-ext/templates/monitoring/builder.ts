import { FUNCTIONS, type FunctionName, GROUPS, type GroupName, type Selector, type Tree, parse } from './language';
import { Mistake } from './lexer';
import { type Metric, labelNamesOf, metricOf } from './metrics';
import type { Matcher, UnitId } from './model';

/** A query as a form: a metric, which of it, and what is done with it, one after the other. */
export interface Build {
  readonly metric: string;
  readonly matchers: readonly Matcher[];
  /** Over a window: per second, the average… */
  readonly look: FunctionName | null;
  readonly window: string;
  readonly group: GroupName | null;
  readonly by: readonly string[];
  /** 0.95: how long all but the slowest five per cent take. Only for metrics that count in steps. */
  readonly quantile: number | null;
  readonly times: number | null;
  /** Below zero for the lowest few. */
  readonly top: number | null;
}
export const EMPTY: Build = { metric: '', matchers: [], look: null, window: '$__interval', group: null, by: [], quantile: null, times: null, top: null };

/** The usual way to look at a metric. */
export function startWith(metric: Metric): Build {
  const names = labelNamesOf(metric);
  const first = names.filter((own) => !['code', 'le', 'result', 'kind', 'direction'].includes(own)).slice(0, 1);
  if (names.includes('le')) return { ...EMPTY, metric: metric.name, look: 'rate', group: 'sum', by: first, quantile: 0.95 };
  return metric.kind === 'counter' ? { ...EMPTY, metric: metric.name, look: 'rate', group: 'sum', by: first } : { ...EMPTY, metric: metric.name };
}

export function toText({ metric, matchers, look, window, group, by, quantile, times, top }: Build): string {
  if (!metric) return '';
  let text = metric + (matchers.length ? `{${matchers.map(({ label, op, value }) => `${label}${op}"${value}"`).join(', ')}}` : '');
  if (look) text = `${look}(${text}[${window}])`;
  const labels = quantile !== null ? [...by.filter((own) => own !== 'le'), 'le'] : by;
  if (group) text = `${group}${labels.length ? ` by (${labels.join(', ')}) ` : ''}(${text})`;
  if (quantile !== null) text = `histogram_quantile(${quantile}, ${text})`;
  if (times !== null) text = `${text} * ${times}`;
  if (top !== null) text = `${top < 0 ? 'bottomk' : 'topk'}(${Math.abs(top)}, ${text})`;
  return text;
}

/** The form for a query that is already there, or `null` when it does more than the form can show. */
export function toBuild(text: string): Build | null {
  if (!text.trim()) return EMPTY;
  try {
    return read(parse(text));
  } catch (error) {
    if (error instanceof Mistake) return null;
    throw error;
  }
}
function read(whole: Tree): Build | null {
  let tree = whole;
  const own: { -readonly [K in keyof Build]: Build[K] } = { ...EMPTY };
  if (tree.kind === 'group' && (tree.name === 'topk' || tree.name === 'bottomk')) {
    if (tree.by.length || tree.without || tree.many?.kind !== 'number') return null;
    own.top = tree.many.value * (tree.name === 'topk' ? 1 : -1);
    tree = tree.of;
  }
  if (tree.kind === 'both' && tree.op === '*' && tree.right.kind === 'number') {
    own.times = tree.right.value;
    tree = tree.left;
  }
  if (tree.kind === 'call' && tree.name === 'histogram_quantile') {
    own.quantile = (tree.args[0] as { value: number }).value;
    tree = tree.args[1];
    if (tree.kind !== 'group' || !tree.by.includes('le')) return null;
  }
  if (tree.kind === 'group') {
    if (tree.without || tree.many || tree.name === 'topk' || tree.name === 'bottomk') return null;
    own.group = tree.name;
    own.by = own.quantile === null ? tree.by : tree.by.filter((label) => label !== 'le');
    tree = tree.of;
  }
  if (tree.kind === 'call') {
    if (tree.args.length !== 1 || (FUNCTIONS[tree.name].takes as readonly string[])[0] !== 'window') return null;
    own.look = tree.name;
    own.window = (tree.args[0] as Selector).window!;
    tree = tree.args[0];
  }
  if (tree.kind !== 'selector' || tree.offset || (tree.window && !own.look)) return null;
  return { ...own, metric: tree.metric, matchers: tree.matchers };
}

/** The unit that a query most likely gives, for where nobody chose one. */
export function unitOf(text: string): UnitId {
  const own = toBuild(text);
  const metric = metricOf(own?.metric ?? '');
  if (!own || !metric || own.times !== null) return 'short';
  if (own.look !== 'rate' || own.quantile !== null) return own.group === 'count' ? 'plain' : labelNamesOf(metric).includes('le') && own.quantile !== null ? 'seconds' : metric.unit;
  return metric.unit === 'bytes' ? 'bytesRate' : 'perSecond';
}

const LOOKS: Partial<Record<FunctionName, (window: string) => string>> = {
  rate: () => 'per second',
  increase: (window) => `how many in ${window}`,
  avg_over_time: (window) => `the average of ${window}`,
  min_over_time: (window) => `the lowest of ${window}`,
  max_over_time: (window) => `the highest of ${window}`,
};
/** What the query gives, in two sentences. */
export function inWords({ metric, matchers, look, window, group, by, quantile, times, top }: Build, help: string): string {
  if (!metric) return '';
  const which = matchers.map(({ label, op, value }) => `${label} ${{ '=': 'is', '!=': 'is not', '=~': 'is one of', '!~': 'is none of' }[op]} ${value.split('|').join(', ')}`).join(' and ');
  const length = window === '$__range' ? 'all that is on screen' : window === '$__interval' ? 'each step' : window;
  const steps = [
    look ? LOOKS[look]!(length) : '',
    quantile !== null ? `the value that ${Math.round(quantile * 1000) / 10}% stay under` : group ? GROUPS[group].toLowerCase() : '',
    by.length ? `for each ${by.join(' and ')}` : '',
    times !== null ? `times ${times}` : '',
    top !== null ? `only the ${top < 0 ? 'lowest' : 'highest'} ${Math.abs(top)}` : '',
  ].filter(Boolean);
  const said = steps.join(', ');
  return `${help}${which ? `, where ${which}` : ''}.${said ? ` ${said[0].toUpperCase()}${said.slice(1)}.` : ''}`;
}
