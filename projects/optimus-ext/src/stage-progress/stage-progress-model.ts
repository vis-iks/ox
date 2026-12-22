/** The model of `ox-stage-progress`: a pipeline's stages and where it stands. Pure, no Angular. */

export type StageStatus = 'pending' | 'running' | 'succeeded' | 'failed' | 'skipped';

export interface Stage {
  readonly id: string;
  readonly label: string;
  readonly status: StageStatus;
  readonly durationMs?: number | null;
  /** The attempt under way or last made (1-based); a retry shows when above 1. */
  readonly attempt?: number | null;
  readonly maxAttempts?: number | null;
  /** One line of what happened (`25 % of traffic`, an error). */
  readonly detail?: string | null;
}

export interface StageSummary {
  /** The stage that matters now: the running one, else the failed one, else the next pending, else the last. */
  readonly current: number;
  readonly done: number;
  readonly total: number;
  readonly outcome: 'running' | 'failed' | 'succeeded' | 'pending';
}

/** Where a list of stages stands: the stage that matters now, how many are done (succeeded or skipped), and the outcome. */
export function stageSummary(stages: readonly Stage[]): StageSummary {
  const total = stages.length;
  const done = stages.filter((s) => s.status === 'succeeded' || s.status === 'skipped').length;
  const running = stages.findIndex((s) => s.status === 'running');
  const failed = stages.findIndex((s) => s.status === 'failed');
  const pending = stages.findIndex((s) => s.status === 'pending');
  if (running >= 0) return { current: running, done, total, outcome: 'running' };
  if (failed >= 0) return { current: failed, done, total, outcome: 'failed' };
  if (pending >= 0) return { current: pending, done, total, outcome: done === 0 ? 'pending' : 'running' };
  return { current: Math.max(0, total - 1), done, total, outcome: total === 0 ? 'pending' : 'succeeded' };
}

/** `95_000` → `1m 35s`; `3_725_000` → `1h 02m`; under a second → `0.4s`. */
export function stageDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`;
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}
