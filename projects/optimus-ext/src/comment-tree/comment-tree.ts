import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { type CommentItem, type CommentNode, buildCommentTree, commentIsFolded, continuesElsewhere, toggleId } from './comment-tree-model';
import { CommentTreeStyle } from './comment-tree-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CommentTreePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  comment?: Record<string, unknown>;
  head?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  author?: Record<string, unknown>;
  muted?: Record<string, unknown>;
  tag?: Record<string, unknown>;
  time?: Record<string, unknown>;
  body?: Record<string, unknown>;
  text?: Record<string, unknown>;
  notice?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  reply?: Record<string, unknown>;
  link?: Record<string, unknown>;
  continue?: Record<string, unknown>;
  composer?: Record<string, unknown>;
  composerInput?: Record<string, unknown>;
  composerActions?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `reply`, `send`, `cancel`, `permalink`,
 * `continue` (`{count}` replies), `replies` (`{count}`), `replyPlaceholder` (`{author}`), `empty` and
 * `deletedAuthor`. The spoken ones, `collapse`, `expand` and `label` (the list's name), are under `translation.aria`.
 */
export const COMMENT_TREE_TRANSLATION_KEYS = {
  reply: 'oxCommentTreeReply',
  send: 'oxCommentTreeSend',
  cancel: 'oxCommentTreeCancel',
  permalink: 'oxCommentTreePermalink',
  continue: 'oxCommentTreeContinue',
  replies: 'oxCommentTreeReplies',
  replyPlaceholder: 'oxCommentTreeReplyPlaceholder',
  empty: 'oxCommentTreeEmpty',
  deletedAuthor: 'oxCommentTreeDeletedAuthor',
  collapse: 'oxCommentTreeCollapse',
  expand: 'oxCommentTreeExpand',
  label: 'oxCommentTreeLabel',
} as const;

type TextKey = keyof typeof COMMENT_TREE_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['collapse', 'expand', 'label'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  reply: 'Reply',
  send: 'Send',
  cancel: 'Cancel',
  permalink: 'Link',
  continue: 'Continue this thread ({count} replies)',
  replies: '{count} replies',
  replyPlaceholder: 'Reply to {author}…',
  empty: 'No comments yet.',
  deletedAuthor: '[deleted]',
  collapse: 'Collapse thread',
  expand: 'Expand thread',
  label: 'Comments',
};

/** Which link was clicked on a comment. */
export type CommentLinkPart = 'author' | 'permalink' | 'continue';

/** A clicked link, with the original click, so a wrapper can route it and keep new-tab behaviour. */
export interface CommentLinkEvent {
  readonly entry: CommentItem;
  readonly part: CommentLinkPart;
  readonly href: string;
  readonly event: MouseEvent;
}

/** What a reply carries: the comment answered (`null` for a reply to the top) and the text. */
export interface CommentReplyEvent {
  readonly parentId: string | null;
  readonly body: string;
}

/** A comment with its state resolved, for a template that draws a part of it. */
export interface CommentView {
  readonly entry: CommentItem;
  /** 0 for a top-level comment. */
  readonly depth: number;
  /** Every reply below it, at any depth. */
  readonly replies: number;
  readonly folded: boolean;
  /** The reply composer is open under it. */
  readonly replying: boolean;
  /** Where its own thread opens (`threadHref`), or `null`. */
  readonly href: string | null;
  /** Folds or unfolds the branch. */
  readonly toggle: () => void;
  /** Opens the composer under it and reports `onReply`. */
  readonly reply: () => void;
  /** Closes the composer without sending. */
  readonly cancel: () => void;
  /** Reports `onSubmit` for a reply to it and closes the composer; for the composer slot. */
  readonly submit: (body: string) => void;
  /** Reports a click on one of your links (`onLink`); call it from the click and auxclick of an `<a>`. */
  readonly open: (event: MouseEvent, part: CommentLinkPart) => void;
}
export interface CommentContext {
  readonly $implicit: CommentView;
}

/** Draws the text of a comment (Markdown, a quote, an attachment) in place of the plain `body` and notice. The header, the fold and the replies stay. */
@Directive({ selector: 'ng-template[oxComment]' })
export class OxComment {
  readonly template = inject<TemplateRef<CommentContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxComment, context: unknown): context is CommentContext {
    void context;
    return true;
  }
}

/** Adds to the header, after the time (awards, a badge of your own). The fold, the author and the time stay. */
@Directive({ selector: 'ng-template[oxCommentMeta]' })
export class OxCommentMeta {
  readonly template = inject<TemplateRef<CommentContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommentMeta, context: unknown): context is CommentContext {
    void context;
    return true;
  }
}

