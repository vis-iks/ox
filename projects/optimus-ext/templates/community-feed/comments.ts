import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Select } from '@openng/optimus-ui/select';
import { type CommentItem, type CommentLinkEvent, OxComment, OxCommentActions, OxCommentComposer, OxCommentMeta, OxCommentTree } from 'optimus-ext/comment-tree';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxRichTextView, isRichTextEmpty, richTextToPlain } from 'optimus-ext/rich-text';
import { OxVote } from 'optimus-ext/vote';
import { type Comment, type CommentOrder, type Post, ageText, matches, sortComments, total } from './model';
import { AwardList } from './parts';
import { AWARDS, ME } from './people';
import { Feed } from './store';
import { TextField } from './text-field';

const PART = 8;
const ORDERS = [{ value: 'best', label: 'Best' }, { value: 'top', label: 'Top' }, { value: 'new', label: 'New' }, { value: 'old', label: 'Old' }];

/** What people say under a post, as a tree: vote, answer, edit, award, look in it, or read one thread. */
@Component({
  selector: 'ox-community-feed-comments',
  imports: [AwardList, Button, FormsModule, IconField, InputIcon, InputText, Menu, OxComment, OxCommentActions, OxCommentComposer, OxCommentMeta, OxCommentTree, OxEmptyState, OxRichTextView, OxVote, Select, TextField],
  template: `
    @let own = post();
    @if (closed()) {
      <p class="note"><i class="pi pi-lock" aria-hidden="true"></i> The comments are closed. You can still read and vote.</p>
    } @else if (writing()) {
      <ox-community-feed-text label="Comment" send="Comment" placeholder="What do you think?" [value]="feed.typed()[own.id] ?? ''" (onChange)="type(own.id, $event)" (onSend)="comment($event)" (onCancel)="writing.set(false)" />
    } @else {
      <button type="button" class="start" (click)="writing.set(true)">{{ feed.typed()[own.id] ? 'Go on with your comment' : 'Say something' }}</button>
    }
    <div class="bar">
      <h2>{{ own.comments.length }} {{ own.comments.length === 1 ? 'comment' : 'comments' }}</h2>
      <p-iconfield><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" aria-label="Look in the comments" placeholder="Look in the comments" [ngModel]="query()" (ngModelChange)="query.set($event)" /></p-iconfield>
      <p-select size="small" ariaLabel="Order of the comments" [options]="orders" optionLabel="label" optionValue="value" [ngModel]="order()" (ngModelChange)="order.set($event)" />
    </div>
    @if (focus() && !query()) {
      <p class="note"><i class="pi pi-comments" aria-hidden="true"></i> You see one thread. <button type="button" (click)="feed.go({ page: 'post', id: own.id })">Show all comments</button></p>
    }
    @if (query().trim()) {
      @for (hit of hits(); track hit.id) {
        <div class="hit"><span class="muted">{{ hit.author }}, {{ age(hit.at) }}</span><ox-rich-text-view [html]="hit.html" /><p-button size="small" severity="secondary" [text]="true" icon="pi pi-comments" label="Show the thread" (onClick)="query.set(''); feed.go({ page: 'post', id: own.id, comment: hit.id })" /></div>
      } @empty { <ox-empty-state compact kind="no-results" title="Nobody said that" text="Try another word." actionLabel="Clear" (onAction)="query.set('')" /> }
    } @else if (items().length) {
      <ox-comment-tree ariaLabel="Comments" [comments]="items()" [focusId]="focus() ?? null" [maxDepth]="5" [threadHref]="hrefOf" [(replyingTo)]="replyingTo" (onSubmit)="answer($event.parentId!, $event.body)" (onLink)="follow($event)">
        <ng-template oxCommentMeta let-view>
          @let comment = byId(view.entry.id);
          @if (comment?.awards; as awards) { <ox-community-feed-awards [awards]="awards" /> }
          @if (comment?.edited) { <span class="muted">changed</span> }
        </ng-template>
        <ng-template oxComment let-view>
          @let comment = byId(view.entry.id)!;
          @if (editing() === comment.id) {
            <ox-community-feed-text label="Change your comment" send="Save" [value]="comment.html" (onSend)="keep(comment, $event)" (onCancel)="editing.set(null)" />
          } @else if (view.entry.bodyMuted) { <p class="muted gone">{{ view.entry.body }}</p> } @else { <ox-rich-text-view mentionLinks [html]="comment.html" (onMention)="feed.goTo($event)" /> }
        </ng-template>
        <ng-template oxCommentActions let-view>
          @let comment = byId(view.entry.id)!;
          <span class="acts">
            @if (!view.entry.bodyMuted) {
              <ox-vote orientation="horizontal" [score]="score(comment)" [vote]="comment.vote" (onVote)="feed.patchComment(own.id, comment.id, { vote: $event.vote })" />
              @if (!closed()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-reply" label="Reply" (onClick)="view.reply()" /> }
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for the comment by ' + comment.author" aria-haspopup="menu" (onClick)="aim(comment, $event)" />
            }
            @if (waiting()[comment.id]; as count) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" [loading]="loading() === comment.id" [label]="count + (count === 1 ? ' more reply' : ' more replies')" (onClick)="load(comment.id)" /> }
          </span>
        </ng-template>
        <ng-template oxCommentComposer let-view>
          <ox-community-feed-text label="Reply" send="Reply" [placeholder]="'Answer ' + view.entry.author" [value]="feed.typed()[view.entry.id] ?? ''" (onChange)="type(view.entry.id, $event)" (onSend)="view.submit($event)" (onCancel)="view.cancel()" />
        </ng-template>
      </ox-comment-tree>
      @if (roots() > count() && !focus()) { <p-button class="more" size="small" severity="secondary" [outlined]="true" [loading]="loading() === 'roots'" [label]="'Show ' + (roots() - count()) + ' more threads'" (onClick)="load(null)" /> }
    } @else {
      <ox-empty-state compact icon="pi pi-comments" title="No comments yet" text="Say what you think, somebody has to be first." [showActionButton]="!closed()" actionLabel="Say something" (onAction)="writing.set(true)" />
    }
    <p-menu #menu [popup]="true" [model]="things()" appendTo="body" />
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .start { padding: 0.625rem 0.875rem; border: 1px solid var(--p-form-field-border-color); border-radius: var(--p-form-field-border-radius); background: var(--p-form-field-background); color: var(--p-form-field-placeholder-color); font: inherit; text-align: start; cursor: text; }
    .start:hover { border-color: var(--p-form-field-hover-border-color); }
    .start:focus-visible, .note button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    h2 { flex: 1; margin: 0; font-size: 1.125rem; font-weight: 600; white-space: nowrap; }
    .note { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; margin: 0; padding: 0.625rem 0.875rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .note button { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .gone { margin: 0; font-style: italic; }
    .acts { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.125rem; }
    .hit { display: grid; justify-items: start; gap: 0.25rem; padding: 0.75rem 0; border-top: 1px solid var(--p-content-border-color); }
    .more { justify-self: center; }
    @media (max-width: 40rem) { p-iconfield { order: 1; flex-basis: 100%; } p-iconfield input { width: 100%; } }
  `,
})
export class Comments {
  protected readonly feed = inject(Feed);
  readonly post = input.required<Post>();
  /** One comment and what is below it. */
  readonly focus = input<string | undefined>();
  protected readonly orders = ORDERS;
  protected readonly order = signal<CommentOrder>('best');
  protected readonly query = signal('');
  protected readonly writing = signal(false);
  protected readonly editing = signal<string | null>(null);
  protected readonly replyingTo = signal<string | null>(null);
  protected readonly loading = signal<string | null>(null);
  protected readonly count = linkedSignal<string, number>({ source: () => this.post().id, computation: () => PART });
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fresh = signal<string | null>(null);
  private readonly aimed = signal<Comment | null>(null);
  private readonly menu = viewChild.required<Menu>('menu');
  protected readonly age = ageText;
  protected readonly score = total;
  protected readonly hrefOf = (entry: CommentItem): string => `#${entry.id}`;
  protected readonly closed = computed(() => !!this.post().locked && !this.feed.moderates(this.post().community));
  private readonly index = computed(() => new Map(this.post().comments.map((comment) => [comment.id, comment])));
  private readonly loaded = computed(() => this.post().comments.filter((comment) => !comment.later && !this.index().get(comment.parentId ?? '')?.later));
  protected readonly roots = computed(() => this.loaded().filter((comment) => !comment.parentId).length);
  /** How many replies wait to be loaded, by the comment they are under. */
  protected readonly waiting = computed(() => {
    const counts: Record<string, number> = {};
    for (const comment of this.post().comments) if (comment.later && comment.parentId) counts[comment.parentId] = (counts[comment.parentId] ?? 0) + 1;
    return counts;
  });
  protected readonly items = computed<readonly CommentItem[]>(() => {
    const [post, sorted] = [this.post(), sortComments(this.loaded(), this.order())];
    // What you just wrote is on top, wherever it would sort.
    const own = sorted.filter((comment) => comment.id === this.fresh());
    const list = [...own, ...sorted.filter((comment) => comment.id !== this.fresh())];
    const roots = new Set(this.focus() ? [] : list.filter((comment) => !comment.parentId).slice(this.count()).map((comment) => comment.id));
    const moderators = this.feed.community(post.community)?.moderators ?? [];
    return list.filter((comment) => !roots.has(this.rootOf(comment))).map((comment) => {
      const blocked = !!comment.author && this.feed.blocked().has(comment.author);
      const gone = comment.removed ? 'A moderator removed this comment.' : !comment.author ? 'The writer deleted this comment.' : blocked ? `You blocked ${comment.author}.` : null;
      return {
        id: comment.id,
        parentId: comment.parentId,
        author: gone ? null : comment.author,
        authorHref: comment.author && !gone ? `#${comment.author}` : null,
        tags: gone ? [] : [...(comment.author === post.author ? [{ label: 'Writer', tone: 'primary' as const }] : []), ...(comment.author && moderators.includes(comment.author) ? [{ label: 'Moderator', tone: 'success' as const }] : [])],
        body: gone ?? richTextToPlain(comment.html),
        bodyMuted: !!gone,
        time: ageText(comment.at),
        datetime: new Date(comment.at).toISOString(),
        summary: `${total(comment)} votes`,
        collapsed: total(comment) < -5 || blocked,
        highlighted: comment.id === this.focus() || comment.id === this.fresh(),
      };
    });
  });
  protected readonly hits = computed(() => this.post().comments.filter((comment) => comment.author && !comment.removed && matches(`${richTextToPlain(comment.html)} ${comment.author}`, this.query())));
  protected readonly things = computed<MenuItem[]>(() => {
    const [post, comment] = [this.post(), this.aimed()];
    if (!comment) return [];
    const mine = comment.author === ME;
    return [
      { label: 'Copy the link', icon: 'pi pi-link', command: () => this.feed.copyLink(`post/${post.id}/${comment.id}`) },
      { label: comment.saved ? 'No longer save' : 'Save', icon: comment.saved ? 'pi pi-bookmark-fill' : 'pi pi-bookmark', command: () => this.feed.patchComment(post.id, comment.id, { saved: !comment.saved }) },
      ...(mine
        ? [{ label: 'Edit', icon: 'pi pi-pencil', command: () => this.editing.set(comment.id) }, { label: 'Delete', icon: 'pi pi-trash', command: () => this.feed.removeComment(post.id, comment.id) }]
        : [{ label: 'Report', icon: 'pi pi-flag', command: () => this.feed.asking.set({ what: 'report', post: post.id, comment: comment.id }) }, { label: `Block ${comment.author}`, icon: 'pi pi-ban', command: () => this.feed.block(comment.author!) }]),
      ...(this.feed.moderates(post.community) && !mine ? [{ label: 'Remove with a reason', icon: 'pi pi-times-circle', command: () => this.feed.asking.set({ what: 'remove' as const, post: post.id, comment: comment.id }) }] : []),
      ...(mine ? [] : [{ separator: true }, ...AWARDS.map((award) => ({ label: award.name, icon: award.icon, command: () => this.feed.award({ post: post.id, comment: comment.id }, award.id) }))]),
    ];
  });

