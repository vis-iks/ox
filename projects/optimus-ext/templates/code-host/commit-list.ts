import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { LOOK } from './look';
import type { Commit } from './model';
import { Face, Go, RunIcon } from './parts';
import { Repo } from './repo';
import { Runs, statusOf } from './runs';
import { copyText, dayOf } from './text-tools';

/** Commits under the day they were made. */
@Component({
  selector: 'ox-code-host-commits',
  imports: [Button, Face, Go, OxTimeAgo, RunIcon],
  template: `
    @for (day of days(); track day.name) {
      <section>
        <h3 class="muted small">{{ day.name }}</h3>
        <ul class="box rows">
          @for (commit of day.commits; track commit.sha) {
            <li>
              <ox-code-host-face [id]="commit.author" />
              <span class="grow">
                <a class="link strong title" [oxGo]="{ tab: 'code', view: 'commit', sha: commit.sha }">{{ commit.message }}</a>
                <span class="muted small line"><span class="cut">{{ repo.person(commit.author).name }}</span><ox-time-ago [at]="commit.at" />
                  @if (runs.of(commit.sha); as run) { <a class="link state" [oxGo]="{ tab: 'runs', run: run.id }"><ox-code-host-run-icon [status]="status(run)" /></a> }
                </span>
              </span>
              <a class="link small" [oxGo]="{ tab: 'code', view: 'commit', sha: commit.sha }"><code>{{ commit.sha.slice(0, 7) }}</code></a>
              <span class="line buttons">
                <p-button size="small" severity="secondary" [text]="true" icon="pi pi-copy" [ariaLabel]="'Copy the number of ' + commit.message" title="Copy the whole number" (onClick)="copy(commit.sha)" />
                <p-button size="small" severity="secondary" [text]="true" icon="pi pi-code" [ariaLabel]="'All files at ' + commit.message" title="All files at this moment" (onClick)="repo.go({ tab: 'code', ref: commit.sha })" />
              </span>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
      .title { overflow-wrap: anywhere; }
      .state { display: inline-flex; }
      .buttons { gap: 0; }
      @media (max-width: 40rem) { .buttons { display: none; } }
    `,
  ],
})
export class CommitList {
  protected readonly repo = inject(Repo);
  protected readonly runs = inject(Runs);
  readonly commits = input.required<readonly Commit[]>();
  protected readonly status = statusOf;
  protected readonly days = computed(() => {
    const names = [...new Set(this.commits().map((commit) => dayOf(commit.at)))];
    return names.map((name) => ({ name, commits: this.commits().filter((commit) => dayOf(commit.at) === name) }));
  });
  protected async copy(sha: string): Promise<void> {
    this.repo.say((await copyText(sha)) ? 'The number is copied' : 'Your browser does not let this page copy');
  }
}
