import { type Token, lengthOf, mistake, tokens } from './lexer';
import { labelNamesOf, metricOf, METRICS } from './metrics';
import type { Match, Matcher } from './model';

/**
 * The language of the queries: the part of PromQL that dashboards are made of. A selector with labels, a window
 * after it, functions, sums by label, and arithmetic. The parser gives a tree, or a `Mistake` that says where.
 */
interface Place {
  readonly from: number;
  readonly to: number;
}
export interface Selector extends Place {
  readonly kind: 'selector';
  readonly metric: string;
  readonly matchers: readonly Matcher[];
  /** `[5m]`, or the name of a variable. */
  readonly window: string | null;
  /** `offset 1d`: the same, so much earlier. */
  readonly offset: string | null;
}
export interface Call extends Place {
  readonly kind: 'call';
  readonly name: FunctionName;
  readonly args: readonly Tree[];
}
export interface Group extends Place {
  readonly kind: 'group';
  readonly name: GroupName;
  /** How many, for `topk`. */
  readonly many: Tree | null;
  readonly by: readonly string[];
  readonly without: boolean;
  readonly of: Tree;
}
export interface Both extends Place {
  readonly kind: 'both';
  readonly op: string;
  readonly left: Tree;
  readonly right: Tree;
}
export interface Fixed extends Place {
  readonly kind: 'number';
  readonly value: number;
}
export interface Minus extends Place {
  readonly kind: 'minus';
  readonly of: Tree;
}
export type Tree = Selector | Call | Group | Both | Fixed | Minus;

/** What goes in each function: `window` is a selector with `[5m]`, `lines` anything that gives lines. */
export const FUNCTIONS = {
  rate: { takes: ['window'], help: 'How much a counter goes up in a second' },
  increase: { takes: ['window'], help: 'How much a counter went up in the window' },
  avg_over_time: { takes: ['window'], help: 'The average over the window' },
  min_over_time: { takes: ['window'], help: 'The lowest in the window' },
  max_over_time: { takes: ['window'], help: 'The highest in the window' },
  histogram_quantile: { takes: ['number', 'lines'], help: 'Below which value so many of the requests stay' },
  abs: { takes: ['lines'], help: 'Without the minus' },
  ceil: { takes: ['lines'], help: 'Rounded up' },
  floor: { takes: ['lines'], help: 'Rounded down' },
  round: { takes: ['lines'], help: 'Rounded' },
  clamp_min: { takes: ['lines', 'number'], help: 'Never lower than this' },
  clamp_max: { takes: ['lines', 'number'], help: 'Never higher than this' },
} as const satisfies Readonly<Record<string, { readonly takes: readonly ('window' | 'lines' | 'number')[]; readonly help: string }>>;
export type FunctionName = keyof typeof FUNCTIONS;
export const GROUPS = { sum: 'All of them together', avg: 'The average of them', min: 'The lowest of them', max: 'The highest of them', count: 'How many there are', topk: 'The highest few', bottomk: 'The lowest few' } as const;
export type GroupName = keyof typeof GROUPS;
const isFunction = (name: string): name is FunctionName => Object.hasOwn(FUNCTIONS, name);
const isGroup = (name: string): name is GroupName => Object.hasOwn(GROUPS, name);

/** The one of these that looks most like it, if any does. */
export function closest(name: string, all: readonly string[]): string | null {
  const steps = (a: string, b: string): number => {
    let row = Array.from({ length: b.length + 1 }, (_, at) => at);
    for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(next[j - 1] + 1, up + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i], []);
    return row[b.length];
  };
  const low = name.toLowerCase();
  const [best] = all.map((own) => ({ own, far: own.startsWith(low) && low.length > 3 ? 1 : steps(low, own.toLowerCase()) })).sort((a, b) => a.far - b.far);
  return best && best.far <= Math.max(2, name.length / 3) ? best.own : null;
}

