import type { Deal, Stage } from './model';
import { DAY, monthOf, sum } from './words';

/** What the numbers of the reports are made of: plain functions over the deals. */
export interface Step {
  readonly id: string;
  readonly name: string;
  readonly count: number;
  readonly value: number;
  /** Of the deals that came this far, how many in a hundred went on. */
  readonly on: number | null;
}
const share = (part: number, all: number): number | null => (all ? Math.round((part / all) * 100) : null);

/** How many deals came at least as far as each stage. One that was won went through all of them. */
export function funnel(deals: readonly Deal[], stages: readonly Stage[]): readonly Step[] {
  const open = stages.filter(({ end }) => !end);
  const won = stages.find(({ end }) => end === 'won');
  const place = (deal: Deal): number => (deal.stage === won?.id ? open.length : open.findIndex(({ id }) => id === deal.reached));
  const steps = [...open, ...(won ? [won] : [])].map(({ id, name }, at) => {
    const own = deals.filter((deal) => place(deal) >= at);
    return { id, name, count: own.length, value: sum(own.map(({ value }) => value)) };
  });
  return steps.map((step, at) => ({ ...step, on: at < steps.length - 1 ? share(steps[at + 1].count, step.count) : null }));
}
/** Of the deals that ended, how many in a hundred were won. */
export function winRate(ended: readonly Deal[], won: (deal: Deal) => boolean): number | null {
  return share(ended.filter(won).length, ended.length);
}
/** How many days it takes from the first word to the signature; the middle one, as a few slow ones say little. */
export function daysToWin(won: readonly Deal[]): number | null {
  const days = won.map(({ made, closed }) => Math.round((Date.parse(closed!) - Date.parse(made)) / DAY)).sort((a, b) => a - b);
  return days.length ? days[Math.floor(days.length / 2)] : null;
}
/** The value per month, for these months. */
export function perMonth(won: readonly Deal[], months: readonly string[]): readonly number[] {
  return months.map((month) => sum(won.filter(({ closed }) => monthOf(closed!) === month).map(({ value }) => value)));
}
/** How often each value is there, the most first. */
export function tally(values: readonly string[]): readonly { readonly name: string; readonly count: number }[] {
  const names = [...new Set(values)];
  return names.map((name) => ({ name, count: values.filter((own) => own === name).length })).sort((a, b) => b.count - a.count);
}
