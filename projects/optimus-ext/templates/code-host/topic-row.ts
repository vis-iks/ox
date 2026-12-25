import { Component, computed, inject, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { checksSummary } from 'optimus-ext/status-checks';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { talkOf } from './filters';
import { LOOK } from './look';
import type { Change, Topic } from './model';
import { Go, LabelTag, RunIcon, StateIcon } from './parts';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { Topics } from './topics';

/** One issue or pull request in the list. */
@Component({
  selector: 'ox-code-host-row',
  imports: [Checkbox, FormsModule, Go, LabelTag, OxAvatarStack, OxTimeAgo, RunIcon, StateIcon],
  template: `
    @let own = topic();
    <p-checkbox [binary]="true" [ngModel]="picked()" [ariaLabel]="'Select #' + own.number" (ngModelChange)="picked.set($event)" />
    <ox-code-host-state [topic]="own" />
    <div class="grow">
      <div class="line wrap head">
        <a class="link strong title" [oxGo]="{ tab: own.change ? 'pulls' : 'issues', topic: own.number }">{{ own.title }}</a>
        @if (checks(); as status) { <a class="link state" [oxGo]="{ tab: 'pulls', topic: own.number, view: 'checks' }"><ox-code-host-run-icon [status]="status" /></a> }
        @for (id of own.labels; track id) { <button type="button" class="label" title="Show only this label" (click)="label.emit(id)"><ox-code-host-label [id]="id" /></button> }
      </div>
      <div class="muted small line wrap meta"><span>#{{ own.number }} by {{ repo.person(own.author).name }}, <ox-time-ago [at]="own.at" /></span>
        @if (review(); as review) { <span>{{ review }}</span> }
        @if (milestone(); as milestone) { <a class="link" [oxGo]="{ tab: own.change ? 'pulls' : 'issues', section: 'milestone:' + milestone.id }"><i class="pi pi-flag" aria-hidden="true"></i> {{ milestone.title }}</a> }
      </div>
    </div>
    <ox-avatar-stack class="faces" size="small" [max]="3" [people]="doing()" />
    <span class="muted small talk">@if (linked()) { <span [attr.title]="linked() + ' linked'"><i class="pi pi-link" aria-hidden="true"></i> {{ linked() }}</span> }</span>
    <span class="muted small talk">@if (talk()) { <span [attr.title]="talk() + ' comments'"><i class="pi pi-comment" aria-hidden="true"></i> {{ talk() }}</span> }</span>
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.75rem 1rem; }
      p-checkbox, ox-code-host-state { margin-top: 0.1875rem; }
      .head { gap: 0.25rem 0.5rem; }
      .title { overflow-wrap: anywhere; }
      .title:focus-visible { outline: 1px solid var(--p-focus-ring-color); outline-offset: 2px; }
      .meta { gap: 0.125rem 0.75rem; margin-top: 0.25rem; }
      .state { display: inline-flex; }
      .label { padding: 0; border: 0; border-radius: 1rem; background: none; font: inherit; cursor: pointer; }
      .talk { width: 2.25rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
      @media (max-width: 40rem) { .faces, .talk { display: none; } }
    `,
  ],
})
export class TopicRow {
  protected readonly repo = inject(Repo);
  private readonly topics = inject(Topics);
  private readonly pulls = inject(Pulls);
  readonly topic = input.required<Topic>();
  readonly picked = model(false);
  readonly label = output<string>();
  protected readonly doing = computed(() => this.topic().assignees.map((id) => this.repo.person(id)));
  protected readonly talk = computed(() => talkOf(this.topic()));
  protected readonly linked = computed(() => this.topics.linked(this.topic()).length);
  protected readonly milestone = computed(() => this.topics.milestones().find(({ id }) => id === this.topic().milestone));
  protected readonly checks = computed(() => {
    const topic = this.topic();
    const checks = topic.change && topic.state === 'open' ? this.pulls.checks(topic as Topic & { readonly change: Change }) : [];
    return checks.length ? checksSummary(checks).status : null;
  });
  protected readonly review = computed(() => {
    const { change, state } = this.topic();
    if (!change || state !== 'open') return '';
    const verdicts = Object.values(change.reviewers);
    return change.draft ? 'Draft' : verdicts.includes('changes') ? 'Changes asked' : verdicts.includes('approved') ? 'Approved' : 'Needs a review';
  });
}
