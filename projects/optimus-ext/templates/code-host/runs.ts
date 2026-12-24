import { Injectable, inject, signal } from '@angular/core';
import { type StatusCheck, checksSummary } from 'optimus-ext/status-checks';
import { RUNS, WORKFLOWS, jobsOf } from './data-runs';
import type { Files } from './git';
import { ME, type Job, type Run, type RunCause, type RunStatus } from './model';
import { Repo } from './repo';

export const statusOf = (run: Run): RunStatus => checksSummary(run.jobs.map(({ id, name, status }) => ({ id, name, status }))).status;
export const isBusy = (run: Run): boolean => ['running', 'queued'].includes(statusOf(run));

/** Every time a workflow ran. Here a run takes a few seconds; put the events of your build server in its place. */
@Injectable()
export class Runs {
  private readonly repo = inject(Repo);
  readonly all = signal<readonly Run[]>(RUNS);
  /** The runs whose code has a mistake, and where it shows. */
  private readonly wrong = new Map<number, string>();

  get(id: number | undefined): Run | undefined {
    return this.all().find((run) => run.id === id);
  }
  /** The last run of the checks for a commit. */
  of(sha: string): Run | undefined {
    return this.all().find((run) => run.sha === sha && run.workflow === 'Checks');
  }
  checks(sha: string): readonly StatusCheck[] {
    return (this.of(sha)?.jobs ?? []).map(({ id, name, status, durationMs, detail }) => ({ id, name, status, detail, durationMs, href: `#${id}` }));
  }

  start(workflow: string, cause: RunCause, branch: string, sha: string, title: string, files?: Files, author = ME): number {
    const id = Math.max(...this.all().map((run) => run.id)) + 1;
    if (files && workflow === 'Checks' && !isWhole(files)) this.wrong.set(id, 'Types');
    this.all.update((all) => [{ id, workflow, cause, branch, sha, title, author, at: new Date().toISOString(), attempt: 1, jobs: jobsOf(workflow) }, ...all]);
    this.move(id);
    return id;
  }

  /** Runs it again, or only what failed. */
  rerun(id: number, onlyFailed = false): void {
    this.patch(id, (run) => {
      const fresh = jobsOf(run.workflow);
      return { ...run, attempt: run.attempt + 1, at: new Date().toISOString(), jobs: run.jobs.map((job, i) => (onlyFailed && job.status === 'passed' ? job : fresh[i])) };
    });
    this.move(id);
  }

  cancel(id: number): void {
    const stop = <T extends { readonly status: RunStatus }>(own: T): T => (own.status === 'running' || own.status === 'queued' ? { ...own, status: 'skipped' } : own);
    this.patch(id, (run) => ({ ...run, jobs: run.jobs.map((job) => (stop(job) === job ? job : { ...stop(job), detail: 'Cancelled', steps: job.steps.map(stop) })) }));
    this.repo.say('The run is cancelled');
  }

  /** One step further, twice a second, until every job is over. */
  private move(id: number): void {
    this.repo.later(450, () => {
      const run = this.get(id);
      if (!run || !isBusy(run)) return;
      const wrong = this.wrong.get(id);
      let free = 2 - run.jobs.filter((job) => job.status === 'running').length;
      this.patch(id, (own) => ({ ...own, jobs: own.jobs.map((job) => (job.status === 'running' ? advance(job, own.workflow, job.name === wrong) : job.status === 'queued' && free-- > 0 ? advance(job, own.workflow, false) : job)) }));
      const after = this.get(id)!;
      if (isBusy(after)) this.move(id);
      else if (statusOf(after) === 'failed') this.repo.notify('bo', 'times-circle', `${after.workflow} failed on ${after.branch}`, after.title, { tab: 'runs', run: id });
    });
  }

  private patch(id: number, change: (run: Run) => Run): void {
    this.all.update((all) => all.map((run) => (run.id === id ? change(run) : run)));
  }
}

/** The running step is done, the next one starts; after the last the job is done. */
function advance(job: Job, workflow: string, fails: boolean): Job {
  const plan = WORKFLOWS[workflow][job.name];
  const at = job.steps.findIndex((step) => step.status === 'running');
  const last = at === job.steps.length - 1;
  const steps = job.steps.map((step, i) => (i === at ? { ...step, status: last && fails ? ('failed' as const) : ('passed' as const), durationMs: plan[i][1] } : i === at + 1 ? { ...step, status: 'running' as const } : step));
  const durationMs = steps.reduce((sum, step) => sum + (step.durationMs ?? 0), 0);
  return { ...job, steps, durationMs, status: at >= 0 && last ? (fails ? 'failed' : 'passed') : 'running', detail: at >= 0 && last && fails ? '1 error' : undefined };
}

/** Whether every bracket that opens also closes: enough to let a mistake in the editor fail the checks. */
const isWhole = (files: Files): boolean => [...files].every(([path, text]) => !path.endsWith('.ts') || text.split('{').length === text.split('}').length);
