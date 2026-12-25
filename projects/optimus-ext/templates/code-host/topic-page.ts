import { Component, computed, inject, input } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { ChangedFiles } from './changed-files';
import { CommitList } from './commit-list';
import { LOOK } from './look';
import type { Change, Place, Topic } from './model';
import { Go, linkTo, stateOf } from './parts';
import { PullChecks } from './pull-checks';
import { PullMerge } from './pull-merge';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { ReviewButton } from './review-button';
import { Talk } from './talk';
import { copyText, count } from './text-tools';
import { TopicSide } from './topic-side';
import { Topics } from './topics';

/** One issue or pull request. A pull request also has its commits, checks and files. */
@Component({
  selector: 'ox-code-host-topic',
  imports: [Badge, Button, ChangedFiles, CommitList, Go, Menu, OxInlineEdit, OxTimeAgo, PullChecks, PullMerge, ReviewButton, TabsModule, Tag, Talk, TopicSide],
  template: `
    @if (topic(); as own) {
      @let look = state(own);
      <header>
        <div class="line top">
          <h2 class="grow"><ox-inline-edit ariaLabel="Title" [value]="own.title" (onCommit)="rename($event)" /></h2>
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-ellipsis-h" ariaLabel="More" (onClick)="menu.toggle($event)" />
          <p-menu #menu [popup]="true" appendTo="body" [model]="more()" />
        </div>
        <div class="line wrap small">
          <p-tag [severity]="look.severity" [icon]="look.icon" [value]="look.text" />
          <span class="muted">#{{ own.number }} by {{ repo.person(own.author).name }}, <ox-time-ago [at]="own.at" /></span>
          @if (own.change; as change) {
            <span class="muted">{{ words(comparison()!.commits.length, 'commit') }} from <a class="link" [oxGo]="{ tab: 'code', ref: change.from }"><code>{{ change.from }}</code></a> into <a class="link" [oxGo]="{ tab: 'code', ref: change.into }"><code>{{ change.into }}</code></a></span>
          }
          @if (own.locked) { <span class="muted"><i class="pi pi-lock" aria-hidden="true"></i> Locked</span> }
          @if (own.pinned) { <span class="muted"><i class="pi pi-thumbtack" aria-hidden="true"></i> Pinned</span> }
        </div>
      </header>
      @if (own.change) {
        <p-tabs [value]="section()" scrollable>
          <p-tablist>
            <p-tab value="talk" (click)="show()">Conversation</p-tab>
            <p-tab value="commits" (click)="show('commits')">Commits <p-badge severity="secondary" [value]="comparison()!.commits.length" /></p-tab>
            <p-tab value="checks" (click)="show('checks')">Checks <p-badge severity="secondary" [value]="checks().length" /></p-tab>
            <p-tab value="files" (click)="show('files')">Files changed <p-badge severity="secondary" [value]="comparison()!.files.length" /></p-tab>
          </p-tablist>
        </p-tabs>
      }
      @switch (section()) {
        @case ('commits') { <ox-code-host-commits [commits]="newest()" /> }
        @case ('checks') { <ox-code-host-pull-checks [topic]="own" /> }
        @case ('files') { <ox-code-host-changed-files [files]="comparison()!.files" [key]="'pull-' + own.number" [pull]="own">@if (own.state === 'open') { <ox-code-host-review [topic]="own" /> }</ox-code-host-changed-files> }
        @default {
          <div class="columns">
            @for (one of [own]; track one.number) {
              <ox-code-host-talk [topic]="own">@if (own.change) { <ox-code-host-merge class="merge" [topic]="own" /> }</ox-code-host-talk>
              <ox-code-host-side role="complementary" aria-label="Details" [topic]="own" />
            }
          </div>
        }
      }
    }
  `,
  styles: [
    LOOK,
    `
      h2 ::ng-deep .ox-inline-edit-text { overflow-wrap: anywhere; white-space: normal; }
      :host, header { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      header { gap: 0.5rem; }
      h2 { font-size: 1.5rem; }
      .top { align-items: flex-start; }
      header .wrap { gap: 0.5rem 0.75rem; }
      p-tabs { --p-tabs-tab-padding: 0.625rem 0.875rem; }
      p-tab { display: inline-flex; align-items: center; gap: 0.5rem; }
      .columns { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: 2rem; }
      .merge { margin-inline-start: 2.75rem; }
      @media (max-width: 60rem) { .columns { grid-template-columns: minmax(0, 1fr); } }
      @media (max-width: 40rem) { .merge { margin-inline-start: 0; } h2 { font-size: 1.25rem; } }
    `,
  ],
})
export class TopicPage {
  protected readonly repo = inject(Repo);
  private readonly topics = inject(Topics);
  private readonly pulls = inject(Pulls);
  readonly number = input.required<number>();
  protected readonly words = count;
  protected readonly state = stateOf;
  protected readonly topic = computed(() => this.topics.get(this.number()));
  private readonly pull = computed(() => (this.topic()?.change ? (this.topic() as Topic & { readonly change: Change }) : null));
  protected readonly section = computed(() => this.repo.place().view ?? 'talk');
  protected readonly comparison = computed(() => (this.pull() ? this.pulls.comparison(this.pull()!) : null));
  protected readonly newest = computed(() => [...this.comparison()!.commits].reverse());
  protected readonly checks = computed(() => (this.pull() ? this.pulls.checks(this.pull()!) : []));
  protected readonly more = computed(() => {
    const own = this.topic()!;
    return [
      { label: 'Copy link', icon: 'pi pi-link', command: async () => this.repo.say((await copyText(linkTo(this.repo, { tab: own.change ? 'pulls' : 'issues', topic: own.number }))) ? 'The link is copied' : 'Your browser does not let this page copy') },
      ...(own.change ? (own.state === 'open' ? [{ label: own.change.draft ? 'Ready for review' : 'Make it a draft again', icon: 'pi pi-file-edit', command: () => this.pulls.draft(own.number, !own.change!.draft) }] : []) : [{ label: own.pinned ? 'Unpin' : 'Pin', icon: 'pi pi-thumbtack', command: () => this.topics.pin(own.number) }]),
      { label: own.locked ? 'Unlock the talk' : 'Lock the talk', icon: own.locked ? 'pi pi-lock-open' : 'pi pi-lock', command: () => this.topics.lock(own.number) },
    ];
  });

  protected rename(title: unknown): void {
    if (typeof title === 'string') this.topics.rename(this.number(), title.trim());
  }
  protected show(view?: Place['view']): void {
    this.repo.go({ tab: 'pulls', topic: this.number(), view });
  }
}
