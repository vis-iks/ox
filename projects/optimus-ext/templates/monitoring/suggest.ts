import { FUNCTIONS, GROUPS, LOG_LABELS } from './language';
import { type Token, tokens } from './lexer';
import { METRICS, labelNamesOf, labelValuesOf, metricOf } from './metrics';
import { MACHINE_NAMES, SERVICES } from './story';

/** Something that can go where the cursor is. */
export interface Suggestion {
  readonly text: string;
  readonly detail: string;
  /** What is typed in its place, and where the cursor goes after it, counted from the end. */
  readonly put: string;
  readonly back: number;
}
export interface Suggestions {
  /** The part of the text that is replaced. */
  readonly from: number;
  readonly to: number;
  readonly items: readonly Suggestion[];
}
const NOTHING: Suggestions = { from: 0, to: 0, items: [] };
const LOG_VALUES: Readonly<Record<string, readonly string[]>> = { service: SERVICES, machine: MACHINE_NAMES, level: ['error', 'warn', 'info', 'debug'] };

/** Where the cursor is: in the labels of which metric, and after what. */
function around(all: readonly Token[], cursor: number): { readonly metric: string | null; readonly before: readonly Token[]; readonly inside: '{' | '[' | '(' | null } {
  const before = all.filter(({ kind, to }) => kind !== 'end' && to <= cursor);
  let depth = 0;
  for (let at = before.length - 1; at >= 0; at--) {
    const { kind, text } = before[at];
    if (kind !== 'mark') continue;
    if ('}])'.includes(text)) depth++;
    else if ('{[('.includes(text) && depth-- === 0) return { before, inside: text as '{', metric: before[at - 1]?.kind === 'name' ? before[at - 1].text : null };
  }
  return { before, inside: null, metric: null };
}

/** What can be typed next. `kind` is a query over numbers, or one to the log. */
export function suggest(text: string, cursor: number, kind: 'metrics' | 'logs', variables: readonly string[] = []): Suggestions {
  const all = tokens(text, true);
  const here = all.find(({ kind: own, from, to }) => own !== 'end' && own !== 'mark' && from < cursor && to >= cursor);
  const { before, inside, metric } = around(all, here ? here.from : cursor);
  const typed = here ? text.slice(here.kind === 'string' ? here.from + 1 : here.from, cursor).toLowerCase() : '';
  const range = here ? { from: here.kind === 'string' ? here.from + 1 : here.from, to: here.kind === 'string' && text[here.to - 1] === text[here.from] && here.to > here.from + 1 ? here.to - 1 : here.to } : { from: cursor, to: cursor };
  const give = (items: readonly Suggestion[]): Suggestions => {
    const fitting = items.filter((own) => own.text.toLowerCase().includes(typed) && own.text.toLowerCase() !== typed);
    return fitting.length ? { ...range, items: fitting.sort((a, b) => Number(!a.text.toLowerCase().startsWith(typed)) - Number(!b.text.toLowerCase().startsWith(typed))).slice(0, 12) } : NOTHING;
  };
  if (inside === '{') {
    const own = kind === 'logs' ? null : metricOf(metric ?? '');
    const names = own ? labelNamesOf(own) : LOG_LABELS;
    const last = before.at(-1);
    if (here?.kind === 'string') {
      const label = before.at(-2)?.text ?? '';
      const values = own ? labelValuesOf(own, label) : (LOG_VALUES[label] ?? []);
      return give([...values.map((value) => ({ text: value, detail: '', put: value, back: 0 })), ...(variables.includes(label) ? [{ text: `$${label}`, detail: 'What is picked at the top', put: `$${label}`, back: 0 }] : [])]);
    }
    if (last?.kind === 'mark' && ['=', '!=', '=~', '!~'].includes(last.text)) {
      const values = own ? labelValuesOf(own, before.at(-2)?.text ?? '') : (LOG_VALUES[before.at(-2)?.text ?? ''] ?? []);
      return give(values.map((value) => ({ text: value, detail: '', put: `"${value}"`, back: 0 })));
    }
    if (last && (last.text === '{' || last.text === ',')) return give(names.map((name) => ({ text: name, detail: 'Label', put: `${name}=""`, back: 1 })));
    return NOTHING;
  }
  if (inside === '[') return give(['$__interval', '1m', '5m', '15m', '1h', '1d', '$__range'].map((length) => ({ text: length, detail: length === '$__interval' ? 'Fits the zoom' : length === '$__range' ? 'All that is on screen' : '', put: length, back: 0 })));
  if (inside === '(' && ['by', 'without'].includes(metric ?? '')) return give([...new Set(METRICS.flatMap(labelNamesOf))].map((name) => ({ text: name, detail: 'Label', put: name, back: 0 })));
  if (kind === 'logs' || (here && here.kind !== 'name') || (!here && before.at(-1) && before.at(-1)!.kind !== 'mark') || [')', '}', ']'].includes(before.at(-1)?.text ?? '')) return NOTHING;
  return give([
    ...METRICS.map(({ name, help }) => ({ text: name, detail: help, put: name, back: 0 })),
    ...Object.entries(FUNCTIONS).map(([name, { help, takes }]) => ({ text: name, detail: help, put: `${name}(${(takes as readonly string[])[0] === 'window' ? '[$__interval]' : ''})`, back: (takes as readonly string[])[0] === 'window' ? 14 : 1 })),
    ...Object.entries(GROUPS).map(([name, help]) => ({ text: name, detail: help, put: name.endsWith('k') ? `${name}(5, )` : `${name}()`, back: 1 })),
  ]);
}
