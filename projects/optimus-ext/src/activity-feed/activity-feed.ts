import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Avatar } from '@openng/optimus-ui/avatar';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { map } from 'rxjs';
import { type OxActivityItem, type OxActivityView, activityGroups, activityInitials } from './activity-feed-model';
import { ActivityFeedStyle } from './activity-feed-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ActivityFeedPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  day?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  avatar?: Record<string, unknown>;
  system?: Record<string, unknown>;
  text?: Record<string, unknown>;
  line?: Record<string, unknown>;
  actor?: Record<string, unknown>;
  entity?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  time?: Record<string, unknown>;
}

/** The texts it shows, top-level keys of Optimus's `translation`: the names of the two named days and the empty feed. */
export const ACTIVITY_FEED_TRANSLATION_KEYS = {
  today: 'oxActivityFeedToday',
  yesterday: 'oxActivityFeedYesterday',
  empty: 'oxActivityFeedEmpty',
} as const;

const DEFAULT_TEXTS = { today: 'Today', yesterday: 'Yesterday', empty: 'No activity yet.' };

/** What a link press reports. */
export interface OxActivityLinkEvent<T = unknown> {
  readonly item: OxActivityItem<T>;
  /** Which link of the item. */
  readonly target: 'actor' | 'entity';
  readonly href: string;
  /** Call `preventDefault()` to follow the link yourself (a router). */
  readonly originalEvent: MouseEvent;
}

/** What the line and avatar templates get: the item with its times worked out. */
export interface ActivityViewContext {
  readonly $implicit: OxActivityView;
}

/** Draws an item's text, in place of "who did what to what" and its detail. The time stays at the end of the row. */
@Directive({ selector: 'ng-template[oxActivityLine]' })
export class OxActivityLine {
  readonly template = inject<TemplateRef<ActivityViewContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxActivityLine, context: unknown): context is ActivityViewContext {
    void context;
    return true;
  }
}

/** Draws a person's avatar, in place of the default (an avatar with a presence dot). Rows of the system (with an `icon`) keep their icon, and the thread between rows stays. */
@Directive({ selector: 'ng-template[oxActivityAvatar]' })
export class OxActivityAvatar {
  readonly template = inject<TemplateRef<ActivityViewContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxActivityAvatar, context: unknown): context is ActivityViewContext {
    void context;
    return true;
  }
}

const ACTIVITY_FEED_INSTANCE = new InjectionToken<OxActivityFeed>('ACTIVITY_FEED_INSTANCE');

/**
 * A feed of who did what, newest first, grouped by day (*Today*, *Yesterday*, then dates). Each item
 * has an avatar (or an icon for the system), a line of actor, action and entity, an optional detail
 * and a relative time with the exact time as its hint. Names and entities are real links when they
 * have an `href`; `onLink` lets an app route them. Loading, empty and error states are built in.
 * Days and times are said with `Intl`, in `locale` and `timeZone`.
 *
 * ```html
 * <ox-activity-feed [items]="items()" [now]="now" locale="en" timeZone="Europe/Amsterdam" />
 * ```
 */
