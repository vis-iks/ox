import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { type DiffAnchor, type DiffMode, OxDiff, anchorKey } from 'optimus-ext/diff';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';

interface ChangedFile {
  readonly path: string;
  readonly oldText: string;
  readonly newText: string;
}
interface ReviewComment extends DiffAnchor {
  readonly path: string;
  readonly author: string;
  readonly text: string;
}

const FILES: readonly ChangedFile[] = [
  {
    path: 'server/config.yaml',
    oldText: 'server:\n  port: 8080\n  timeout: 30\n  retries: 3\nlogging:\n  level: info\n',
    newText: 'server:\n  port: 8081\n  timeout: 30\n  retries: 5\nlogging:\n  level: debug\n  format: json\n',
  },
  {
    path: 'server/health.ts',
    oldText: 'export function health() {\n  return { ok: true };\n}\n',
    newText: "export function health(since: number) {\n  const up = Date.now() - since;\n  return { ok: true, up };\n}\n",
  },
  { path: 'docs/ports.md', oldText: 'The server listens on port 8080.\n', newText: 'The server listens on port 8081.\nBehind the proxy it is always 443.\n' },
];

/**
 * A code review: the changed files at the side, each ticked off as it is read, and the open file's
 * changes with comments under their lines. Replace `FILES` and `COMMENTS` with your own data, and
 * save in `comment()`, `setViewed()` and `decide()`.
 */
@Component({
  selector: 'ox-code-review-page',
  imports: [Button, Checkbox, FormsModule, OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, OxDiff, Tag, Textarea],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .head, .file { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    h2, h3 { flex: 1 1 12rem; min-width: 0; margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
    h3 { font-family: monospace; font-size: 0.875rem; }
    .muted { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .progress { padding: 0.75rem 1rem 0.25rem; }
    .thread { display: grid; gap: 0.5rem; max-width: 44rem; margin: 0.5rem 1rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); font-family: var(--p-font-family, inherit); font-size: 0.875rem; white-space: normal; }
    .thread p { margin: 0; }
    .thread textarea { width: 100%; }
    .row { display: flex; gap: 0.5rem; justify-content: flex-end; }
    .viewed { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; }
  `,
  template: `
    <header class="head">
      <h2>Move the server to port 8081 <span class="muted">#128 by Ada</span></h2>
      @if (verdict(); as verdict) {
        <p-tag [value]="verdict === 'approved' ? 'Approved' : 'Changes asked'" [severity]="verdict === 'approved' ? 'success' : 'warn'" />
      }
      <p-button size="small" severity="secondary" [outlined]="true" label="Ask for changes" (onClick)="decide('changes')" />
      <p-button size="small" icon="pi pi-check" label="Approve" [disabled]="left() > 0" (onClick)="decide('approved')" />
    </header>
    <ox-page-layout narrow="one" [(view)]="view">
      <nav oxPageSide aria-label="Changed files">
        <p class="muted progress">{{ files.length - left() }} of {{ files.length }} files viewed</p>
        <ul oxRowList>
          @for (file of files; track file.path) {
            <li>
              <button type="button" oxRow [name]="file.path" [icon]="viewed().has(file.path) ? 'pi pi-check-circle' : 'pi pi-file'" [meta]="countText(file.path)" [selected]="file.path === open().path" (click)="show(file)"></button>
            </li>
          }
        </ul>
      </nav>
      <section oxPageMain flush [attr.aria-label]="open().path">
        <div class="file">
          <button type="button" oxPageBack aria-label="Back to the files"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
          <h3>{{ open().path }}</h3>
          <span class="viewed"><p-checkbox inputId="viewed" [binary]="true" [ngModel]="viewed().has(open().path)" (ngModelChange)="setViewed($event)" /><label for="viewed">Viewed</label></span>
        </div>
        <ox-diff commentable flush [oldText]="open().oldText" [newText]="open().newText" [(mode)]="mode" [annotated]="anchors()" [ariaLabel]="'Changes to ' + open().path" (onLineComment)="start($event)">
          <ng-template #lineAfter let-anchor>
            <div class="thread">
              @for (comment of commentsAt(anchor); track $index) {
                <p><strong>{{ comment.author }}</strong> {{ comment.text }}</p>
              }
              @if (isDraft(anchor)) {
                <textarea pTextarea rows="2" aria-label="Comment" placeholder="What should change here?" [(ngModel)]="text" (keydown.escape)="draft.set(null)"></textarea>
                <div class="row">
                  <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="draft.set(null)" />
                  <p-button size="small" label="Comment" [disabled]="text().trim() === ''" (onClick)="comment()" />
                </div>
              } @else {
                <div class="row"><p-button size="small" severity="secondary" [text]="true" label="Reply" (onClick)="start(anchor)" /></div>
              }
            </div>
          </ng-template>
        </ox-diff>
      </section>
    </ox-page-layout>
  `,
})
export class CodeReviewPage {
  readonly files = FILES;
  readonly open = signal(FILES[0]);
  readonly view = signal<'side' | 'main'>('side');
  readonly mode = signal<DiffMode>('unified');
  readonly viewed = signal<ReadonlySet<string>>(new Set(['docs/ports.md']));
  readonly verdict = signal<'approved' | 'changes' | null>(null);
  readonly comments = signal<readonly ReviewComment[]>([{ path: FILES[0].path, side: 'new', line: 4, author: 'Grace', text: 'Why five retries? Three was chosen for the proxy.' }]);
  readonly draft = signal<DiffAnchor | null>(null);
  readonly text = signal('');

  readonly left = computed(() => this.files.filter((file) => !this.viewed().has(file.path)).length);
  private readonly here = computed(() => this.comments().filter((comment) => comment.path === this.open().path));
  /** The lines with something under them: a conversation, or the comment being written. */
  readonly anchors = computed<readonly DiffAnchor[]>(() => {
    const draft = this.draft();
    const all = [...this.here(), ...(draft ? [draft] : [])];
    return [...new Map(all.map(({ side, line }) => [anchorKey({ side, line }), { side, line }])).values()];
  });

  show(file: ChangedFile): void {
    this.draft.set(null);
    this.open.set(file);
    this.view.set('main');
  }

  countText(path: string): string | null {
    const count = this.comments().filter((comment) => comment.path === path).length;
    return count === 0 ? null : count === 1 ? '1 comment' : `${count} comments`;
  }

  commentsAt(anchor: DiffAnchor): readonly ReviewComment[] {
    return this.here().filter((comment) => anchorKey(comment) === anchorKey(anchor));
  }

  isDraft(anchor: DiffAnchor): boolean {
    const draft = this.draft();
    return draft !== null && anchorKey(draft) === anchorKey(anchor);
  }

  start(anchor: DiffAnchor): void {
    this.text.set('');
    this.draft.set(anchor);
  }

  comment(): void {
    const draft = this.draft();
    if (!draft) return;
    this.comments.update((list) => [...list, { ...draft, path: this.open().path, author: 'You', text: this.text().trim() }]);
    this.draft.set(null);
  }

  setViewed(on: boolean): void {
    const path = this.open().path;
    this.viewed.update((paths) => new Set(on ? [...paths, path] : [...paths].filter((other) => other !== path)));
  }

  decide(verdict: 'approved' | 'changes'): void {
    this.verdict.set(verdict);
  }
}
