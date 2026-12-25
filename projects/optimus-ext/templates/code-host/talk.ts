import { Component, computed, inject, input, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { SplitButton } from '@openng/optimus-ui/splitbutton';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { CommentView } from './comment';
import { Editor } from './editor';
import { LOOK } from './look';
import { ME, type Topic } from './model';
import { Face, Go, linkTo } from './parts';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { TextView } from './text';
import { ThreadView } from './thread';
import { Topics } from './topics';

const VERDICTS = { approved: { icon: 'pi pi-check-circle good', text: 'approved this' }, changes: { icon: 'pi pi-exclamation-circle warn', text: 'asked for changes' }, comment: { icon: 'pi pi-eye muted', text: 'reviewed this' }, waiting: { icon: 'pi pi-clock muted', text: '' } } as const;

/** Everything that was said and done, the open talks in the files, and a field to answer. */
@Component({
  selector: 'ox-code-host-talk',
  imports: [Button, CommentView, Editor, Face, Go, OxTimeAgo, SplitButton, TextView, ThreadView],
  template: `
    @let own = topic();
    <ox-code-host-comment first [key]="own.number + '-0'" verb="opened this" [author]="own.author" [at]="own.at" [html]="own.html" [reactions]="own.reactions ?? []" [edited]="!!own.edited" [locked]="!!own.locked" [link]="link()" (react)="topics.react(own.number, null, $event)" (changed)="topics.edit(own.number, null, $event)" (quote)="quote($event)" />
    <ol>
      @for (entry of own.entries; track entry.id) {
        <li>
          @if (entry.kind === 'comment') {
            <ox-code-host-comment [key]="entry.id" [author]="entry.author" [at]="entry.at" [html]="entry.html!" [reactions]="entry.reactions ?? []" [edited]="!!entry.edited" [locked]="!!own.locked" [link]="link() + '#' + entry.id" (react)="topics.react(own.number, entry.id, $event)" (changed)="topics.edit(own.number, entry.id, $event)" (quote)="quote($event)" (remove)="topics.remove(own.number, entry.id)" />
          } @else {
            <div class="event small">
              <i [class]="entry.kind === 'review' ? verdicts[entry.verdict!].icon : entry.icon + ' muted'" aria-hidden="true"></i>
              <ox-code-host-face size="small" [id]="entry.author" />
              <span class="grow words"><span class="strong">{{ repo.person(entry.author).name }}</span>&ngsp;@if (entry.kind === 'review') { <span>{{ verdicts[entry.verdict!].text }}</span> } @else { <ox-code-host-text class="flat" [html]="entry.text!" /> }<ox-time-ago class="muted" [at]="entry.at" />
                @if (entry.kind === 'review' && entry.html) { <ox-code-host-text class="judged" [html]="entry.html" /> }
              </span>
            </div>
          }
        </li>
      }
    </ol>
    @if (threads().length) {
      <section class="stack in" aria-label="Open talks in the files">
        <h3>Still open in the files</h3>
        @for (thread of threads(); track thread.id) {
          <div class="stack tight"><a class="link small muted" [oxGo]="{ tab: 'pulls', topic: own.number, view: 'files' }"><code>{{ thread.path }}</code>, line {{ thread.line }}</a><ox-code-host-thread [number]="own.number" [thread]="thread" /></div>
        }
      </section>
    }
    <ng-content />
    @if (own.locked) {
      <p class="muted small in line"><i class="pi pi-lock" aria-hidden="true"></i><span class="grow">This talk is locked.</span><p-button size="small" severity="secondary" [text]="true" label="Unlock" (onClick)="topics.lock(own.number)" /></p>
    } @else {
      <div class="answer">
        <ox-code-host-face class="face" [id]="me" />
        <ox-code-host-editor class="grow" send="Comment" placeholder="Write a comment, @ for a person and # for an issue" [key]="'talk-' + own.number" (sent)="say($event)">
          @if (own.state === 'open') {
            @if (own.change) { <p-button size="small" severity="secondary" [outlined]="true" [label]="written() ? 'Comment and close' : 'Close pull request'" (onClick)="close()" /> }
            @else { <p-splitbutton size="small" severity="secondary" [outlined]="true" appendTo="body" expandAriaLabel="Other ways to close" [label]="written() ? 'Comment and close' : 'Close as done'" [model]="ways" (onClick)="close()" /> }
          } @else if (own.state === 'closed') { <p-button size="small" severity="secondary" [outlined]="true" label="Open again" (onClick)="reopen()" /> }
        </ox-code-host-editor>
      </div>
    }
  `,
  styles: [
    LOOK,
    `
      :host, ol { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
      ol:empty { display: none; }
      .event { display: flex; align-items: flex-start; gap: 0.625rem; padding-inline-start: 3.25rem; line-height: 1.375rem; }
      .event > i { width: 1rem; line-height: 1.375rem; text-align: center; }
      .flat { display: inline; }
      .flat ::ng-deep ox-rich-text-view { display: inline; }
      .words { overflow-wrap: anywhere; }
      .words > ox-time-ago { margin-inline-start: 0.25em; }
      .judged { margin-top: 0.25rem; }
      .in, .answer { margin-inline-start: 2.75rem; }
      .answer { display: flex; gap: 0.75rem; margin-inline-start: 0; padding-top: 1.25rem; border-top: 1px solid var(--p-content-border-color); }
      @media (max-width: 40rem) { .face { display: none; } .event { padding-inline-start: 0; } .in { margin-inline-start: 0; } }
    `,
  ],
})
export class Talk {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  private readonly pulls = inject(Pulls);
  readonly topic = input.required<Topic>();
  protected readonly me = ME;
  protected readonly verdicts = VERDICTS;
  protected readonly link = computed(() => linkTo(this.repo, { tab: this.topic().change ? 'pulls' : 'issues', topic: this.topic().number }));
  protected readonly threads = computed(() => (this.topic().state === 'open' ? (this.topic().change?.threads ?? []) : []).filter((thread) => !thread.resolved && !thread.pending));
  private readonly editor = viewChild(Editor);
  /** Also true for a draft from last time. */
  protected readonly written = computed(() => this.editor()?.empty() === false);
  protected readonly ways = [{ label: 'Close as not planned', icon: 'pi pi-ban', command: () => this.close('not planned') }];

  protected quote(html: string): void {
    this.editor()?.quote(html);
  }
  protected say(html: string): void {
    this.topics.comment(this.topic().number, html);
  }
  /** What is written goes along. */
  private sayFirst(): void {
    const editor = this.editor();
    if (!editor || editor.empty()) return;
    this.say(editor.html());
    editor.clear();
  }
  protected close(reason: Topic['reason'] = 'done'): void {
    this.sayFirst();
    const { number, change } = this.topic();
    if (change) this.pulls.close(number);
    else this.topics.setState(number, 'closed', reason);
  }
  protected reopen(): void {
    this.sayFirst();
    const { number, change } = this.topic();
    if (change) this.pulls.reopen(number);
    else this.topics.setState(number, 'open');
  }
}
