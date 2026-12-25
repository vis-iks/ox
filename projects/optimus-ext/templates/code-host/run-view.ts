import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { JobLog } from './job-log';
import { LOOK } from './look';
import type { Run } from './model';
import { Face, Go, RunIcon, runLook } from './parts';
import { Repo } from './repo';
import { Runs, isBusy, statusOf } from './runs';
import { took } from './text-tools';

/** One run: how it went, its jobs, and the log of the open one. */
@Component({
  selector: 'ox-code-host-run',
  imports: [Button, Face, Go, JobLog, OX_ROW_LIST_IMPORTS, OxTimeAgo, RunIcon],
  template: `
    @let own = run();
    <div class="line wrap facts small muted">
      <span class="line"><ox-code-host-face size="small" [id]="own.author" />{{ repo.person(own.author).name }}</span>
      <ox-time-ago [at]="own.at" />
      <a class="link" [oxGo]="{ tab: 'code', ref: own.branch }"><i class="pi pi-share-alt" aria-hidden="true"></i> {{ own.branch }}</a>
      <a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: own.sha }"><code>{{ own.sha.slice(0, 7) }}</code></a>
      <span>{{ look().text }}{{ total() ? (busy() ? ', ' : ' in ') + took(total()) : '' }}</span>
      @if (own.attempt > 1) { <span>Attempt {{ own.attempt }}</span> }
      <span class="grow"></span>
      @if (busy()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-ban" label="Cancel" (onClick)="runs.cancel(own.id)" /> }
      @else {
        @if (status() === 'failed') { <p-button size="small" icon="pi pi-refresh" label="Run failed jobs again" (onClick)="runs.rerun(own.id, true)" /> }
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-refresh" label="Run all again" (onClick)="runs.rerun(own.id)" />
      }
    </div>
    <div class="columns">
      <nav class="stack tight" aria-label="Jobs">
        <ul oxRowList>@for (item of own.jobs; track item.id) { <li><button type="button" oxRow dense [name]="item.name" [selected]="item.id === opened().id" (click)="jobChange.emit(item.id)"><ox-code-host-run-icon oxRowStart [status]="item.status" />@if (item.durationMs) { <span class="muted small">{{ took(item.durationMs) }}</span> }</button></li> }</ul>
      </nav>
      <ox-code-host-log class="log" [run]="own" [job]="opened()" />
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .facts { gap: 0.5rem 1rem; }
      nav { --p-oxrowlist-name-font-weight: 400; --p-oxrowlist-row-font-size: 0.875rem; --p-oxrowlist-row-dense-padding: 0.4375rem 0.875rem; }
      .columns { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 1.5rem; }
      @media (max-width: 56rem) { .columns { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class RunView {
  protected readonly repo = inject(Repo);
  protected readonly runs = inject(Runs);
  readonly run = input.required<Run>();
  readonly job = input<string | undefined>();
  readonly jobChange = output<string>();
  protected readonly took = took;
  protected readonly status = computed(() => statusOf(this.run()));
  protected readonly look = computed(() => runLook(this.status()));
  protected readonly busy = computed(() => isBusy(this.run()));
  protected readonly total = computed(() => Math.max(0, ...this.run().jobs.map((job) => job.durationMs ?? 0)));
  /** The one you picked, or the one that needs you. */
  protected readonly opened = computed(() => {
    const { jobs } = this.run();
    return jobs.find(({ id }) => id === this.job()) ?? jobs.find(({ status }) => status === 'failed') ?? jobs.find(({ status }) => status === 'running') ?? jobs[0];
  });
}
