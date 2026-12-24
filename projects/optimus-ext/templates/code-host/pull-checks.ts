import { Component, computed, inject, input } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import type { Change, Topic } from './model';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { RunView } from './run-view';
import { Runs } from './runs';

/** The checks of a pull request: the last run on its branch. */
@Component({
  selector: 'ox-code-host-pull-checks',
  imports: [OxEmptyState, RunView],
  template: `
    @if (run(); as run) { <ox-code-host-run [run]="run" [job]="repo.place().job" (jobChange)="repo.go({ tab: 'pulls', topic: topic().number, view: 'checks', job: $event })" /> }
    @else { <ox-empty-state icon="pi pi-play-circle" title="No checks ran here" text="They start by themselves when somebody pushes." [showActionButton]="topic().state === 'open'" actionLabel="Run the checks" (onAction)="start()" /> }
  `,
  styles: `:host { display: block; min-width: 0; }`,
})
export class PullChecks {
  protected readonly repo = inject(Repo);
  private readonly pulls = inject(Pulls);
  private readonly runs = inject(Runs);
  readonly topic = input.required<Topic>();
  private readonly pull = computed(() => this.topic() as Topic & { readonly change: Change });
  protected readonly run = computed(() => this.pulls.run(this.pull()));
  protected start(): void {
    this.runs.start('Checks', 'pull request', this.pull().change.from, this.pulls.head(this.pull()), this.topic().title);
  }
}
