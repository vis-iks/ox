import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, Injector, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { map } from 'rxjs';
import { type ThreadMessage, dayKey, relativeDayOf, threadDays, threadItems } from './message-thread-model';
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
  empty?: Record<string, unknown>;
  latest?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `loadingOlder`, `today`, `yesterday`,
 * `unread` (`{count}` new messages), `unreadOne`, `empty` and `latest`. The stream's name, `label`, is under
 * `translation.aria`.
 */
export const MESSAGE_THREAD_TRANSLATION_KEYS = {
  loadingOlder: 'oxMessageThreadLoadingOlder',
  today: 'oxMessageThreadToday',
  yesterday: 'oxMessageThreadYesterday',
  unread: 'oxMessageThreadUnread',
  unreadOne: 'oxMessageThreadUnreadOne',
  empty: 'oxMessageThreadEmpty',
  latest: 'oxMessageThreadLatest',
  label: 'oxMessageThreadLabel',
} as const;

type TextKey = keyof typeof MESSAGE_THREAD_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  loadingOlder: 'Loading older messages…',
  today: 'Today',
  yesterday: 'Yesterday',
  unread: '{count} new messages',
  unreadOne: '1 new message',
  empty: 'No messages yet.',
  latest: 'Latest',
  label: 'Messages',
};

/** Closer than this to the bottom counts as "at the bottom": new messages keep it there. */
const STICK_PX = 80;
/** Closer than this to the top asks for the page before. */
const OLDER_PX = 200;

/** What the template of a message gets. */
export interface MessageContext<T extends ThreadMessage = ThreadMessage> {
  readonly $implicit: T;
  /** It is the viewer's. */
  readonly mine: boolean;
  /** First of a run by one author. */
  readonly first: boolean;
  /** Last of a run by one author. */
  readonly last: boolean;
}

/** Draws a message: an `ox-message-bubble`, or anything else. Give it the messages (`[oxMessage]="messages()"`) and `let-message` has their type. */
@Directive({ selector: 'ng-template[oxMessage]' })
export class OxMessage<T extends ThreadMessage = ThreadMessage> {
  readonly template = inject<TemplateRef<MessageContext<T>>>(TemplateRef);
  /** The messages, only for their type. */
  readonly oxMessage = input<readonly T[] | ''>('');
  static ngTemplateContextGuard<T extends ThreadMessage>(_directive: OxMessage<T>, context: unknown): context is MessageContext<T> {
    void context;
    return true;
  }
}

/** What stands there while there are no messages: a skeleton while they load, an error, or your own text. */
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
 * The scrolling list of a conversation, in time order: a divider per day and one where the new
 * messages start, system notes in the middle, and your template for each message, with whose it is and
 * where it stands in a run by one author. It follows new messages down unless the reader scrolled up,
 * keeps the reader's place when older messages are put on top (`onLoadOlder` near the top), brings a
 * message into view (`highlight`), and offers "Latest" when scrolled up. It draws no message itself:
 * `ox-message-bubble` and `ox-reactions` are made to go in it.
 *
 * ```html
 * <ox-message-thread [messages]="messages()" me="me">
 *   <ng-template [oxMessage]="messages()" let-message let-mine="mine" let-first="first" let-last="last">
 *     <ox-message-bubble [text]="message.text" [mine]="mine" [first]="first" [last]="last" />
 *   </ng-template>
 * </ox-message-thread>
 * ```
 */
