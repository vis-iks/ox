import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { NOTIFICATION_SEVERITY_ICONS, type NotificationBucket, type NotificationItem, type NotificationSeverity, formatRelativeTime, groupNotifications, sortNotifications, unreadCount } from './notification-list-model';
import { NotificationListStyle } from './notification-list-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface NotificationListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  count?: Record<string, unknown>;
  markAll?: Record<string, unknown>;
  body?: Record<string, unknown>;
  group?: Record<string, unknown>;
  groupText?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  text?: Record<string, unknown>;
  line?: Record<string, unknown>;
  title?: Record<string, unknown>;
  time?: Record<string, unknown>;
  message?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  severity?: Record<string, unknown>;
  srOnly?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `unreadCount` (`{count}`), `unread`,
 * `markAllRead`, `markRead`, `markUnread`, `empty` and the group headings `groupToday`,
 * `groupYesterday`, `groupEarlier`. The region's name, `label`, is spoken, so it is under `translation.aria`.
 */
export const NOTIFICATION_LIST_TRANSLATION_KEYS = {
  unreadCount: 'oxNotificationListUnreadCount',
  unread: 'oxNotificationListUnread',
  markAllRead: 'oxNotificationListMarkAllRead',
  markRead: 'oxNotificationListMarkRead',
  markUnread: 'oxNotificationListMarkUnread',
  empty: 'oxNotificationListEmpty',
  groupToday: 'oxNotificationListGroupToday',
  groupYesterday: 'oxNotificationListGroupYesterday',
  groupEarlier: 'oxNotificationListGroupEarlier',
  label: 'oxNotificationListLabel',
} as const;

type TextKey = keyof typeof NOTIFICATION_LIST_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  unreadCount: '{count} unread',
  unread: 'Unread',
  markAllRead: 'Mark all read',
  markRead: 'Mark as read',
  markUnread: 'Mark as unread',
  empty: 'No notifications.',
  groupToday: 'Today',
  groupYesterday: 'Yesterday',
  groupEarlier: 'Earlier',
  label: 'Notifications',
};

/** The clicked notification and the original click, so a wrapper can route it and keep new-tab behaviour. */
export interface NotificationOpenEvent {
  readonly item: NotificationItem;
  readonly event: MouseEvent;
}

/** A notification with its words resolved, for a template that draws it. */
export interface NotificationView {
  readonly item: NotificationItem;
  readonly unread: boolean;
  /** How long ago, in words (`5 min ago`). */
  readonly time: string;
  /** The tone. */
  readonly severity: NotificationSeverity;
  /** Icon classes of the severity or the item's own. */
  readonly icon: string;
  /** The severity in words for a screen reader, empty when the item has none. */
  readonly severityLabel: string;
  /** The word for "unread", to put in front of the title for a screen reader. */
  readonly unreadLabel: string;
  /** Where opening it goes, or `null`. */
  readonly href: string | null;
  /** Reports an open (`onOpen`); call it from the click and auxclick of your link. */
  readonly open: (event: MouseEvent) => void;
}
export interface NotificationItemContext {
  readonly $implicit: NotificationView;
}

/** A group with its heading resolved, for a template that draws the heading. */
export interface NotificationGroupView {
  /** `today`, `yesterday` or `earlier`. */
  readonly key: NotificationBucket;
  /** The heading in words. */
  readonly label: string;
  readonly count: number;
  readonly unread: number;
}
export interface NotificationGroupContext {
  readonly $implicit: NotificationGroupView;
}

/**
 * Draws a notification's text in place of the title line, the body and the meta line. The row, the
 * unread dot and the read toggle stay (and so does their keyboard use); `open` reports a click.
 */
@Directive({ selector: 'ng-template[oxNotificationItem]' })
export class OxNotificationItem {
  readonly template = inject<TemplateRef<NotificationItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNotificationItem, context: unknown): context is NotificationItemContext {
    void context;
    return true;
  }
}

/** Draws a group's heading text. The heading element and its link to the list stay. */
@Directive({ selector: 'ng-template[oxNotificationGroup]' })
export class OxNotificationGroup {
  readonly template = inject<TemplateRef<NotificationGroupContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNotificationGroup, context: unknown): context is NotificationGroupContext {
    void context;
    return true;
  }
}

/** What stands in place of the list (a skeleton while loading, an error message). The header stays and works. */
@Directive({ selector: 'ng-template[oxNotificationState]' })
export class OxNotificationState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNotificationState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

