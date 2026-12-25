import type { Alert, AlertState, Answer, Labels, Route, Rule, Silence, Span, Stretch, Trouble } from './model';
import { DAY, MINUTE } from './noise';
import { fits } from './reckon';
import { format } from './units';

/** How rules are watched: whether a value is over its limit, for how long, and who has to know. */
export const STATES: Readonly<Record<AlertState, { readonly name: string; readonly icon: string; readonly severity: 'danger' | 'warn' | 'success' | 'secondary' }>> = {
  firing: { name: 'Going off', icon: 'pi pi-bell', severity: 'danger' },
  waiting: { name: 'About to', icon: 'pi pi-hourglass', severity: 'warn' },
  fine: { name: 'Fine', icon: 'pi pi-check', severity: 'success' },
  empty: { name: 'No numbers', icon: 'pi pi-question', severity: 'secondary' },
};
/** How far back a rule looks to know since when something is wrong, and how often. */
export const WATCHED = DAY;
const STEP = 4 * MINUTE;
export const watchSpan = (now: number): Span => ({ from: now - WATCHED, to: now, step: STEP });

const isOver = ({ condition, limit, upper }: Pick<Rule, 'condition' | 'limit' | 'upper'>, value: number): boolean => (condition === 'above' ? value > limit : condition === 'below' ? value < limit : value < limit || value > upper);
/** The condition as a sentence: `above 5% for 2 min`. */
export function conditionOf({ condition, limit, upper, unit, hold }: Rule): string {
  const over = condition === 'outside' ? `not between ${format(limit, unit)} and ${format(upper, unit)}` : `${condition} ${format(limit, unit)}`;
  return `${over}${hold ? ` for ${hold} min` : ''}`;
}

/** Cuts a line into stretches of one state. Something counts only when it lasts as long as the rule says. */
export function stretchesOf(times: readonly number[], values: readonly (number | null)[], rule: Pick<Rule, 'condition' | 'limit' | 'upper' | 'hold'>, until: number): readonly Stretch[] {
  const all: { state: AlertState; from: number; to: number }[] = [];
  let over: number | null = null;
  values.forEach((value, at) => {
    const time = times[at];
    const wrong = value !== null && isOver(rule, value);
    over = wrong ? (over ?? time) : null;
    const state: AlertState = value === null ? 'empty' : !wrong ? 'fine' : time - over! >= rule.hold * MINUTE ? 'firing' : 'waiting';
    const last = all.at(-1);
    if (last?.state === state) last.to = times[at + 1] ?? until;
    else all.push({ state, from: time, to: times[at + 1] ?? until });
  });
  return all;
}
/** Fills in `{{value}}` and the labels. */
const summaryOf = (rule: Pick<Rule, 'summary' | 'unit'>, labels: Labels, value: number | null): string => rule.summary.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => (name === 'value' ? format(value, rule.unit) : (labels[name] ?? '?')));

export interface Watched {
  readonly alerts: readonly Omit<Alert, 'silence'>[];
  readonly trouble: Trouble | null;
}
/** What a rule sees, one alert for each line. */
export function watch(rule: Rule, { times, series, troubles }: Answer, span: Span): Watched {
  return {
    trouble: troubles[0] ?? null,
    alerts: series.map(({ id, labels: own, values }) => {
      const stretches = stretchesOf(times, values, rule, span.to);
      const labels = { alert: rule.name, severity: rule.severity, ...rule.labels, ...own };
      const { state, from } = stretches.at(-1) ?? { state: 'empty' as const, from: span.from };
      const value = values.at(-1) ?? null;
      return { id: `${rule.id} ${id}`, rule, labels, name: Object.values(own).join(' '), state, since: from, older: stretches.length < 2, value, summary: summaryOf(rule, labels, value), stretches };
    }),
  };
}

export const isOn = ({ from, to }: Silence, now: number): boolean => Date.parse(from) <= now && now < Date.parse(to);
export const silenceFor = (labels: Labels, silences: readonly Silence[], now: number): Silence | undefined => silences.find((own) => isOn(own, now) && own.matchers.length > 0 && fits(labels, own.matchers));
/** The routes that an alert takes: the first that fits, and more only when that one says to go on. */
export function routesFor(labels: Labels, routes: readonly Route[]): readonly Route[] {
  const all: Route[] = [];
  for (const own of routes) {
    if (!fits(labels, own.matchers)) continue;
    all.push(own);
    if (!own.goesOn) break;
  }
  return all;
}
/** How often a line went off in a stretch of time. */
export const timesOff = (stretches: readonly Stretch[]): number => stretches.filter(({ state }) => state === 'firing').length;