@Component({
  selector: 'ox-message-thread',
  imports: [Bind, NgTemplateOutlet, ButtonModule, SpinnerIcon],
  template: `
    <div #scroller [class]="cx('scroll')" [pBind]="ptm('scroll')" (scroll)="onScroll()" role="log" aria-live="polite" [attr.aria-label]="ariaLabel() ?? texts().label">
      @if (loadingOlder()) {
        <p [class]="cx('older')" [pBind]="ptm('older')" role="status"><svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg>{{ texts().loadingOlder }}</p>
      }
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
                  <span [class]="cx('unreadText')" [pBind]="ptm('unreadText')">{{ fill(item.count === 1 ? 'unreadOne' : 'unread', { count: item.count }) }}</span>
                </div>
              }
              @case ('system') {
                <p [class]="cx('note')" [pBind]="ptm('note')">{{ item.text }}</p>
              }
              @case ('message') {
                <article [class]="cx('message', { first: item.first, flash: highlight()?.id === item.message.id })" [pBind]="ptm('message')" [attr.data-message]="item.message.id">
                  @if (ownMessage(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item.message, mine: item.mine, first: item.first, last: item.last }" />
                  }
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
export class OxMessageThread<T extends ThreadMessage = ThreadMessage> extends BaseComponent<MessageThreadPassThrough> {
  componentName = 'OxMessageThread';
  $pcOxMessageThread: OxMessageThread | undefined = inject(MESSAGE_THREAD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MessageThreadStyle);
  private readonly scope = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** The messages in time order, oldest first. */
  readonly messages = input<readonly T[]>([]);
  /** The viewer's id, to tell their messages (`mine`) from the others'. */
  readonly me = input('');
  /** Messages from others that are new: the "new" divider goes before the first of them. */
  readonly unread = input(0);
  /** There are older messages to load: scrolling near the top reports `onLoadOlder`. */
  readonly hasOlder = input(false, { transform: booleanAttribute });
  /** Older messages are being loaded. */
  readonly loadingOlder = input(false, { transform: booleanAttribute });
  /** A message to bring into view (a search hit, a quote): the id, and a counter so the same one can be asked twice. */
  readonly highlight = input<{ readonly id: string; readonly at: number } | null>(null);
  /** The locale of the day names. */
  readonly locale = input('en-GB');
  /** The time zone the days are cut in; the browser's by default. */
  readonly timeZone = input(Intl.DateTimeFormat().resolvedOptions().timeZone);
  /** The clock in milliseconds, for "Today" and "Yesterday"; the current time when `null`. */
  readonly now = input<number | null>(null);
  /** The accessible name of the stream (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** The reader scrolled near the top and `hasOlder` is set: put older messages on top (the place is kept). */
  readonly onLoadOlder = output<void>();

  /** `oxMessage` as an input, for a wrapper that passes its own content on. */
  readonly messageTemplate = input<TemplateRef<MessageContext<T>> | null>(null);
  /** `oxMessageEmpty` as an input. */
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);

  private readonly messageSlot = contentChild<OxMessage<T>>(OxMessage);
  private readonly emptySlot = contentChild(OxMessageEmpty);
  protected readonly ownMessage = computed(() => this.messageTemplate() ?? this.messageSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly stickToBottom = signal(true);
  private readonly keepFromBottom = signal<number | null>(null);
  private readonly lastId = signal<string | null>(null);
  /** The highlight that was brought into view: a new message must not scroll back to it. */
  private readonly shown = signal<{ readonly id: string } | null>(null);
  /** The reader is at the end of the stream (within a few pixels). */
  protected readonly atBottom = signal(true);

  protected readonly items = computed(() =>
    threadItems(this.messages(), {
      me: this.me(),
      unread: this.unread(),
      dayOf: (iso) => dayKey(iso, this.timeZone()),
      relativeDay: (iso) => relativeDayOf(iso, this.now() ?? Date.now(), this.timeZone()),
    }),
  );
  /** A box for each day: its label stays on top while you scroll through it, and leaves with it. */
  protected readonly days = computed(() => threadDays(this.items()));
  private readonly dayFormat = computed(() => new Intl.DateTimeFormat(this.locale(), { timeZone: this.timeZone(), weekday: 'short', day: 'numeric', month: 'short' }));

  constructor() {
    super();
    afterNextRender(() => this.followSize());
    // After the messages render: stay at the end if the reader was there; keep the place when older ones arrive.
    effect(() => {
      this.items();
      untracked(() => {
        // The viewer's own new message always goes into view; a change to an older one moves nothing.
        const last = this.messages().at(-1);
        if (last && last.id !== this.lastId() && last.authorId === this.me()) this.stickToBottom.set(true);
        this.lastId.set(last?.id ?? null);
        afterNextRender(
          () => {
            const element = this.scroller()?.nativeElement;
            if (!element) return;
            const keep = this.keepFromBottom();
            if (keep !== null) {
              element.scrollTop = element.scrollHeight - keep;
              this.keepFromBottom.set(null);
            } else if (this.stickToBottom()) {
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
      if (!target || target === untracked(this.shown)) return;
      untracked(() =>
        afterNextRender(
          () => {
            const element = this.scroller()?.nativeElement.querySelector<HTMLElement>(`[data-message="${CSS.escape(target.id)}"]`);
            if (!element) return;
            this.shown.set(target);
            this.stickToBottom.set(false);
            element.scrollIntoView({ block: 'center' });
          },
          { injector: this.scope },
        ),
      );
    });
  }

  /** A field that grows under it, or a hidden part that shows again, keeps the reader at the end. */
  private followSize(): void {
    const element = this.scroller()?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (this.stickToBottom() && this.keepFromBottom() === null) this.scrollToEnd();
    });
    observer.observe(element);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  /** Jumps to the newest message. */
  scrollToEnd(): void {
    const element = this.scroller()?.nativeElement;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    this.stickToBottom.set(true);
    this.atBottom.set(true);
  }

  protected onScroll(): void {
    const element = this.scroller()?.nativeElement;
    if (!element) return;
    const fromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    this.stickToBottom.set(fromBottom < STICK_PX);
    this.atBottom.set(fromBottom < STICK_PX);
    if (element.scrollTop < OLDER_PX && this.hasOlder() && !this.loadingOlder()) {
      this.keepFromBottom.set(element.scrollHeight - element.scrollTop);
      this.onLoadOlder.emit();
    }
  }

  protected dayText(iso: string): string {
    return this.dayFormat().format(new Date(iso));
  }

  protected fill(key: TextKey, params: Readonly<Record<string, string | number>>): string {
    return fill(this.texts()[key], params);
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