/** What stands in place of the text for no notifications (an illustration, a hint). */
@Directive({ selector: 'ng-template[oxNotificationEmpty]' })
export class OxNotificationEmpty {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNotificationEmpty, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const NOTIFICATION_LIST_INSTANCE = new InjectionToken<OxNotificationList>('NOTIFICATION_LIST_INSTANCE');
let instances = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A notification list: newest first, grouped under Today, Yesterday and Earlier, with read and
 * unread rows, a count, "mark all read" and a toggle per row. It is controlled: you own the items
 * and what the events do. A row with an `href` has a real link as its title, and `onOpen` reports
 * the click so you can route it. The row's text (`oxNotificationItem`), a group's heading, the state
 * of the list and the empty text are slots.
 *
 * ```html
 * <ox-notification-list [items]="items()" (onMarkRead)="read($event)" (onMarkAllRead)="readAll()" />
 * ```
 */
@Component({
  selector: 'ox-notification-list',
  imports: [Bind, NgTemplateOutlet, ButtonModule, Tooltip],
  template: `
    <ng-template #defaultItem let-view>
      <div [class]="cx('line')" [pBind]="ptm('line')">
        @if (view.href) {
          <a [class]="cx('title')" [pBind]="ptm('title')" [attr.href]="view.href" (click)="view.open($event)" (auxclick)="view.open($event)">
            @if (view.unread) {
              <span [class]="cx('srOnly')" [pBind]="ptm('srOnly')">{{ view.unreadLabel }}: </span>
            }
            {{ view.item.title }}
          </a>
        } @else {
          <span [class]="cx('title')" [pBind]="ptm('title')">
            @if (view.unread) {
              <span [class]="cx('srOnly')" [pBind]="ptm('srOnly')">{{ view.unreadLabel }}: </span>
            }
            {{ view.item.title }}
          </span>
        }
        <time [class]="cx('time')" [pBind]="ptm('time')" [attr.datetime]="view.item.time">{{ view.time }}</time>
      </div>
      @if (view.item.body) {
        <p [class]="cx('message')" [pBind]="ptm('message')">{{ view.item.body }}</p>
      }
      @if (view.item.severity || view.item.source || view.item.icon) {
        <span [class]="cx('meta')" [pBind]="ptm('meta')">
          <i [class]="cx('severity', { severity: view.severity }) + ' ' + view.icon" [pBind]="ptm('severity')" aria-hidden="true"></i>
          @if (view.severityLabel) {
            <span [class]="cx('srOnly')" [pBind]="ptm('srOnly')">{{ view.severityLabel }} · </span>
          }
          {{ view.item.source }}
        </span>
      }
    </ng-template>

      @if (showHeader()) {
        <header [class]="cx('header')" [pBind]="ptm('header')">
          <span [class]="cx('count')" [pBind]="ptm('count')">{{ unreadText() }}</span>
          <p-button
            type="button"
            size="small"
            severity="secondary"
            icon="pi pi-check-square"
            [text]="true"
            [class]="cx('markAll')"
            [pt]="part('markAll')"
            [label]="texts().markAllRead"
            [disabled]="unread() === 0"
            (onClick)="onMarkAllRead.emit()"
          />
        </header>
      }

      <div [class]="cx('body')" [pBind]="ptm('body')">
        @if (ownState(); as state) {
          <ng-container [ngTemplateOutlet]="state" />
        } @else {
          @for (group of groups(); track group.key) {
            <section [attr.aria-labelledby]="groupId(group.key)">
              @if (group.label !== null) {
                <h3 [class]="cx('group')" [pBind]="ptm('group')" [id]="groupId(group.key)">
                  @if (ownGroup(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: groupView(group) }" />
                  } @else {
                    <span [class]="cx('groupText')" [pBind]="ptm('groupText')">{{ group.label }}</span>
                  }
                </h3>
              }
              <ul [class]="cx('list')" [pBind]="ptm('list')">
                @for (item of group.items; track item.id) {
                  <li [class]="cx('item', { unread: !item.read })" [pBind]="ptm('item')">
                    <span [class]="cx('dot')" [pBind]="ptm('dot')" aria-hidden="true"></span>
                    <div [class]="cx('text')" [pBind]="ptm('text')">
                      <ng-container [ngTemplateOutlet]="ownItem() ?? defaultItem" [ngTemplateOutletContext]="{ $implicit: viewOf(item) }" />
                    </div>
                    <p-button
                      type="button"
                      size="small"
                      severity="secondary"
                      [rounded]="true"
                      [text]="true"
                      [icon]="item.read ? 'pi pi-envelope' : 'pi pi-check'"
                      [class]="cx('toggle')"
                      [pt]="part('toggle')"
                      [ariaLabel]="item.read ? texts().markUnread : texts().markRead"
                      [pTooltip]="item.read ? texts().markUnread : texts().markRead"
                      tooltipPosition="top"
                      [showDelay]="150"
                      (onClick)="toggle(item)"
                    />
                  </li>
                }
              </ul>
            </section>
          } @empty {
            @if (ownEmpty(); as empty) {
              <ng-container [ngTemplateOutlet]="empty" />
            } @else {
              <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
            }
          }
        }
      </div>
  `,
  providers: [NotificationListStyle, { provide: NOTIFICATION_LIST_INSTANCE, useExisting: OxNotificationList }, { provide: PARENT_INSTANCE, useExisting: OxNotificationList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'region', '[attr.aria-label]': 'ariaLabel() ?? texts().label' },
  hostDirectives: [Bind],
})
export class OxNotificationList extends BaseComponent<NotificationListPassThrough> {
  componentName = 'OxNotificationList';
  $pcOxNotificationList: OxNotificationList | undefined = inject(NOTIFICATION_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(NotificationListStyle);

  /** The notifications, in any order; they are shown newest first. */
  readonly items = input<readonly NotificationItem[]>([]);
  /** The clock in milliseconds, for "5 min ago" and the day groups; the current time when `null`. */
  readonly now = input<number | null>(null);
  /** The locale of the relative times. */
  readonly locale = input('en-GB');
  /** The time zone the day groups are cut in; the browser's by default. */
  readonly timeZone = input(Intl.DateTimeFormat().resolvedOptions().timeZone);
  /** Groups under Today, Yesterday and Earlier; off shows one list. */
  readonly grouped = input(true, { transform: booleanAttribute });
  /** The bar with the unread count and "mark all read". */
  readonly showHeader = input(true, { transform: booleanAttribute });
  /** The accessible name of the region (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** The read toggle of an unread notification. */
  readonly onMarkRead = output<NotificationItem>();
  /** The read toggle of a read notification. */
  readonly onMarkUnread = output<NotificationItem>();
  /** "Mark all read" was pressed. */
  readonly onMarkAllRead = output<void>();
  /** The link of a notification was clicked; route it from here and keep new-tab clicks working. */
  readonly onOpen = output<NotificationOpenEvent>();

  /** `oxNotificationItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<NotificationItemContext> | null>(null);
  /** `oxNotificationGroup` as an input. */
  readonly groupTemplate = input<TemplateRef<NotificationGroupContext> | null>(null);
  /** What replaces the list, for a wrapper; the same as projecting `oxNotificationState`. The header stays. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  /** What replaces the text for no notifications, as an input. */
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);

  private readonly itemSlot = contentChild(OxNotificationItem);
  private readonly groupSlot = contentChild(OxNotificationGroup);
  private readonly stateSlot = contentChild(OxNotificationState);
  private readonly emptySlot = contentChild(OxNotificationEmpty);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemSlot()?.template ?? null);
  protected readonly ownGroup = computed(() => this.groupTemplate() ?? this.groupSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly instanceId = `ox-notification-list-${++instances}`;
  private readonly clock = computed(() => this.now() ?? Date.now());
  protected readonly unread = computed(() => unreadCount(this.items()));
  protected readonly unreadText = computed(() => fill(this.texts().unreadCount, { count: this.unread() }));
  protected readonly groups = computed(() => {
    const texts = this.texts();
    if (!this.grouped()) {
      const items = sortNotifications(this.items());
      return items.length ? [{ key: 'today' as NotificationBucket, label: null as string | null, items }] : [];
    }
    const label: Record<NotificationBucket, string> = { today: texts.groupToday, yesterday: texts.groupYesterday, earlier: texts.groupEarlier };
    return groupNotifications(this.items(), this.clock(), this.timeZone()).map((group) => ({ ...group, label: label[group.key] as string | null }));
  });

  protected groupId(key: string): string {
    return `${this.instanceId}-group-${key}`;
  }

  protected groupView(group: { key: NotificationBucket; label: string | null; items: readonly NotificationItem[] }): NotificationGroupView {
    return { key: group.key, label: group.label ?? '', count: group.items.length, unread: unreadCount(group.items) };
  }

  /** A notification's view: the relative time, the tone and icon, the words for a screen reader. */
  protected viewOf(item: NotificationItem): NotificationView {
    const severity = item.severity ?? 'info';
    return {
      item,
      unread: !item.read,
      time: formatRelativeTime(Date.parse(item.time), this.clock(), this.locale(), this.timeZone()),
      severity,
      icon: item.icon ?? NOTIFICATION_SEVERITY_ICONS[severity],
      severityLabel: item.severityLabel ?? '',
      unreadLabel: this.texts().unread,
      href: item.href ?? null,
      open: (event) => this.onOpen.emit({ item, event }),
    };
  }

  protected toggle(item: NotificationItem): void {
    if (item.read) this.onMarkUnread.emit(item);
    else this.onMarkRead.emit(item);
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof NotificationListPassThrough): { root: Record<string, unknown> } {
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
      const value = (key === 'label' ? aria : translation)[NOTIFICATION_LIST_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
