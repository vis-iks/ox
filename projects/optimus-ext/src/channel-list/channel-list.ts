import { type CdkDragDrop, CdkDropListGroup, DragDropModule } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Badge } from '@openng/optimus-ui/badge';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type Channel, type ChannelGroup, type ChannelMove, shownChannels, unreadIn } from './channel-list-model';
import { ChannelListStyle } from './channel-list-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ChannelListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  chevron?: Record<string, unknown>;
  items?: Record<string, unknown>;
  channel?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  name?: Record<string, unknown>;
  dot?: Record<string, unknown>;
}

/** The texts it speaks, as keys of Optimus's `translation.aria`: `label`, `unread`, `mentions` (`{count}`) and `muted`. */
export const CHANNEL_LIST_TRANSLATION_KEYS = { label: 'oxChannelListLabel', unread: 'oxChannelListUnread', mentions: 'oxChannelListMentions', muted: 'oxChannelListMuted' } as const;

type Texts = Readonly<Record<keyof typeof CHANNEL_LIST_TRANSLATION_KEYS, string>>;
const DEFAULT_TEXTS: Texts = { label: 'Channels', unread: 'unread', mentions: '{count} mentions', muted: 'muted' };

function readTexts(aria: unknown): Texts {
  const own = (aria ?? {}) as Readonly<Record<string, string | undefined>>;
  const read = (key: keyof Texts): string => own[CHANNEL_LIST_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key];
  return { label: read('label'), unread: read('unread'), mentions: read('mentions'), muted: read('muted') };
}

/** What a template at a channel's end gets. */
export interface ChannelContext {
  readonly $implicit: Channel;
  readonly selected: boolean;
}

/** Draws something at the end of a channel's row, in place of its dot or count: who is in a call. */
@Directive({ selector: 'ng-template[oxChannelEnd]' })
export class OxChannelEnd {
  readonly template = inject<TemplateRef<ChannelContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxChannelEnd, context: unknown): context is ChannelContext {
    void context;
    return true;
  }
}

/** Draws something under a channel's row: the people who are in the call. */
@Directive({ selector: 'ng-template[oxChannelUnder]' })
export class OxChannelUnder {
  readonly template = inject<TemplateRef<ChannelContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxChannelUnder, context: unknown): context is ChannelContext {
    void context;
    return true;
  }
}

/** What a template at a heading's end gets. */
export interface ChannelGroupContext {
  readonly $implicit: ChannelGroup;
}

/** Draws something at the end of a heading, beside its fold button: a button that adds a channel. */
@Directive({ selector: 'ng-template[oxChannelGroupEnd]' })
export class OxChannelGroupEnd {
  readonly template = inject<TemplateRef<ChannelGroupContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxChannelGroupEnd, context: unknown): context is ChannelGroupContext {
    void context;
    return true;
  }
}

const CHANNEL_LIST_INSTANCE = new InjectionToken<OxChannelList>('CHANNEL_LIST_INSTANCE');

/**
 * The channels of a team, in groups that fold: what is new is bold with a dot, being named has a
 * count, and a muted one is faint. A folded group keeps showing the open channel and what asks for
 * attention, so folding never hides news. With `reorderable` a channel can be dragged to another place or
 * group; `onMove` says where it went and `moveChannel` gives the new groups. Offer the same in a menu, for the keyboard.
 *
 * ```html
 * <ox-channel-list [groups]="groups()" [(selectedId)]="open" />
 * ```
 */
