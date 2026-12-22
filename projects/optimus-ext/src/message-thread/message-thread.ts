import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, Injector, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { Popover } from '@openng/optimus-ui/popover';
import { map } from 'rxjs';
import { type ThreadAttachment, type ThreadMessage, type ThreadPerson, type ThreadQuote, formatBytes, hasReacted, messageFiles, messageImages, relativeDayOf, dayKey, threadDays, threadItems } from './message-thread-model';
import { MessageThreadStyle } from './message-thread-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MessageThreadPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  older?: Record<string, unknown>;
  dayGroup?: Record<string, unknown>;
  day?: Record<string, unknown>;
  dayText?: Record<string, unknown>;
  unread?: Record<string, unknown>;
  unreadText?: Record<string, unknown>;
  note?: Record<string, unknown>;
  message?: Record<string, unknown>;
  avatar?: Record<string, unknown>;
  avatarText?: Record<string, unknown>;
  body?: Record<string, unknown>;
  line?: Record<string, unknown>;
  bubble?: Record<string, unknown>;
  author?: Record<string, unknown>;
  quote?: Record<string, unknown>;
  quoteAuthor?: Record<string, unknown>;
  quoteText?: Record<string, unknown>;
  images?: Record<string, unknown>;
  image?: Record<string, unknown>;
  file?: Record<string, unknown>;
  fileName?: Record<string, unknown>;
  fileSize?: Record<string, unknown>;
  text?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  action?: Record<string, unknown>;
  quick?: Record<string, unknown>;
  quickItem?: Record<string, unknown>;
  reactions?: Record<string, unknown>;
  reaction?: Record<string, unknown>;
  reactionCount?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  latest?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `loadingOlder`, `today`, `yesterday`,
 * `unread` (`{count}` new messages), `empty`, `deleted`, `edited` and `latest`. The spoken ones are
 * under `translation.aria`: `label` (the stream's name), `jumpTo` (`{name}`), `react`, `reply` and
 * `reaction` (`{emoji}` `{count}`).
 */
export const MESSAGE_THREAD_TRANSLATION_KEYS = {
  loadingOlder: 'oxMessageThreadLoadingOlder',
  today: 'oxMessageThreadToday',
  yesterday: 'oxMessageThreadYesterday',
  unread: 'oxMessageThreadUnread',
  empty: 'oxMessageThreadEmpty',
  deleted: 'oxMessageThreadDeleted',
  edited: 'oxMessageThreadEdited',
  latest: 'oxMessageThreadLatest',
  label: 'oxMessageThreadLabel',
  jumpTo: 'oxMessageThreadJumpTo',
  react: 'oxMessageThreadReact',
  reply: 'oxMessageThreadReply',
  reaction: 'oxMessageThreadReaction',
} as const;

type TextKey = keyof typeof MESSAGE_THREAD_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'jumpTo', 'react', 'reply', 'reaction'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  loadingOlder: 'Loading older messages…',
  today: 'Today',
  yesterday: 'Yesterday',
  unread: '{count} new messages',
  empty: 'No messages yet.',
  deleted: 'This message was deleted',
  edited: 'edited',
  latest: 'Latest',
  label: 'Messages',
  jumpTo: 'Go to the message from {name}',
  react: 'React',
  reply: 'Reply',
  reaction: '{emoji} {count}, press to react or take back',
};

/** The quick reactions offered by default. */
export const DEFAULT_MESSAGE_REACTIONS: readonly string[] = ['👍', '❤️', '😂', '😮', '🙏'];

/** Closer than this to the bottom counts as "at the bottom": new messages keep it there. */
const STICK_PX = 80;
/** Closer than this to the top asks for the page before. */
const OLDER_PX = 200;