/** Draws the row of actions under a comment in place of Reply and the permalink: a vote, Report, Delete. `reply()` in the view opens the composer. */
@Directive({ selector: 'ng-template[oxCommentActions]' })
export class OxCommentActions {
  readonly template = inject<TemplateRef<CommentContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommentActions, context: unknown): context is CommentContext {
    void context;
    return true;
  }
}

/** Draws the composer that opens under a comment in place of the plain textarea. Send with `submit(body)`, close with `cancel()`. */
@Directive({ selector: 'ng-template[oxCommentComposer]' })
export class OxCommentComposer {
  readonly template = inject<TemplateRef<CommentContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommentComposer, context: unknown): context is CommentContext {
    void context;
    return true;
  }
}

/** What stands in place of the tree (a skeleton while loading, an error message). */
@Directive({ selector: 'ng-template[oxCommentState]' })
export class OxCommentState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommentState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

/** What stands in place of the text for no comments. */
@Directive({ selector: 'ng-template[oxCommentEmpty]' })
export class OxCommentEmpty {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommentEmpty, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const COMMENT_TREE_INSTANCE = new InjectionToken<OxCommentTree>('COMMENT_TREE_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A threaded discussion: comments nested under the one they answer, with a line per level. Each
 * comment has a fold toggle (the branch folds to one line with its reply count), Reply (a composer
 * right under it) and a permalink; past `maxDepth` a branch ends in a "continue this thread" link
 * (`threadHref`), and comments that `collapsed` start folded. Siblings keep the order of `comments`.
 * It is controlled: you own the data, what a reply does and where a link goes. The text, the
 * actions, the header extras and the composer are slots.
 *
 * ```html
 * <ox-comment-tree [comments]="comments()" (onSubmit)="post($event)" />
 * ```
 */
@Component({
  selector: 'ox-comment-tree',
  imports: [Bind, NgTemplateOutlet, ButtonModule, Textarea, Tooltip],
  template: `
    <ng-template #branch let-nodes>
      <ul [class]="cx('list')" [pBind]="ptm('list')">
        @for (node of nodes; track node.entry.id) {
          <li [class]="cx('item', { nested: node.depth > 0 })" [pBind]="ptm('item')">
            <ng-container [ngTemplateOutlet]="comment" [ngTemplateOutletContext]="{ $implicit: node }" />
          </li>
        }
      </ul>
    </ng-template>

    <ng-template #comment let-node>
      @let entry = node.entry;
      @let view = viewOf(node);
      @let own = ownComment();
      <article
        [class]="cx('comment', { highlighted: entry.highlighted })"
        [pBind]="ptm('comment')"
        [id]="idPrefix() + entry.id"
        [attr.aria-label]="(entry.author ?? texts().deletedAuthor) + ', ' + entry.time"
      >
        <header [class]="cx('head')" [pBind]="ptm('head')">
          <p-button
            type="button"
            size="small"
            severity="secondary"
            [rounded]="true"
            [text]="true"
            [icon]="view.folded ? 'pi pi-plus-circle' : 'pi pi-minus-circle'"
            [class]="cx('toggle')"
            [pt]="part('toggle', { 'aria-expanded': !view.folded })"
            [ariaLabel]="view.folded ? texts().expand : texts().collapse"
            [pTooltip]="view.folded ? texts().expand : texts().collapse"
            tooltipPosition="top"
            [showDelay]="150"
            (onClick)="view.toggle()"
          />
          @if (entry.author && entry.authorHref) {
            <a [class]="cx('author')" [pBind]="ptm('author')" [attr.href]="entry.authorHref" (click)="view.open($event, 'author')" (auxclick)="view.open($event, 'author')">{{ entry.author }}</a>
          } @else if (entry.author) {
            <span [class]="cx('author')" [pBind]="ptm('author')">{{ entry.author }}</span>
          } @else {
            <span [class]="cx('muted')" [pBind]="ptm('muted')">{{ texts().deletedAuthor }}</span>
          }
          @for (tag of entry.tags ?? []; track $index) {
            <span [class]="cx('tag', { tone: tag.tone ?? 'secondary' })" [pBind]="ptm('tag')">{{ tag.label }}</span>
          }
          <span [class]="cx('muted')" [pBind]="ptm('muted')">·</span>
          <time [class]="cx('time')" [pBind]="ptm('time')" [attr.datetime]="entry.datetime ?? null">{{ entry.time }}</time>
          @if (view.folded) {
            @if (entry.summary) {
              <span [class]="cx('muted')" [pBind]="ptm('muted')">· {{ entry.summary }}</span>
            }
            @if (view.replies) {
              <span [class]="cx('muted')" [pBind]="ptm('muted')">· {{ fill('replies', view.replies) }}</span>
            }
          }
          @if (ownMeta(); as meta) {
            <ng-container [ngTemplateOutlet]="meta" [ngTemplateOutletContext]="{ $implicit: view }" />
          }
        </header>
        @if (!view.folded) {
          <div [class]="cx('body')" [pBind]="ptm('body')">
            @if (own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
            } @else {
              @if (entry.notice; as notice) {
                <p [class]="cx('notice')" [pBind]="ptm('notice')">
                  @if (notice.icon) {
                    <i [class]="notice.icon" aria-hidden="true"></i>
                  }
                  {{ notice.text }}
                </p>
              }
              @if (entry.body !== null) {
                <p [class]="cx('text', { muted: entry.bodyMuted })" [pBind]="ptm('text')">{{ entry.body }}</p>
              }
            }
          </div>
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            @if (ownActions(); as actions) {
              <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: view }" />
            } @else {
              @if (entry.canReply !== false) {
                <p-button type="button" size="small" severity="secondary" icon="pi pi-reply" [text]="true" [class]="cx('reply')" [pt]="part('reply')" [label]="texts().reply" (onClick)="view.reply()" />
              }
              @if (view.href) {
                <a [class]="cx('link')" [pBind]="ptm('link')" [attr.href]="view.href" (click)="view.open($event, 'permalink')" (auxclick)="view.open($event, 'permalink')">{{ texts().permalink }}</a>
              }
            }
          </div>
          @if (view.replying) {
            @if (ownComposer(); as composer) {
              <ng-container [ngTemplateOutlet]="composer" [ngTemplateOutletContext]="{ $implicit: view }" />
            } @else {
              <div [class]="cx('composer')" [pBind]="ptm('composer')">
                <textarea
                  #draft
                  pTextarea
                  rows="3"
                  class="ox-comment-tree-composer-input"
                  [fluid]="true"
                  [pTextareaPT]="part('composerInput')"
                  [attr.aria-label]="fill('replyPlaceholder', 0, entry.author ?? '')"
                  [placeholder]="fill('replyPlaceholder', 0, entry.author ?? '')"
                  (keydown.escape)="view.cancel()"
                ></textarea>
                <div [class]="cx('composerActions')" [pBind]="ptm('composerActions')">
                  <p-button type="button" size="small" [label]="texts().send" [disabled]="!draft.value.trim()" (onClick)="view.submit(draft.value.trim())" />
                  <p-button type="button" size="small" severity="secondary" [text]="true" [label]="texts().cancel" (onClick)="view.cancel()" />
                </div>
              </div>
            }
          }
          @if (node.children.length) {
            @if (view.continues) {
              <a [class]="cx('continue')" [pBind]="ptm('continue')" [attr.href]="view.href" (click)="view.open($event, 'continue')" (auxclick)="view.open($event, 'continue')">
                {{ fill('continue', node.descendants) }} <i class="pi pi-arrow-right" aria-hidden="true"></i>
              </a>
            } @else {
              <ng-container [ngTemplateOutlet]="branch" [ngTemplateOutletContext]="{ $implicit: node.children }" />
            }
          }
        }
      </article>
    </ng-template>

    @if (ownState(); as state) {
      <ng-container [ngTemplateOutlet]="state" />
    } @else if (tree().length) {
      <ng-container [ngTemplateOutlet]="branch" [ngTemplateOutletContext]="{ $implicit: tree() }" />
    } @else if (ownEmpty(); as empty) {
      <ng-container [ngTemplateOutlet]="empty" />
    } @else {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
    }
  `,
  providers: [CommentTreeStyle, { provide: COMMENT_TREE_INSTANCE, useExisting: OxCommentTree }, { provide: PARENT_INSTANCE, useExisting: OxCommentTree }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'region', '[attr.aria-label]': 'ariaLabel() ?? texts().label' },
  hostDirectives: [Bind],
})
export class OxCommentTree extends BaseComponent<CommentTreePassThrough> {
  componentName = 'OxCommentTree';
  $pcOxCommentTree: OxCommentTree | undefined = inject(COMMENT_TREE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CommentTreeStyle);

  /** Every comment, flat, in the order siblings are shown. */
  readonly comments = input<readonly CommentItem[]>([]);
  /** Starts the tree at this comment ("continue this thread"). */
  readonly focusId = input<string | null>(null);
  /** Levels drawn before a branch continues on its own page; it only does so when `threadHref` gives a link. */
  readonly maxDepth = input(6);
  /** Where a comment's own thread opens (its permalink and "continue this thread"); `null` for none. */
  readonly threadHref = input<((entry: CommentItem) => string | null) | null>(null);
  /** The id of the comment whose reply composer is open, `null` for none. Two-way. */
  readonly replyingTo = model<string | null>(null);
  /** The prefix of each comment's `id` in the page, for links that point at one. */
  readonly idPrefix = input('comment-');
  /** The accessible name of the list (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A branch was folded or unfolded. */
  readonly onToggle = output<{ entry: CommentItem; folded: boolean }>();
  /** Reply was pressed (the composer is open); a wrapper with its own composer can react. */
  readonly onReply = output<CommentItem>();
  /** The default composer sent a reply, or `submit` was called from a composer slot. */
  readonly onSubmit = output<CommentReplyEvent>();
  /** A link was clicked: route it from here and keep new-tab clicks working. */
  readonly onLink = output<CommentLinkEvent>();

  /** `oxComment` as an input, for a wrapper that passes its own content on. */
  readonly commentTemplate = input<TemplateRef<CommentContext> | null>(null);
  /** `oxCommentMeta` as an input. */
  readonly metaTemplate = input<TemplateRef<CommentContext> | null>(null);
  /** `oxCommentActions` as an input. */
  readonly actionsTemplate = input<TemplateRef<CommentContext> | null>(null);
  /** `oxCommentComposer` as an input. */
  readonly composerTemplate = input<TemplateRef<CommentContext> | null>(null);
  /** What replaces the tree, for a wrapper; the same as projecting `oxCommentState`. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  /** What replaces the text for no comments, as an input. */
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);

  private readonly commentSlot = contentChild(OxComment);
  private readonly metaSlot = contentChild(OxCommentMeta);
  private readonly actionsSlot = contentChild(OxCommentActions);
  private readonly composerSlot = contentChild(OxCommentComposer);
  private readonly stateSlot = contentChild(OxCommentState);
  private readonly emptySlot = contentChild(OxCommentEmpty);
  protected readonly ownComment = computed(() => this.commentTemplate() ?? this.commentSlot()?.template ?? null);
  protected readonly ownMeta = computed(() => this.metaTemplate() ?? this.metaSlot()?.template ?? null);
  protected readonly ownActions = computed(() => this.actionsTemplate() ?? this.actionsSlot()?.template ?? null);
  protected readonly ownComposer = computed(() => this.composerTemplate() ?? this.composerSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** Toggled away from their starting state. */
  private readonly toggled = signal<ReadonlySet<string>>(new Set());
  protected readonly tree = computed<readonly CommentNode[]>(() => buildCommentTree(this.comments(), this.focusId()));

  /** A comment's view: its fold, reply state and link, and the functions a slot calls. */
  protected viewOf(node: CommentNode): CommentView & { continues: boolean } {
    const entry = node.entry;
    const href = this.threadHref()?.(entry) ?? null;
    const folded = commentIsFolded(entry, this.toggled());
    return {
      entry,
      depth: node.depth,
      replies: node.descendants,
      folded,
      replying: this.replyingTo() === entry.id,
      href,
      continues: continuesElsewhere(node.depth, this.maxDepth(), href !== null),
      toggle: () => {
        this.toggled.update((ids) => toggleId(ids, entry.id));
        this.onToggle.emit({ entry, folded: !folded });
      },
      reply: () => {
        this.replyingTo.set(entry.id);
        this.onReply.emit(entry);
      },
      cancel: () => this.replyingTo.set(null),
      submit: (body) => {
        this.onSubmit.emit({ parentId: entry.id, body });
        this.replyingTo.set(null);
      },
      open: (event, part) => this.onLink.emit({ entry, part, href: part === 'author' ? (entry.authorHref ?? '') : (href ?? ''), event }),
    };
  }

  protected fill(key: TextKey, count: number, author = ''): string {
    return fill(this.texts()[key], { count, author });
  }

  /** The `pt` of a child component: yours under `name`, on its root, with attributes of ours. */
  protected part(name: keyof CommentTreePassThrough, attrs: Record<string, unknown> = {}): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name), ...attrs } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[COMMENT_TREE_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