@Component({
  selector: 'ox-channel-list',
  imports: [Badge, Bind, DragDropModule, NgTemplateOutlet],
  template: `
    @for (view of views(); track view.group.id) {
      <div [class]="cx('group', { folded: view.folded })" [pBind]="ptm('group')">
        @if (view.group.label) {
          <div [class]="cx('header')" [attr.data-group]="view.group.id">
            <button type="button" [class]="cx('heading')" [pBind]="ptm('heading')" [attr.aria-expanded]="!view.folded" (click)="toggle(view.group.id)">
              <i [class]="cx('chevron')" [pBind]="ptm('chevron')" aria-hidden="true"></i>
              {{ view.group.label }}
            </button>
            @if (groupEnd(); as end) {
              <ng-container [ngTemplateOutlet]="end.template" [ngTemplateOutletContext]="{ $implicit: view.group }" />
            }
          </div>
        }
        <ul [class]="cx('items')" [pBind]="ptm('items')" [attr.aria-label]="view.group.label ?? null" cdkDropList [cdkDropListData]="view.group" [cdkDropListDisabled]="!reorderable()" (cdkDropListDropped)="drop($event)">
          @for (channel of view.channels; track channel.id) {
            @let selected = channel.id === selectedId();
            <li cdkDrag cdkDragLockAxis="y" [cdkDragData]="channel" [cdkDragDisabled]="!reorderable() || view.folded" [cdkDragStartDelay]="{ touch: 300, mouse: 0 }">
              <button type="button" [attr.data-channel]="channel.id" [class]="cx('channel', { channel, selected })" [pBind]="ptm('channel')" [attr.aria-current]="selected ? 'true' : null" [attr.aria-label]="spoken(channel)" (click)="choose(channel)">
                @if (channel.icon) {
                  <i [class]="cx('icon') + ' ' + channel.icon" [style.color]="channel.color" [pBind]="ptm('icon')" aria-hidden="true"></i>
                }
                <span [class]="cx('name')" [pBind]="ptm('name')">{{ channel.name }}</span>
                @if (ownEnd(); as end) {
                  <ng-container [ngTemplateOutlet]="end" [ngTemplateOutletContext]="{ $implicit: channel, selected }" />
                } @else if (channel.mentions) {
                  <p-badge severity="danger" [value]="channel.mentions" />
                } @else if (attention(channel)) {
                  <span [class]="cx('dot')" [pBind]="ptm('dot')"></span>
                }
              </button>
              @if (under(); as slot) {
                <ng-container [ngTemplateOutlet]="slot.template" [ngTemplateOutletContext]="{ $implicit: channel, selected }" />
              }
            </li>
          }
        </ul>
      </div>
    }
  `,
  providers: [ChannelListStyle, { provide: CHANNEL_LIST_INSTANCE, useExisting: OxChannelList }, { provide: PARENT_INSTANCE, useExisting: OxChannelList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'navigation', '[attr.aria-label]': 'ariaLabel() ?? texts().label' },
  hostDirectives: [Bind, CdkDropListGroup],
})
export class OxChannelList extends BaseComponent<ChannelListPassThrough> {
  componentName = 'OxChannelList';
  $pcOxChannelList: OxChannelList | undefined = inject(CHANNEL_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ChannelListStyle);

  /** The channels under their headings, in the order they are shown. */
  readonly groups = input<readonly ChannelGroup[]>([]);
  /** The id of the open channel. */
  readonly selectedId = model<string | null>(null);
  /** The ids of the folded groups. */
  readonly folded = model<readonly string[]>([]);
  /** What the list is called, when "Channels" is not right. */
  readonly ariaLabel = input<string | null>(null);
  /** Draws a row's end, for a wrapper that cannot project `oxChannelEnd`. */
  readonly endTemplate = input<TemplateRef<ChannelContext> | null>(null);
  /** Channels can be dragged to another place, also in another group. */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /** A channel was pressed, also the one that is open already. */
  readonly onSelect = output<Channel>();
  /** A channel was dragged to another place; `moveChannel` gives the groups after it. */
  readonly onMove = output<ChannelMove>();

  protected readonly attention = unreadIn;
  protected readonly under = contentChild(OxChannelUnder);
  protected readonly groupEnd = contentChild(OxChannelGroupEnd);
  private readonly endSlot = contentChild(OxChannelEnd);
  protected readonly ownEnd = computed(() => this.endTemplate() ?? this.endSlot()?.template ?? null);
  protected readonly views = computed(() =>
    this.groups().map((group) => {
      const folded = !!group.label && this.folded().includes(group.id);
      return { group, folded, channels: shownChannels(group, folded, this.selectedId()) };
    }),
  );
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readTexts(this.config.translation?.aria))), { initialValue: readTexts(this.config.translation?.aria) });

  protected spoken(channel: Channel): string {
    const { mentions, unread, muted } = this.texts();
    const state = [channel.mentions ? mentions.replace('{count}', String(channel.mentions)) : unreadIn(channel) ? unread : '', channel.muted ? muted : ''];
    return [channel.name, ...state].filter(Boolean).join(', ');
  }

  protected toggle(id: string): void {
    this.folded.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected drop({ item, container, previousContainer, currentIndex, previousIndex }: CdkDragDrop<ChannelGroup, ChannelGroup, Channel>): void {
    if (container === previousContainer && currentIndex === previousIndex) return;
    this.onMove.emit({ channelId: item.data.id, groupId: container.data.id, index: currentIndex });
  }

  protected choose(channel: Channel): void {
    this.selectedId.set(channel.id);
    this.onSelect.emit(channel);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