const POWER: Readonly<Record<string, number>> = { '==': 1, '!=': 1, '>': 1, '<': 1, '>=': 1, '<=': 1, '+': 2, '-': 2, '*': 3, '/': 3, '%': 3, '^': 4 };

class Parser {
  private at = 0;
  private readonly all: readonly Token[];
  constructor(text: string) {
    this.all = tokens(text);
  }

  whole(): Tree {
    if (this.done) throw mistake('There is no query yet', this.now, 'Begin with the name of a metric.');
    const tree = this.expression(0);
    if (this.done) return tree;
    if (this.now.text === ')' || this.now.text === '}' || this.now.text === ']') throw mistake(`This ${this.now.text} closes nothing`, this.now, 'Take it away, or open it earlier.');
    if (['and', 'or', 'unless'].includes(this.now.text)) throw mistake(`“${this.now.text}” is not something it can do`, this.now, 'Put the two in queries of their own.');
    throw mistake(`Something is missing before “${this.now.text}”`, this.now, 'Two parts need +, −, *, / or a comparison between them.');
  }

  private get now(): Token {
    return this.all[this.at];
  }
  private get done(): boolean {
    return this.now.kind === 'end';
  }
  private is(...marks: readonly string[]): boolean {
    return this.now.kind === 'mark' && marks.includes(this.now.text);
  }
  private take(): Token {
    return this.all[this.at === this.all.length - 1 ? this.at : this.at++];
  }
  private close(mark: string, opened: Token): Token {
    if (this.is(mark)) return this.take();
    throw mistake(this.now.kind === 'end' ? `The ${opened.text} here is never closed` : `Here should be a ${mark}`, this.now.kind === 'end' ? opened : this.now, `Put a ${mark} ${this.now.kind === 'end' ? 'at the end' : `before “${this.now.text}”`}.`);
  }

  private expression(least: number): Tree {
    let left = this.single();
    while (this.now.kind === 'mark' && (POWER[this.now.text] ?? 0) > least) {
      const op = this.take();
      if (this.done) throw mistake(`Nothing comes after “${op.text}”`, op);
      const right = this.expression(op.text === '^' ? POWER[op.text] - 1 : POWER[op.text]);
      left = { kind: 'both', op: op.text, left, right, from: left.from, to: right.to };
    }
    return left;
  }

  private single(): Tree {
    const token = this.take();
    if (token.kind === 'number') return { kind: 'number', value: Number(token.text), from: token.from, to: token.to };
    if (token.kind === 'mark' && token.text === '-') {
      const of = this.expression(3);
      return { kind: 'minus', of, from: token.from, to: of.to };
    }
    if (token.kind === 'mark' && token.text === '(') {
      const inside = this.expression(0);
      return { ...inside, from: token.from, to: this.close(')', token).to };
    }
    if (token.kind === 'mark' && token.text === '{') throw mistake('The name of the metric is missing', token, 'Put it before the {, such as http_requests_total{…}.');
    if (token.kind === 'length') throw mistake(`${token.text} is a length of time`, token, `As a window it goes between brackets, after a metric: [${token.text}].`);
    if (token.kind === 'string') throw mistake('A text on its own means nothing here', token, 'It belongs to a label, such as service="web".');
    if (token.kind === 'variable') throw mistake('A variable can stand for the value of a label or for a window', token, `Such as service=~"${token.text}".`);
    if (token.kind !== 'name') throw mistake(token.kind === 'end' ? 'The query stops too early' : `“${token.text}” cannot stand here`, token, 'Here should be a metric, a function or a number.');
    if (isGroup(token.text) && (this.is('(') || ['by', 'without'].includes(this.now.text))) return this.group(token, token.text);
    if (this.is('(')) return this.call(token);
    return this.selector(token);
  }