/** A message with its words resolved, for a template that draws it. */
export interface MessageView {
  readonly message: ThreadMessage;
  /** It is the viewer's. */
  readonly mine: boolean;
  /** First of a run by one author. */
  readonly first: boolean;
  /** Last of a run by one author. */
  readonly last: boolean;
  /** The author's name; empty when unknown. */
  readonly author: string;
  /** The author's name is shown above the bubble (a group, first of a run, not the viewer's). */
  readonly showAuthor: boolean;
  /** The time, formatted. */
  readonly time: string;
  /** The word "edited" when it was, otherwise empty. */
  readonly edited: string;
  /** The words for a deleted message. */
  readonly deletedText: string;
  readonly quote: ThreadQuote | null;
  /** Attachments drawn as pictures. */
  readonly images: readonly ThreadAttachment[];
  /** Attachments drawn as file chips. */
  readonly files: readonly ThreadAttachment[];
  /** Reports `onQuoteOpen` for the quote. */
  readonly openQuote: () => void;
  /** Reports `onAttachmentOpen`. */
  readonly openAttachment: (file: ThreadAttachment) => void;
}
export interface MessageContext {
  readonly $implicit: MessageView;
}

/** What the avatar slot gets. */
export interface MessageAvatarContext {
  readonly $implicit: MessageView;
}

/** Draws everything inside a message's bubble. The bubble, its corners and colour, the actions and the reactions stay. */
@Directive({ selector: 'ng-template[oxMessageBubble]' })
export class OxMessageBubble {
  readonly template = inject<TemplateRef<MessageContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMessageBubble, context: unknown): context is MessageContext {
    void context;
    return true;
  }
}

/** Draws the text of a message (Markdown, mentions, links) in place of the plain text. The author, quote, attachments and time stay. */
@Directive({ selector: 'ng-template[oxMessageText]' })
export class OxMessageText {
  readonly template = inject<TemplateRef<MessageContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMessageText, context: unknown): context is MessageContext {
    void context;
    return true;
  }
}

/** Draws the avatar of a run's first message in place of the initial. The column keeps its width. */
@Directive({ selector: 'ng-template[oxMessageAvatar]' })
export class OxMessageAvatar {
  readonly template = inject<TemplateRef<MessageAvatarContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMessageAvatar, context: unknown): context is MessageAvatarContext {
    void context;
    return true;
  }
}

/** What stands in place of the messages (a skeleton while loading, an error message). The scroll area and "Latest" stay. */
@Directive({ selector: 'ng-template[oxMessageState]' })
export class OxMessageState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMessageState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

