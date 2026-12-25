import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxDiff, splitLines } from 'optimus-ext/diff';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { Editor } from './editor';
import { LOOK } from './look';
import type { Thread } from './model';
import { Face } from './parts';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { TextView } from './text';
import { Topics } from './topics';

/** A talk under a line: answers, a suggestion to take over, and done when it is resolved. */
@Component({
  selector: 'ox-code-host-thread',
  imports: [Button, Editor, Face, OxDiff, OxTimeAgo, Tag, TextView],
  template: `
    @let own = thread();
    <section class="box" [attr.aria-label]="'Talk on line ' + own.line + ' of ' + own.path">
      @if (own.resolved || own.pending) {
        <header [class.closed]="folded()">
          @if (own.pending) { <p-tag severity="warn" value="In your review" /><span class="grow muted small">Others see it when you send your review.</span> } @else {
            <span class="grow muted small"><i class="pi pi-check good" aria-hidden="true"></i> {{ own.applied ? 'Taken over and resolved' : 'Resolved' }}, {{ own.remarks.length === 1 ? '1 comment' : own.remarks.length + ' comments' }}</span>
            <p-button size="small" severity="secondary" [text]="true" [label]="folded() ? 'Show' : 'Hide'" (onClick)="folded.set(!folded())" />
          }
        </header>
      }
      @if (!folded()) {
        <ul>
          @for (remark of own.remarks; track remark.id) {
            <li>
              <ox-code-host-face size="small" [id]="remark.author" />
              <div class="stack tight">
                <span class="small"><span class="strong">{{ repo.person(remark.author).name }}</span>&ngsp;<ox-time-ago class="muted" [at]="remark.at" /></span>
                <ox-code-host-text [html]="remark.html" />
                @if (remark.suggestion !== undefined) {
                  <div class="box">
                    <header><span class="grow small strong">Suggested change</span>
                      @if (own.applied) { <span class="muted small">Taken over</span> } @else if (open()) { <p-button size="small" severity="secondary" [outlined]="true" label="Take over" [loading]="busy()" (onClick)="apply()" /> }
                    </header>
                    <ox-diff flush [showBar]="false" [oldText]="own.applied ? '' : line()" [newText]="remark.suggestion" ariaLabel="Suggested change" />
                  </div>
                }
              </div>
            </li>
          }
        </ul>
        @if (open()) {
          <footer>
            @if (answering()) {
              <ox-code-host-editor low closable focused send="Answer" label="Your answer" placeholder="Write an answer" [key]="'thread-' + own.id" (sent)="answer($event)" (left)="answering.set(false)" />
            } @else {
              <div class="line">
                @if (own.pending) {
                  <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="pulls.discard(number(), own.id)" />
                } @else {
                  <p-button size="small" severity="secondary" [text]="true" icon="pi pi-reply" label="Answer" (onClick)="answering.set(true)" />
                  <p-button size="small" severity="secondary" [text]="true" [icon]="own.resolved ? 'pi pi-undo' : 'pi pi-check'" [label]="own.resolved ? 'Open again' : 'Resolve'" (onClick)="pulls.resolve(number(), own.id, !own.resolved)" />
                }
              </div>
            }
          </footer>
        }
      }
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: block; min-width: 0; }
      .box { background: var(--p-content-background); }
      ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding: 1rem; }
      li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.625rem; }
      footer { padding: 0.375rem 0.5rem; border-top: 1px solid var(--p-content-border-color); }
      footer ox-code-host-editor { padding: 0.375rem 0.5rem; }
      .box .box > header, .box > header { min-height: 2.5rem; }
      header.closed { border-bottom: 0; }
    `,
  ],
})
export class ThreadView {
  protected readonly repo = inject(Repo);
  protected readonly pulls = inject(Pulls);
  private readonly topics = inject(Topics);
  private readonly code = inject(Code);
  readonly number = input.required<number>();
  readonly thread = input.required<Thread>();
  protected readonly folded = linkedSignal(() => this.thread().resolved);
  protected readonly answering = linkedSignal<string, boolean>({ source: () => this.thread().id, computation: (id) => this.repo.drafts.has(`thread-${id}`) });
  protected readonly busy = signal(false);
  private readonly topic = computed(() => this.topics.get(this.number())!);
  protected readonly open = computed(() => this.topic().state === 'open' && !this.topic().locked);
  protected readonly line = computed(() => splitLines(this.code.filesOf(this.topic().change!.from).get(this.thread().path) ?? '')[this.thread().line - 1] ?? '');

  protected answer(html: string): void {
    this.pulls.reply(this.number(), this.thread().id, html);
    this.answering.set(false);
  }
  protected async apply(): Promise<void> {
    this.busy.set(true);
    await this.repo.wait();
    this.busy.set(false);
    this.pulls.apply(this.number(), this.thread().id);
    this.repo.say('The suggestion is in the branch, the checks run again');
  }
}
