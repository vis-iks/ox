import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { ChangedFiles } from './changed-files';
import { LOOK } from './look';
import { Face, Go, RunIcon } from './parts';
import { Repo } from './repo';
import { Runs, statusOf } from './runs';
import { TextView } from './text';
import { escapeHtml } from './text-tools';

/** One commit: what it says, and what it changed. */
@Component({
  selector: 'ox-code-host-commit',
  imports: [Button, ChangedFiles, Face, Go, OxTimeAgo, RunIcon, TextView],
  template: `
    @if (commit(); as commit) {
      <header class="box">
        <div class="top">
          <div class="line"><h2 class="grow">{{ commit.message }}</h2><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-code" label="Browse files" (onClick)="repo.go({ tab: 'code', ref: commit.sha })" /></div>
          @if (body()) { <ox-code-host-text class="muted" [html]="body()" /> }
        </div>
        <div class="line wrap small foot">
          <ox-code-host-face size="small" [id]="commit.author" /><span class="grow"><span class="strong">{{ repo.person(commit.author).name }}</span>&ngsp;<ox-time-ago class="muted" [at]="commit.at" /></span>
          @if (runs.of(commit.sha); as run) { <a class="link line" [oxGo]="{ tab: 'runs', run: run.id }"><ox-code-host-run-icon [status]="status(run)" /> Checks</a> }
          <span class="muted">Before it:
            @for (parent of commit.parents; track parent) { <a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: parent }"><code>{{ parent.slice(0, 7) }}</code></a>{{ $last ? '' : ' and ' }} } @empty { nothing }
          </span>
          <code class="muted">{{ commit.sha.slice(0, 12) }}</code>
        </div>
      </header>
      <ox-code-host-changed-files [files]="files()" [key]="commit.sha" />
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      header.box { display: block; }
      .top { display: grid; gap: 0.75rem; padding: 1.25rem; }
      .top .line { align-items: flex-start; }
      .foot { gap: 0.5rem 1rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--p-content-border-color); }
      @media (max-width: 40rem) { .top .line { flex-wrap: wrap; } .top h2 { flex-basis: 100%; } }
    `,
  ],
})
export class CommitPage {
  protected readonly repo = inject(Repo);
  protected readonly runs = inject(Runs);
  private readonly code = inject(Code);
  readonly sha = input.required<string>();
  protected readonly status = statusOf;
  protected readonly commit = computed(() => this.code.log().get(this.sha()));
  protected readonly files = computed(() => this.code.changes(this.commit()!));
  protected readonly body = computed(() => (this.commit()?.body ?? '').split('\n\n').filter(Boolean).map((part) => `<p>${escapeHtml(part).replaceAll('\n', '<br>')}</p>`).join(''));
}