/** What stands in place of the text for no messages. */
@Directive({ selector: 'ng-template[oxMessageEmpty]' })
export class OxMessageEmpty {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMessageEmpty, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const MESSAGE_THREAD_INSTANCE = new InjectionToken<OxMessageThread>('MESSAGE_THREAD_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A message stream: messages in time order, the viewer's on the right and the others' on the left
 * with their avatar, a divider per day and one where the new messages start, system notes in the
 * middle. A message can quote the one it answers, carries attachments, shows reactions as chips the
 * viewer can press to add or take back theirs, and has Reply and React on hover and keyboard focus.
 * The thread follows new messages down unless the reader scrolled up, keeps the reader's place when
 * older messages are put on top (`onLoadOlder` near the top), and offers "Latest" when scrolled up.
 * It is controlled: you own the list and what the events do. The bubble, the text and the avatar
 * are slots; Markdown is yours to draw in `oxMessageText`.
 *
 * ```html
 * <ox-message-thread [messages]="messages()" [people]="people" me="me" (onReply)="quote($event)" />
 * ```
 */
@Component({
  selector: 'ox-message-thread',
  imports: [Bind, NgTemplateOutlet, ButtonModule, Popover, SpinnerIcon],
  template: `
    <ng-template #defaultBubble let-view>
      @if (view.showAuthor) {
        <span [class]="cx('author')" [pBind]="ptm('author')">{{ view.author }}</span>
      }
      @if (view.message.deleted) {
        <span [class]="cx('text')" [pBind]="ptm('text')">{{ view.deletedText }}</span>
      } @else {
        @if (view.quote; as quote) {
          <button type="button" [class]="cx('quote')" [pBind]="ptm('quote')" [attr.aria-label]="fill('jumpTo', { name: quote.author })" (click)="view.openQuote()">
            <span [class]="cx('quoteAuthor')" [pBind]="ptm('quoteAuthor')">{{ quote.author }}</span>
            <span [class]="cx('quoteText')" [pBind]="ptm('quoteText')">{{ quote.text }}</span>
          </button>
        }
        @if (view.images.length) {
          <div [class]="cx('images', { grid: view.images.length > 1 })" [pBind]="ptm('images')">
            @for (file of view.images; track file.id) {
              <button type="button" [class]="cx('image')" [pBind]="ptm('image')" [attr.aria-label]="file.name" (click)="view.openAttachment(file)"><img [src]="file.url" [alt]="file.name" loading="lazy" /></button>
            }
          </div>
        }
        @for (file of view.files; track file.id) {
          <button type="button" [class]="cx('file')" [pBind]="ptm('file')" (click)="view.openAttachment(file)">
            <i [class]="file.kind === 'image' ? 'pi pi-image' : 'pi pi-file'" aria-hidden="true"></i>
            <span [class]="cx('fileName')" [pBind]="ptm('fileName')">{{ file.name }}</span>
            @if (bytes(file.size); as size) {
              <span [class]="cx('fileSize')" [pBind]="ptm('fileSize')">{{ size }}</span>
            }
          </button>
        }
        @if (view.message.text) {
          @if (ownText(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
          } @else {
            <span [class]="cx('text')" [pBind]="ptm('text')">{{ view.message.text }}</span>
          }
        }
      }
      <span [class]="cx('meta')" [pBind]="ptm('meta')">
        @if (view.edited) {
          <span>{{ view.edited }}</span>
        }
        <time [attr.datetime]="view.message.sentAt">{{ view.time }}</time>
      </span>
    </ng-template>

    <div #scroller [class]="cx('scroll')" [pBind]="ptm('scroll')" (scroll)="onScroll()" role="log" aria-live="polite" [attr.aria-label]="ariaLabel() ?? texts().label">
      @if (loadingOlder()) {
        <p [class]="cx('older')" [pBind]="ptm('older')" role="status"><svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg>{{ texts().loadingOlder }}</p>
      }
      @if (ownState(); as state) {
        <ng-container [ngTemplateOutlet]="state" />
      } @else {
        @for (group of days(); track group.key) {
          <div [class]="cx('dayGroup')" [pBind]="ptm('dayGroup')">
            @for (item of group.items; track item.key) {
              @switch (item.kind) {
                @case ('day') {
                  <div [class]="cx('day')" [pBind]="ptm('day')" role="separator">
                    <span [class]="cx('dayText')" [pBind]="ptm('dayText')">{{ item.relative ? texts()[item.relative] : dayText(item.at) }}</span>
                  </div>
                }
                @case ('unread') {
                  <div [class]="cx('unread')" [pBind]="ptm('unread')" role="separator">
                    <span [class]="cx('unreadText')" [pBind]="ptm('unreadText')">{{ fill('unread', { count: item.count }) }}</span>
                  </div>
                }
                @case ('system') {
                  <p [class]="cx('note')" [pBind]="ptm('note')">{{ item.text }}</p>
                }
                @case ('message') {
                  @let view = viewOf(item);
                  @let m = item.message;
                  <article [class]="cx('message', { mine: item.mine, first: item.first, last: item.last, flash: highlight()?.id === m.id })" [pBind]="ptm('message')" [attr.data-message]="m.id">
                    @if (showAuthors() && !item.mine) {
                      <span [class]="cx('avatar')" [pBind]="ptm('avatar')">
                        @if (item.first) {
                          @if (ownAvatar(); as avatar) {
                            <ng-container [ngTemplateOutlet]="avatar" [ngTemplateOutletContext]="{ $implicit: view }" />
                          } @else {
                            <span [class]="cx('avatarText')" [pBind]="ptm('avatarText')" aria-hidden="true">{{ initial(item.author) }}</span>
                          }
                        }
                      </span>
                    }
                    <div [class]="cx('body')" [pBind]="ptm('body')">
                      <div [class]="cx('line')" [pBind]="ptm('line')">
                        <div [class]="cx('bubble', { deleted: m.deleted })" [pBind]="ptm('bubble')">
                          <ng-container [ngTemplateOutlet]="ownBubble() ?? defaultBubble" [ngTemplateOutletContext]="{ $implicit: view }" />
                        </div>
                        @if (!m.deleted && interactive()) {
                          <div [class]="cx('actions')" [pBind]="ptm('actions')">
                            <p-button type="button" size="small" severity="secondary" [rounded]="true" [text]="true" icon="pi pi-face-smile" [class]="cx('action')" [pt]="part('action')" [ariaLabel]="texts().react" (onClick)="picker.toggle($event)" />
                            <p-button type="button" size="small" severity="secondary" [rounded]="true" [text]="true" icon="pi pi-reply" [class]="cx('action')" [pt]="part('action')" [ariaLabel]="texts().reply" (onClick)="onReply.emit(m)" />
                          </div>
                          <p-popover #picker [ariaLabel]="texts().react">
                            <div [class]="cx('quick')" [pBind]="ptm('quick')">
                              @for (emoji of reactions(); track emoji) {
                                <button type="button" [class]="cx('quickItem', { on: reacted(m, emoji) })" [pBind]="ptm('quickItem')" [attr.aria-pressed]="reacted(m, emoji)" (click)="toggle(m, emoji); picker.hide()">{{ emoji }}</button>
                              }
                            </div>
                          </p-popover>
                        }
                      </div>
                      @if (m.reactions?.length && !m.deleted) {
                        <div [class]="cx('reactions')" [pBind]="ptm('reactions')">
                          @for (reaction of m.reactions; track reaction.emoji) {
                            <button
                              type="button"
                              [class]="cx('reaction', { mine: reaction.mine })"
                              [pBind]="ptm('reaction')"
                              [attr.aria-pressed]="reaction.mine"
                              [title]="(reaction.people ?? []).join(', ')"
                              [attr.aria-label]="fill('reaction', { emoji: reaction.emoji, count: reaction.count })"
                              [disabled]="!interactive()"
                              (click)="toggle(m, reaction.emoji)"
                            >
                              <span>{{ reaction.emoji }}</span>
                              @if (reaction.count > 1) {
                                <span [class]="cx('reactionCount')" [pBind]="ptm('reactionCount')">{{ reaction.count }}</span>
                              }
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </article>
                }
              }
            }
          </div>
        } @empty {
          @if (ownEmpty(); as empty) {
            <ng-container [ngTemplateOutlet]="empty" />
          } @else {
            <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
          }
        }
      }
    </div>
    @if (!atBottom()) {
      <div [class]="cx('latest')" [pBind]="ptm('latest')">
        <p-button type="button" size="small" severity="secondary" icon="pi pi-arrow-down" [label]="texts().latest" (onClick)="scrollToEnd()" />
      </div>
    }
  `,
  providers: [MessageThreadStyle, { provide: MESSAGE_THREAD_INSTANCE, useExisting: OxMessageThread }, { provide: PARENT_INSTANCE, useExisting: OxMessageThread }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMessageThread extends BaseComponent<MessageThreadPassThrough> {
  componentName = 'OxMessageThread';
  $pcOxMessageThread: OxMessageThread | undefined = inject(MESSAGE_THREAD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MessageThreadStyle);
  private readonly scope = inject(Injector);

  /** The messages in time order, oldest first. */
  readonly messages = input<readonly ThreadMessage[]>([]);
  /** Who wrote them: names for the authors, and the viewer's mention handle. */
  readonly people = input<readonly ThreadPerson[]>([]);
  /** The viewer's person id: their messages sit on the right. */
  readonly me = input('');
  /** Name and avatar above the first message of a run by someone else (a group); off for a two-person conversation. */
  readonly showAuthors = input(true, { transform: booleanAttribute });
  /** Messages from others that are new: the "new" divider goes before the first of them. */
  readonly unread = input(0);
  /** There are older messages to load: scrolling near the top reports `onLoadOlder`. */
  readonly hasOlder = input(false, { transform: booleanAttribute });
  /** Older messages are being loaded. */
  readonly loadingOlder = input(false, { transform: booleanAttribute });
  /** A message to bring into view (a search hit, a quote): the id, and a counter so the same one can be asked twice. */
  readonly highlight = input<{ readonly id: string; readonly at: number } | null>(null);
  /** Reactions offered under React. */
  readonly reactions = input<readonly string[]>(DEFAULT_MESSAGE_REACTIONS);
  /** Replying and reacting; off for a read-only thread. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** The locale of the times and day names. */
  readonly locale = input('en-GB');
  /** The time zone the day dividers and times are cut in; the browser's by default. */
  readonly timeZone = input(Intl.DateTimeFormat().resolvedOptions().timeZone);
  /** The clock in milliseconds, for "Today" and "Yesterday"; the current time when `null`. */
  readonly now = input<number | null>(null);
  /** The accessible name of the stream (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** The reader scrolled near the top and `hasOlder` is set: put older messages on top (the place is kept). */
  readonly onLoadOlder = output<void>();
  /** Reply was pressed on a message. */
  readonly onReply = output<ThreadMessage>();
  /** A reaction was pressed or picked: `on` says whether it should be added (`true`) or taken back. */
  readonly onReact = output<{ readonly message: ThreadMessage; readonly emoji: string; readonly on: boolean }>();
  /** The quote of an answer was pressed: the id of the quoted message. */
  readonly onQuoteOpen = output<string>();
  /** An attachment was pressed. */
  readonly onAttachmentOpen = output<ThreadAttachment>();

  /** `oxMessageBubble` as an input, for a wrapper that passes its own content on. */
  readonly bubbleTemplate = input<TemplateRef<MessageContext> | null>(null);
  /** `oxMessageText` as an input. */
  readonly textTemplate = input<TemplateRef<MessageContext> | null>(null);
  /** `oxMessageAvatar` as an input. */
  readonly avatarTemplate = input<TemplateRef<MessageAvatarContext> | null>(null);
  /** What replaces the messages, for a wrapper; the same as projecting `oxMessageState`. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  /** What replaces the text for no messages, as an input. */
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);

  private readonly bubbleSlot = contentChild(OxMessageBubble);
  private readonly textSlot = contentChild(OxMessageText);
  private readonly avatarSlot = contentChild(OxMessageAvatar);
  private readonly stateSlot = contentChild(OxMessageState);
  private readonly emptySlot = contentChild(OxMessageEmpty);
  protected readonly ownBubble = computed(() => this.bubbleTemplate() ?? this.bubbleSlot()?.template ?? null);
  protected readonly ownText = computed(() => this.textTemplate() ?? this.textSlot()?.template ?? null);
  protected readonly ownAvatar = computed(() => this.avatarTemplate() ?? this.avatarSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private stickToBottom = true;
  private keepFromBottom: number | null = null;
  /** The reader is at the end of the stream (within a few pixels). */
  protected readonly atBottom = signal(true);

  protected readonly names = computed(() => new Map(this.people().map((person) => [person.id, person.name])));
  protected readonly items = computed(() =>
    threadItems(this.messages(), {
      me: this.me(),
      names: this.names(),
      unread: this.unread(),
      dayOf: (iso) => dayKey(iso, this.timeZone()),
      relativeDay: (iso) => relativeDayOf(iso, this.now() ?? Date.now(), this.timeZone()),
    }),
  );
  /** A box for each day: its label stays on top while you scroll through it, and leaves with it. */
  protected readonly days = computed(() => threadDays(this.items()));
  private readonly timeFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { timeZone: this.timeZone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  private readonly dayFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { timeZone: this.timeZone(), weekday: 'short', day: 'numeric', month: 'short' }));

  constructor() {
    super();
    // After the messages render: stay at the end if the reader was there; keep the place when older ones arrive.
    effect(() => {
      this.items();
      untracked(() => {
        // The viewer's own new message always goes into view.
        if (this.messages().at(-1)?.authorId === this.me()) this.stickToBottom = true;
        afterNextRender(
          () => {
            const element = this.scroller()?.nativeElement;
            if (!element) return;
            if (this.keepFromBottom !== null) {
              element.scrollTop = element.scrollHeight - this.keepFromBottom;
              this.keepFromBottom = null;
            } else if (this.stickToBottom && !this.highlight()) {
              this.scrollToEnd();
            }
          },
          { injector: this.scope },
        );
      });
    });
    effect(() => {
      const target = this.highlight();
      this.items();
      if (!target) return;
      untracked(() =>
        afterNextRender(
          () => {
            const element = this.scroller()?.nativeElement.querySelector<HTMLElement>(`[data-message="${CSS.escape(target.id)}"]`);
            if (!element) return;
            this.stickToBottom = false;
            element.scrollIntoView({ block: 'center' });
          },
          { injector: this.scope },
        ),
      );
    });
  }

  /** Jumps to the newest message. */
  scrollToEnd(): void {
    const element = this.scroller()?.nativeElement;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    this.stickToBottom = true;
    this.atBottom.set(true);
  }

  protected onScroll(): void {
    const element = this.scroller()?.nativeElement;
    if (!element) return;
    const fromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    this.stickToBottom = fromBottom < STICK_PX;
    this.atBottom.set(fromBottom < STICK_PX);
    if (element.scrollTop < OLDER_PX && this.hasOlder() && !this.loadingOlder()) {
      this.keepFromBottom = element.scrollHeight - element.scrollTop;
      this.onLoadOlder.emit();
    }
  }

  protected viewOf(item: { message: ThreadMessage; mine: boolean; author: string; first: boolean; last: boolean }): MessageView {
    const message = item.message;
    return {
      message,
      mine: item.mine,
      first: item.first,
      last: item.last,
      author: item.author,
      showAuthor: this.showAuthors() && item.first && !item.mine,
      time: this.timeFormat().format(new Date(message.sentAt)),
      edited: message.edited && !message.deleted ? this.texts().edited : '',
      deletedText: this.texts().deleted,
      quote: message.replyTo ?? null,
      images: messageImages(message),
      files: messageFiles(message),
      openQuote: () => {
        if (message.replyTo) this.onQuoteOpen.emit(message.replyTo.id);
      },
      openAttachment: (file) => this.onAttachmentOpen.emit(file),
    };
  }

  protected toggle(message: ThreadMessage, emoji: string): void {
    this.onReact.emit({ message, emoji, on: !hasReacted(message, emoji) });
  }

  protected reacted(message: ThreadMessage, emoji: string): boolean {
    return hasReacted(message, emoji);
  }

  protected bytes(size: number | undefined): string {
    return formatBytes(size);
  }

  protected dayText(iso: string): string {
    return this.dayFormat().format(new Date(iso));
  }

  protected initial(name: string): string {
    return name.trim().charAt(0).toUpperCase();
  }

  protected fill(key: TextKey, params: Readonly<Record<string, string | number>>): string {
    return fill(this.texts()[key], params);
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof MessageThreadPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[MESSAGE_THREAD_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