  private group(token: Token, name: GroupName): Tree {
    let labels = this.labels();
    const open = this.take();
    if (open.text !== '(') throw mistake(`After ${name} comes a (`, open);
    const first = this.expression(0);
    let many: Tree | null = null;
    let of = first;
    if (name === 'topk' || name === 'bottomk') {
      if (!this.is(',')) throw mistake(`${name} wants to know how many`, first, `Such as ${name}(5, …).`);
      this.take();
      many = first;
      of = this.expression(0);
    }
    const end = this.close(')', open);
    labels ??= this.labels();
    return { kind: 'group', name, many, by: labels?.names ?? [], without: labels?.without ?? false, of, from: token.from, to: labels ? Math.max(end.to, labels.to) : end.to };
  }
  private labels(): { readonly names: readonly string[]; readonly without: boolean; readonly to: number } | null {
    if (this.now.kind !== 'name' || !['by', 'without'].includes(this.now.text)) return null;
    const word = this.take();
    const open = this.take();
    if (open.text !== '(') throw mistake(`After “${word.text}” come the labels between ( and )`, open, `Such as ${word.text} (service).`);
    const names: string[] = [];
    while (!this.is(')')) {
      const name = this.take();
      if (name.kind !== 'name') throw mistake(name.kind === 'end' ? 'The ( here is never closed' : `“${name.text}” is not the name of a label`, name.kind === 'end' ? open : name);
      names.push(name.text);
      if (this.is(',')) this.take();
    }
    return { names, without: word.text === 'without', to: this.take().to };
  }

  private call(token: Token): Tree {
    if (!isFunction(token.text)) {
      const near = closest(token.text, [...Object.keys(FUNCTIONS), ...Object.keys(GROUPS)]);
      throw mistake(`There is no function called ${token.text}`, token, near ? `Did you mean ${near}?` : `There are ${Object.keys(FUNCTIONS).slice(0, 3).join(', ')} and more.`);
    }
    const { takes } = FUNCTIONS[token.text];
    const open = this.take();
    const args: Tree[] = [];
    while (!this.is(')')) {
      if (this.now.kind === 'end') this.close(')', open);
      args.push(this.expression(0));
      if (this.is(',')) this.take();
      else break;
    }
    const end = this.close(')', open);
    if (args.length !== takes.length) throw mistake(`${token.text} takes ${takes.length === 1 ? 'one thing' : `${takes.length} things`}, and here ${args.length === 1 ? 'is one' : args.length ? `are ${args.length}` : 'is nothing'}`, { from: token.from, to: end.to }, token.text === 'histogram_quantile' ? 'Such as histogram_quantile(0.95, sum by (le) (rate(…))).' : undefined);
    args.forEach((arg, at) => {
      if (takes[at] === 'number' && arg.kind !== 'number') throw mistake(`Here ${token.text} wants a number`, arg);
      if (takes[at] === 'window' && arg.kind !== 'selector') throw mistake(`${token.text} works on a metric, not on what was worked out from it`, arg, 'Put it inside: sum(rate(…)), not rate(sum(…)).');
      if (takes[at] === 'window' && !(arg as Selector).window) throw mistake(`${token.text} needs a window`, arg, 'Put how far to look back after the metric, such as [5m].');
      if (takes[at] === 'lines' && arg.kind === 'selector' && arg.window) throw mistake(`${token.text} does not take a window`, arg, 'Take the [ ] away.');
    });
    return { kind: 'call', name: token.text, args, from: token.from, to: end.to };
  }

  private selector(token: Token): Tree {
    const metric = metricOf(token.text);
    if (!metric) {
      const near = closest(token.text, METRICS.map(({ name }) => name));
      const call = closest(token.text, [...Object.keys(FUNCTIONS), ...Object.keys(GROUPS)]);
      throw mistake(`There is no metric called ${token.text}`, token, near ? `Did you mean ${near}?` : call ? `Did you mean ${call}( … )?` : 'The builder has a list of them.');
    }
    let matchers: readonly Matcher[] = [];
    let to = token.to;
    if (this.is('{')) ({ matchers, to } = this.matchers(labelNamesOf(metric), token.text));
    let window: string | null = null;
    if (this.is('[')) {
      const open = this.take();
      const length = this.take();
      if (length.kind !== 'length' && length.kind !== 'variable') throw mistake('This is not a length of time', length.kind === 'end' ? open : length, 'Write it as 30s, 5m, 1h or $__interval.');
      window = length.text;
      to = this.close(']', open).to;
    }
    let offset: string | null = null;
    if (this.now.kind === 'name' && this.now.text === 'offset') {
      const word = this.take();
      const length = this.take();
      if (length.kind !== 'length') throw mistake('After “offset” comes how much earlier', length.kind === 'end' ? word : length, 'Such as offset 1d.');
      offset = length.text;
      to = length.to;
    }
    return { kind: 'selector', metric: token.text, matchers, window, offset, from: token.from, to };
  }