  constructor() {
    // A thread that is opened has its waiting replies too.
    effect(() => {
      const focus = this.focus();
      if (focus) untracked(() => this.feed.loadReplies(this.post().id, focus));
    });
  }

  /** Opens the field on top. */
  write(): void {
    if (!this.closed()) this.writing.set(true);
  }

  protected byId(id: string): Comment | undefined {
    return this.index().get(id);
  }

  private rootOf(comment: Comment): string {
    let at = comment;
    while (at.parentId && this.index().has(at.parentId)) at = this.index().get(at.parentId)!;
    return at.id;
  }

  protected type(id: string, html: string): void {
    this.feed.typed.update((typed) => ({ ...typed, [id]: isRichTextEmpty(html) ? '' : html }));
  }

  protected comment(html: string): void {
    this.placed(this.feed.answer(this.post().id, null, html));
    this.type(this.post().id, '');
    this.writing.set(false);
    if (this.focus()) this.feed.go({ page: 'post', id: this.post().id });
  }

  protected answer(parentId: string, html: string): void {
    this.placed(this.feed.answer(this.post().id, parentId, html));
    this.type(parentId, '');
  }

  /** Shows what you just wrote. */
  private placed(id: string): void {
    this.fresh.set(id);
    afterNextRender(() => this.host.querySelector(`[id$='${id}']`)?.scrollIntoView({ block: 'center' }), { injector: this.injector });
  }

  protected keep(comment: Comment, html: string): void {
    this.feed.editComment(this.post().id, comment.id, html);
    this.editing.set(null);
  }

  protected aim(comment: Comment, event: Event): void {
    this.aimed.set(comment);
    this.menu().toggle(event);
  }

  /** The next threads, or the replies that wait under one comment. */
  protected load(id: string | null): void {
    this.loading.set(id ?? 'roots');
    this.feed.later(() => {
      this.loading.set(null);
      if (id) this.feed.loadReplies(this.post().id, id);
      else this.count.update((count) => count + PART);
    }, 450);
  }

  protected follow({ entry, part, event }: CommentLinkEvent): void {
    event.preventDefault();
    if (part === 'author') this.feed.go({ page: 'user', name: entry.author!, tab: 'overview' });
    else this.feed.go({ page: 'post', id: this.post().id, comment: entry.id });
  }
}
