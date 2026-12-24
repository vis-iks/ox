/** How a check is doing. */
export type CheckStatus = 'failed' | 'running' | 'queued' | 'passed' | 'skipped';

/** One thing that is checked: a test run, a scan, an import. */
export interface StatusCheck {
  readonly id: string;
  readonly name: string;
  readonly status: CheckStatus;
  /** A few words more ("3 of 214 tests failed"). */
  readonly detail?: string;
  /** How long it took, or has run so far. */
  readonly durationMs?: number | null;
  /** Where its output is. */
  readonly href?: string | null;
}

/** All checks in one state, with how many are in each. */
export interface ChecksSummary {
  readonly status: CheckStatus;
  readonly counts: Readonly<Record<CheckStatus, number>>;
}

const ORDER: readonly CheckStatus[] = ['failed', 'running', 'queued', 'passed', 'skipped'];

/** The state of the whole: the worst one there is, in the order failed, running, queued, passed, skipped. */
export function checksSummary(checks: readonly StatusCheck[]): ChecksSummary {
  const counts = Object.fromEntries(ORDER.map((status) => [status, checks.filter((check) => check.status === status).length])) as Record<CheckStatus, number>;
  return { status: ORDER.find((status) => counts[status] > 0) ?? 'queued', counts };
}

/** What needs someone first: failed, running, queued, passed, skipped; the given order within each. */
export function sortChecks(checks: readonly StatusCheck[]): readonly StatusCheck[] {
  return [...checks].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
}

/** `42 s`, `3 m 07 s`. */
export function checkDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} m ${String(seconds % 60).padStart(2, '0')} s`;
}
