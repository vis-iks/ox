/** How bad a disruption is, in Optimus's severity names. */
export type DisruptionSeverity = 'info' | 'warn' | 'danger';

/** One disruption. */
export interface Disruption<T = unknown> {
  readonly id: string;
  /** Where it is: `Utrecht Centraal – Amersfoort Centraal`. */
  readonly title: string;
  /** What is the matter and what to do, in a few words. */
  readonly detail?: string | null;
  readonly severity: DisruptionSeverity;
  /** The address of its own page; the title is then a link. */
  readonly href?: string | null;
  /** Yours: comes back with the item in `onSelect` and the template. */
  readonly data?: T;
}

const RANK: Readonly<Record<DisruptionSeverity, number>> = { danger: 0, warn: 1, info: 2 };

/** The disruptions with the worst first; those that are as bad stay in the order they came in. */
export function sortDisruptions<T>(items: readonly Disruption<T>[]): readonly Disruption<T>[] {
  return [...items].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}

/** The worst severity among the disruptions; `info` when there are none. */
export function worstSeverity(items: readonly Pick<Disruption, 'severity'>[]): DisruptionSeverity {
  return items.reduce<DisruptionSeverity>((worst, item) => (RANK[item.severity] < RANK[worst] ? item.severity : worst), 'info');
}
