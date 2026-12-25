import { type Tree, closest, parse } from './language';
import { Mistake } from './lexer';
import { labelValuesOf, metricOf } from './metrics';
import type { Answer, Labels, Query, Series, Span } from './model';
import { type Values, fill, fits, keyOf, momentsOf, reckon } from './reckon';

/** What a line is called: what the query says, or its labels. */
export function nameOf(query: Pick<Query, 'name' | 'text'>, labels: Labels, values: Values = {}): string {
  if (query.name) return fill(query.name, values).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, label: string) => labels[label] ?? '').trim() || keyOf(labels) || query.text;
  const own = Object.values(labels);
  return own.length ? own.join(' ') : 'Value';
}

/** A value that is asked for and does not exist, with the one that was meant: the usual reason for an empty chart. */
function reasonOf(tree: Tree, values: Values): string | null {
  switch (tree.kind) {
    case 'number': return null;
    case 'minus': return reasonOf(tree.of, values);
    case 'both': return reasonOf(tree.left, values) ?? reasonOf(tree.right, values);
    case 'group': return reasonOf(tree.of, values);
    case 'call': return tree.args.map((arg) => reasonOf(arg, values)).find(Boolean) ?? null;
    case 'selector': {
      const metric = metricOf(tree.metric)!;
      for (const matcher of tree.matchers) {
        if (metric.all.some(({ labels }) => fits(labels, [matcher], values))) continue;
        const value = fill(matcher.value, values);
        const near = closest(value, labelValuesOf(metric, matcher.label));
        return `Nothing has ${matcher.label} ${matcher.op} “${value}”.${near ? ` Did you mean ${near}?` : ''}`;
      }
      return tree.matchers.length && !metric.all.some(({ labels }) => fits(labels, tree.matchers, values)) ? 'Nothing has all of these labels together.' : null;
    }
  }
}

/** The lines that a set of queries gives. A query with a mistake gives none, and says why. */
export function answer(queries: readonly Query[], span: Span, values: Values = {}): Answer {
  const series: Series[] = [];
  const troubles: Answer['troubles'][number][] = [];
  for (const query of queries) {
    if (query.hidden) continue;
    try {
      const tree = parse(query.text);
      const rows = reckon(tree, span, values);
      for (const { labels, values: own } of rows) series.push({ id: `${query.id} ${keyOf(labels)}`, query: query.id, name: nameOf(query, labels, values), labels, values: own });
      if (!rows.length) {
        const reason = reasonOf(tree, values);
        if (reason) troubles.push({ query: query.id, text: reason, from: 0, to: query.text.length });
      }
    } catch (error) {
      if (!(error instanceof Mistake)) throw error;
      troubles.push({ ...error.trouble, query: query.id });
    }
  }
  return { times: momentsOf(span), series, troubles };
}