@Component({
  selector: 'ox-activity-feed',
  imports: [Bind, Avatar, NgTemplateOutlet, OxEmptyState, OxNameColor, Tooltip],
  template: `
    @if (loading()) {
      <ox-empty-state kind="loading" [lines]="3" [compact]="true" />
    } @else if (error()) {
      <ox-empty-state kind="error" [compact]="true" [text]="error()" [showActionButton]="false" />
    } @else if (groups().length === 0) {
      <ox-empty-state kind="empty" [compact]="true" icon="pi pi-history" [title]="emptyText() ?? texts().empty" />
    } @else {
      @for (group of groups(); track group.key) {
        <section [class]="cx('group')" [pBind]="ptm('group')" [attr.aria-label]="group.label">
          <h4 [class]="cx('day')" [pBind]="ptm('day')">{{ group.label }}</h4>
          <ol [class]="cx('list')" [pBind]="ptm('list')">
            @for (view of group.views; track view.item.id) {
              <li [class]="cx('item')" [pBind]="ptm('item')">
                @if (view.item.icon) {
                  <span [class]="cx('system')" [pBind]="ptm('system')" aria-hidden="true"><i [class]="view.item.icon"></i></span>
                } @else if (ownAvatar(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                } @else {
                  <p-avatar [styleClass]="cx('avatar')" [pt]="{ root: ptm('avatar') }" shape="circle" [image]="view.item.actor.image ?? undefined" [label]="view.item.actor.image ? undefined : initials(view.item.actor.name)" [oxNameColor]="view.item.actor.image ? null : view.item.actor.name" [ariaLabel]="view.item.actor.name" role="img" />
                }
                <div [class]="cx('text')" [pBind]="ptm('text')">
                  @if (ownLine(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                  } @else {
                    <p [class]="cx('line')" [pBind]="ptm('line')">
                      @if (view.item.actor.href; as href) {
                        <a [class]="cx('actor', { link: true })" [pBind]="ptm('actor')" [attr.href]="href" (click)="follow($event, view, 'actor', href)">{{ view.item.actor.name }}</a>
                      } @else {
                        <strong [class]="cx('actor', { link: false })" [pBind]="ptm('actor')">{{ view.item.actor.name }}</strong>
                      }
                      {{ ' ' + view.item.action + ' ' }}
                      @if (view.item.entity; as entity) {
                        @if (entity.href) {
                          <a [class]="cx('entity', { link: true })" [pBind]="ptm('entity')" [attr.href]="entity.href" (click)="follow($event, view, 'entity', entity.href)">{{ entity.label }}</a>
                        } @else {
                          <span [class]="cx('entity', { link: false })" [pBind]="ptm('entity')">{{ entity.label }}</span>
                        }
                      }
                    </p>
                    @if (view.item.detail) {
                      <p [class]="cx('detail')" [pBind]="ptm('detail')">{{ view.item.detail }}</p>
                    }
                  }
                </div>
                <time [class]="cx('time')" [pBind]="ptm('time')" tabindex="0" [attr.datetime]="view.iso" [pTooltip]="view.exact">{{ view.relative }}</time>
              </li>
            }
          </ol>
        </section>
      }
    }
  `,
  providers: [ActivityFeedStyle, { provide: ACTIVITY_FEED_INSTANCE, useExisting: OxActivityFeed }, { provide: PARENT_INSTANCE, useExisting: OxActivityFeed }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxActivityFeed extends BaseComponent<ActivityFeedPassThrough> {
  componentName = 'OxActivityFeed';
  $pcOxActivityFeed: OxActivityFeed | undefined = inject(ACTIVITY_FEED_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ActivityFeedStyle);

  /** What happened, in any order; the feed sorts it. */
  readonly items = input<readonly OxActivityItem[]>([]);
  /** The clock relative times and days are measured against, in epoch milliseconds; the real one, refreshed every minute, by default. */
  readonly now = input<number | null>(null);
  /** The language of the days, the relative times and the exact times. */
  readonly locale = input('en');
  /** The zone days are grouped in and exact times are shown in; the viewer's own by default. */
  readonly timeZone = input(Intl.DateTimeFormat().resolvedOptions().timeZone);
  /** Shows the loading state instead of the items. */
  readonly loading = input(false);
  /** A failure text (already translated); shows the error state. */
  readonly error = input<string | null>(null);
  /** Replaces *No activity yet.* (already translated). */
  readonly emptyText = input<string | null>(null);
  /** `oxActivityLine` as an input, for a wrapper that passes its own content on. */
  readonly lineTemplate = input<TemplateRef<ActivityViewContext> | null>(null);
  /** `oxActivityAvatar` as an input, for a wrapper that passes its own content on. */
  readonly avatarTemplate = input<TemplateRef<ActivityViewContext> | null>(null);

  /** A name or an entity was pressed. Call `originalEvent.preventDefault()` to route it yourself. */
  readonly onLink = output<OxActivityLinkEvent>();

  private readonly lineSlot = contentChild(OxActivityLine);
  private readonly avatarSlot = contentChild(OxActivityAvatar);
  protected readonly ownLine = computed(() => this.lineTemplate() ?? this.lineSlot()?.template ?? null);
  protected readonly ownAvatar = computed(() => this.avatarTemplate() ?? this.avatarSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** Bumped every minute while the clock is the real one. */
  private readonly tick = signal(0);
  private readonly clock = computed(() => {
    this.tick();
    return this.now() ?? Date.now();
  });
  protected readonly groups = computed(() => {
    const texts = this.texts();
    return activityGroups(this.items(), { now: this.clock(), timeZone: this.timeZone(), locale: this.locale(), labels: texts });
  });

  constructor() {
    super();
    effect((onCleanup) => {
      if (this.now() !== null) return;
      const timer = setInterval(() => this.tick.update((value) => value + 1), 60_000);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected initials(name: string): string {
    return activityInitials(name);
  }

  protected follow(event: MouseEvent, view: OxActivityView, target: 'actor' | 'entity', href: string): void {
    this.onLink.emit({ item: view.item, target, href, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): typeof DEFAULT_TEXTS {
    const top = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const read = (name: keyof typeof DEFAULT_TEXTS): string => {
      const value = top[ACTIVITY_FEED_TRANSLATION_KEYS[name]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[name];
    };
    return { today: read('today'), yesterday: read('yesterday'), empty: read('empty') };
  }
}

/** Everything of `ox-activity-feed`, for a standalone component's `imports`. */
export const OX_ACTIVITY_FEED_IMPORTS = [OxActivityFeed, OxActivityLine, OxActivityAvatar] as const;
