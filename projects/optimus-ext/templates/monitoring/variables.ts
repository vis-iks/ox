import { labelValuesOf, metricOf } from './metrics';
import type { Board, Variable } from './model';
import type { Values } from './reckon';

/** All values. */
export const ALL = '*';
/** What somebody can choose from. */
export function choicesOf({ kind, metric, from, list }: Variable): readonly string[] {
  if (kind === 'label') return metricOf(metric) ? labelValuesOf(metricOf(metric)!, from) : [];
  return kind === 'list' ? list : [];
}
/** What a variable stands for: all of them written out, and never nothing. */
function valuesOf(variable: Variable, picked: readonly string[] | undefined): readonly string[] {
  const own = picked?.length ? picked : variable.value;
  if (own.includes(ALL)) return choicesOf(variable);
  return own.length ? own : choicesOf(variable).slice(0, 1);
}
export const allValues = ({ variables }: Pick<Board, 'variables'>, picked: Values): Values => Object.fromEntries(variables.map((own) => [own.name, valuesOf(own, picked[own.name])]));

/** A title with its variables filled in: `Requests of web, search`. */
export function titled(title: string, values: Values): string {
  return title.replace(/\$(?:\{(\w+)\}|(\w+))/g, (whole, long: string | undefined, short: string | undefined) => {
    const own = values[(long ?? short)!];
    return !own ? whole : own.length > 3 ? `${own.length} of them` : own.join(', ');
  });
}
/** What is wrong with a variable, or `null`. */
export function troubleOf(own: Variable, others: readonly Variable[]): string | null {
  if (!/^[a-z]\w*$/i.test(own.name)) return own.name ? 'A name has only letters, digits and _' : 'It needs a name';
  if (others.some(({ name }) => name === own.name)) return `There is a $${own.name} already`;
  if (own.kind === 'label' && !choicesOf(own).length) return 'Choose a metric and one of its labels';
  return own.kind === 'list' && !own.list.length ? 'Type at least one value' : null;
}