  /** What is between { and }. */
  matchers(known: readonly string[], metric: string): { readonly matchers: readonly Matcher[]; readonly to: number } {
    const open = this.take();
    const all: Matcher[] = [];
    while (!this.is('}')) {
      const label = this.take();
      if (label.kind === 'end') throw mistake('The { here is never closed', open, 'Put a } after the labels.');
      if (label.kind !== 'name') throw mistake(`“${label.text}” is not the name of a label`, label);
      if (!known.includes(label.text)) throw mistake(`${metric} has no label called ${label.text}`, label, `It has ${known.join(', ')}.`);
      const op = this.take();
      if (!['=', '!=', '=~', '!~'].includes(op.text)) throw mistake(`After ${label.text} comes =, !=, =~ or !~`, op.kind === 'end' ? label : op);
      const value = this.take();
      if (value.kind !== 'string') throw mistake(`The value of ${label.text} goes between quotes`, value.kind === 'end' ? op : value, `Such as ${label.text}${op.text}"${value.kind === 'name' || value.kind === 'number' ? value.text : '…'}".`);
      if (op.text.endsWith('~') && !value.text.includes('$') && !patternOf(value.text)) throw mistake('This pattern cannot be read', value, 'A | between two words means one or the other: web|search.');
      all.push({ label: label.text, op: op.text as Match, value: value.text });
      if (this.is(',')) this.take();
      else if (!this.is('}')) throw mistake(this.now.kind === 'end' ? 'The { here is never closed' : 'Here should be a comma or a }', this.now.kind === 'end' ? open : this.now, this.now.kind === 'end' ? 'Put a } after the labels.' : undefined);
    }
    return { matchers: all, to: this.take().to };
  }

  /** `{service="web"} |= "text"`: which lines of the log, with what in them. */
  log(known: readonly string[]): LogQuery {
    if (!this.is('{')) throw mistake('A question to the log begins with {', this.now, 'Such as {service="payments"}.');
    const { matchers } = this.matchers(known, 'The log');
    const words: { has: boolean; text: string }[] = [];
    while (this.now.kind !== 'end') {
      const pipe = this.take();
      const string = this.take();
      if (!['|=', '!='].includes(pipe.text) || string.kind !== 'string') throw mistake('After the labels comes |= or != with a text', { from: pipe.from, to: string.to }, 'Such as {service="payments"} |= "timeout".');
      words.push({ has: pipe.text === '|=', text: string.text });
    }
    return { matchers, words };
  }
}

export interface LogQuery {
  readonly matchers: readonly Matcher[];
  readonly words: readonly { readonly has: boolean; readonly text: string }[];
}

const patterns = new Map<string, RegExp | null>();
/** A pattern that has to fit the whole value. */
export function patternOf(text: string): RegExp | null {
  if (!patterns.has(text)) {
    try {
      patterns.set(text, new RegExp(`^(?:${text})$`));
    } catch {
      patterns.set(text, null);
    }
  }
  return patterns.get(text)!;
}

/** Reads a query. Throws a `Mistake` when it cannot. */
export const parse = (text: string): Tree => new Parser(text).whole();
export const LOG_LABELS: readonly string[] = ['service', 'machine', 'level'];
export const parseLog = (text: string): LogQuery => new Parser(text).log(LOG_LABELS);
export { lengthOf };
