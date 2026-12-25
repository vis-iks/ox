import { Component, ElementRef, afterRenderEffect, inject, viewChild } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { Code } from './code-host/code';
import { CodePage } from './code-host/code-page';
import { Filters } from './code-host/filters';
import { Head } from './code-host/head';
import { InsightsPage } from './code-host/insights-page';
import { JumpPalette } from './code-host/jump';
import { Jump } from './code-host/jump-state';
import { LabelsPage } from './code-host/labels-page';
import { MilestonesPage } from './code-host/milestones-page';
import { NewIssue } from './code-host/new-issue';
import { NewPull } from './code-host/new-pull';
import { Pulls } from './code-host/pulls';
import { Repo } from './code-host/repo';
import { Runs } from './code-host/runs';
import { RunsPage } from './code-host/runs-page';
import { SettingsPage } from './code-host/settings-page';
import { TopicList } from './code-host/topic-list';
import { TopicPage } from './code-host/topic-page';
import { Topics } from './code-host/topics';

/**
 * A place for code, as GitHub and GitLab are, with everything working: browse and edit files, branches
 * and releases; write, label and close issues; compare, review and merge pull requests; run the checks
 * and read their logs. This file only puts the pages together. What they show and change is in the
 * stores (`repo`, `code`, `topics`, `pulls` and `runs`): put your API there, and `Repo.place` in your
 * router.
 */
@Component({
  selector: 'ox-code-host-page',
  imports: [CodePage, Head, InsightsPage, JumpPalette, LabelsPage, MilestonesPage, NewIssue, NewPull, OxEmptyState, OxSnackbar, RunsPage, SettingsPage, TopicList, TopicPage],
  providers: [Code, Filters, Jump, Pulls, Repo, Runs, Topics],
  template: `
    @if (repo.deleted()) {
      <ox-empty-state class="gone" icon="pi pi-trash" title="The repository is deleted" text="In this example you can bring it back." actionLabel="Bring it back" (onAction)="repo.deleted.set(false); repo.go({ tab: 'code' })" />
    } @else {
      <ox-code-host-head role="banner" />
      <main #main tabindex="-1">
        @let place = repo.place();
        <div class="page">
          @switch (place.tab) {
            @case ('code') { <ox-code-host-code /> }
            @case ('runs') { <ox-code-host-runs /> }
            @case ('insights') { <ox-code-host-insights /> }
            @case ('settings') { <ox-code-host-settings /> }
            @default {
              @if (place.topic) { <ox-code-host-topic [number]="place.topic" /> }
              @else if (place.view === 'labels') { <ox-code-host-labels /> }
              @else if (place.view === 'milestones') { <ox-code-host-milestones /> }
              @else if (place.view === 'new' && place.tab === 'pulls') { <ox-code-host-new-pull /> }
              @else if (place.view === 'new') { <ox-code-host-new-issue /> }
              @else { @for (list of [{ tab: place.tab }]; track list.tab) { <ox-code-host-list /> } }
            }
          }
        </div>
      </main>
      <ox-code-host-jump />
    }
    <ox-snackbar [(message)]="repo.message" />
  `,
  styles: `
    :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: clip; }
    main { position: relative; flex: 1; min-height: 0; overflow: auto; outline: none; }
    .page { box-sizing: border-box; max-width: 84rem; margin: 0 auto; padding: 1.5rem; }
    .gone { margin: auto; }
    @media (max-width: 40rem) { .page { padding: 1rem; } }
  `,
})
export class CodeHostPage {
  readonly repo = inject(Repo);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');

  constructor() {
    // Another page starts at the top, and the keyboard goes on from there when what had the focus is gone.
    let before = '';
    afterRenderEffect(() => {
      const { lines: _, job: __, ...place } = this.repo.place();
      const now = JSON.stringify(place);
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }
}
