import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input, output } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { MediaCardStyle } from './media-card-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MediaCardPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  picture?: Record<string, unknown>;
  image?: Record<string, unknown>;
  badge?: Record<string, unknown>;
  progress?: Record<string, unknown>;
  progressValue?: Record<string, unknown>;
  body?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  actions?: Record<string, unknown>;
}

const MEDIA_CARD_INSTANCE = new InjectionToken<OxMediaCard>('MEDIA_CARD_INSTANCE');

/**
 * A video, a stream, a course or an album in a grid: its picture with a mark on it (how long it is,
 * or that it is live) and under it the title and who made it. The whole card is one link; what is in
 * `oxMediaCardActions` stays a button of its own. Before the text goes an avatar, with
 * `oxMediaCardAvatar`.
 *
 * ```html
 * <ox-media-card title="Sourdough for beginners" owner="Ada Vermeer" detail="12k views" badge="14:32" [image]="url" href="/watch/1" />
 * ```
 */
@Component({
  selector: 'ox-media-card',
  imports: [Bind],
  template: `
    <div [class]="cx('picture')" [pBind]="ptm('picture')" [style.aspect-ratio]="ratio()">
      @if (image(); as src) {
        <img [class]="cx('image')" [pBind]="ptm('image')" [src]="src" alt="" loading="lazy" />
      }
      @if (badge()) {
        <span [class]="cx('badge', { live: live() })" [pBind]="ptm('badge')">{{ badge() }}</span>
      }
      @if (progress(); as part) {
        <span [class]="cx('progress')" [pBind]="ptm('progress')"><span [class]="cx('progressValue')" [pBind]="ptm('progressValue')" [style.width.%]="part * 100"></span></span>
      }
    </div>
    <div [class]="cx('body')" [pBind]="ptm('body')">
      <ng-content select="[oxMediaCardAvatar]" />
      <div [class]="cx('text')" [pBind]="ptm('text')">
        @if (href(); as address) {
          <a [class]="cx('title')" [pBind]="ptm('title')" [href]="address" (click)="onOpen.emit($event)">{{ title() }}</a>
        } @else {
          <button type="button" [class]="cx('title')" [pBind]="ptm('title')" (click)="onOpen.emit($event)">{{ title() }}</button>
        }
        @if (owner()) {
          <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ owner() }}</span>
        }
        @if (detail()) {
          <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ detail() }}</span>
        }
      </div>
      <div [class]="cx('actions')" [pBind]="ptm('actions')"><ng-content select="[oxMediaCardActions]" /></div>
    </div>
  `,
  providers: [MediaCardStyle, { provide: MEDIA_CARD_INSTANCE, useExisting: OxMediaCard }, { provide: PARENT_INSTANCE, useExisting: OxMediaCard }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[attr.title]': 'null' },
  hostDirectives: [Bind],
})
export class OxMediaCard extends BaseComponent<MediaCardPassThrough> {
  componentName = 'OxMediaCard';
  $pcOxMediaCard: OxMediaCard | undefined = inject(MEDIA_CARD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MediaCardStyle);

  /** What it is called; two lines of it are shown. */
  readonly title = input.required<string>();
  /** Where it opens; without it the title is a button and `onOpen` says it was pressed. */
  readonly href = input<string | null>(null);
  /** The address of its picture. */
  readonly image = input<string | null>(null);
  /** The picture's width against its height. */
  readonly ratio = input(16 / 9);
  /** The mark on the picture: how long it is (`14:32`), how many are in it. */
  readonly badge = input<string | null>(null);
  /** The mark says that it is live: red, and in the first corner. */
  readonly live = input(false, { transform: booleanAttribute });
  /** Who made it. */
  readonly owner = input<string | null>(null);
  /** A quiet line more: views, a date. */
  readonly detail = input<string | null>(null);
  /** How far the viewer got, 0 to 1. */
  readonly progress = input<number | null>(null);
  /** The card was pressed; prevent the event's default to open it with your router. */
  readonly onOpen = output<MouseEvent>();

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
