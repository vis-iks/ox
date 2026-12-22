import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { type CommentItem, type CommentReplyEvent, OxComment, OxCommentActions, OxCommentComposer, OxCommentMeta, OxCommentTree } from 'optimus-ext/comment-tree';

const COMMENTS: readonly CommentItem[] = [
  { id: 'c1', parentId: null, author: 'ada', authorHref: '#ada', tags: [{ label: 'OP', tone: 'primary' }], body: 'We moved the nightly job to 02:00 so it no longer overlaps with the backup.', time: '3 h ago', datetime: '2026-12-15T09:00:00Z' },
  { id: 'c2', parentId: 'c1', author: 'grace', authorHref: '#grace', tags: [{ label: 'Mod', tone: 'success' }], body: 'Does that also fix the lock timeouts?', time: '2 h ago' },
  { id: 'c3', parentId: 'c2', author: 'ada', authorHref: '#ada', tags: [{ label: 'OP', tone: 'primary' }], body: 'Yes, none since Tuesday.', time: '1 h ago' },
  { id: 'c4', parentId: 'c1', author: null, body: null, notice: { icon: 'pi pi-trash', text: 'Deleted by its author' }, time: '2 h ago', canReply: false },
  { id: 'c5', parentId: null, author: 'linus', authorHref: '#linus', body: 'Pure noise, ignore.', time: '5 h ago', summary: '-7 points', collapsed: true },
  { id: 'c6', parentId: 'c5', author: 'ada', authorHref: '#ada', body: 'Nested reply under a folded comment.', time: '4 h ago' },
];

/**
 * Basic
 * Replies nest under the comment they answer with a line per level; a comment you fold shows its author, time and reply count on one line, and one marked `collapsed` starts folded. Reply opens a composer under the comment and `onSubmit` reports what was typed.
 */
@Component({
  selector: 'ox-demo-comment-tree-basic',
  imports: [OxCommentTree],
  template: `<ox-comment-tree [comments]="comments()" (onSubmit)="post($event)" />`,
})
export class CommentTreeBasicDemo {
  readonly comments = signal(COMMENTS);

  post(reply: CommentReplyEvent): void {
    this.comments.update((list) => [...list, { id: `n${list.length}`, parentId: reply.parentId, author: 'you', tags: [{ label: 'You' }], body: reply.body, time: 'now', highlighted: true }]);
  }
}

/**
 * Depth
 * Past `maxDepth` a branch ends in a "continue this thread" link to `threadHref`, and every comment gets a permalink. `focusId` starts the tree at one comment, as that page would.
 */
@Component({
  selector: 'ox-demo-comment-tree-depth',
  imports: [OxCommentTree],
  template: `<ox-comment-tree [comments]="comments" [maxDepth]="2" [threadHref]="href" (onLink)="log($event.event)" />`,
})
export class CommentTreeDepthDemo {
  readonly comments = COMMENTS;
  readonly href = (entry: CommentItem): string => `#thread-${entry.id}`;

  log(event: MouseEvent): void {
    event.preventDefault();
  }
}

/**
 * State
 * `stateTemplate` stands in place of the tree while it loads or fails, and `oxCommentEmpty` replaces the text for no comments.
 */
@Component({
  selector: 'ox-demo-comment-tree-state',
  imports: [OxCommentTree, ButtonModule],
  template: `
    <ng-template #failedState>
      <p role="alert">Could not load the comments.</p>
      <p-button label="Try again" size="small" severity="secondary" (onClick)="failed.set(false)" />
    </ng-template>
    <ox-comment-tree [comments]="failed() ? [] : comments" [stateTemplate]="failed() ? failedState : null" />
  `,
})
export class CommentTreeStateDemo {
  readonly comments = COMMENTS.slice(0, 2);
  readonly failed = signal(true);
}

/**
 * Template
 * `oxComment` draws the text (here with a quote style), `oxCommentMeta` adds to the header, `oxCommentActions` draws the row under it (`reply()` opens the composer) and `oxCommentComposer` replaces the textarea. The fold, the lines and the replies stay.
 */
@Component({
  selector: 'ox-demo-comment-tree-template',
  imports: [OxCommentTree, OxComment, OxCommentMeta, OxCommentActions, OxCommentComposer, ButtonModule, InputText],
  template: `
    <ox-comment-tree [comments]="comments()">
      <ng-template oxComment let-view>
        <blockquote style="margin: 0.25rem 0; padding-inline-start: 0.75rem; border-inline-start: 3px solid var(--p-primary-color)">{{ view.entry.body }}</blockquote>
      </ng-template>
      <ng-template oxCommentMeta let-view>
        <span aria-hidden="true">{{ view.replies }} replies</span>
      </ng-template>
      <ng-template oxCommentActions let-view>
        <p-button label="Like" size="small" severity="secondary" [text]="true" icon="pi pi-heart" />
        <p-button label="Answer" size="small" severity="secondary" [text]="true" (onClick)="view.reply()" />
      </ng-template>
      <ng-template oxCommentComposer let-view>
        <div style="display: flex; gap: 0.5rem; margin: 0.5rem 0 0.5rem 1.875rem">
          <input pInputText #line style="flex: 1" [attr.aria-label]="'Your answer'" (keydown.enter)="send(view, line)" />
          <p-button label="Send" size="small" (onClick)="send(view, line)" />
        </div>
      </ng-template>
    </ox-comment-tree>
  `,
})
export class CommentTreeTemplateDemo {
  readonly comments = signal(COMMENTS.slice(0, 4));

  send(view: { entry: CommentItem; submit(body: string): void }, input: HTMLInputElement): void {
    if (!input.value.trim()) return;
    this.comments.update((list) => [...list, { id: `t${list.length}`, parentId: view.entry.id, author: 'you', body: input.value.trim(), time: 'now' }]);
    view.submit(input.value.trim());
  }
}
