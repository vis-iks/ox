import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { InfoCircleIcon } from '@openng/optimus-ui/icons/infocircle';
import { TimesCircleIcon } from '@openng/optimus-ui/icons/timescircle';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { type Disruption, sortDisruptions, worstSeverity } from './disruption-banner-model';
import { DisruptionBannerStyle } from './disruption-banner-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DisruptionBannerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  box?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

/** The texts: `more` (`{count}`) and `less` are keys of Optimus's `translation`, `label` (the banner's name) and the severities (read before each title) are under `translation.aria`. */
export const DISRUPTION_BANNER_TRANSLATION_KEYS = {
  more: 'oxDisruptionBannerMore',
  less: 'oxDisruptionBannerLess',
  label: 'oxDisruptionBannerLabel',
  info: 'oxDisruptionBannerInfo',
  warn: 'oxDisruptionBannerWarn',
  danger: 'oxDisruptionBannerDanger',
} as const;
type TextKey = keyof typeof DISRUPTION_BANNER_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { more: '{count} more', less: 'Show less', label: 'Disruptions', info: 'Notice', warn: 'Disruption', danger: 'Serious disruption' };

/** What the item's template gets. */
export interface DisruptionBannerItemContext {
  readonly $implicit: Disruption;
}

/** Draws the text of each disruption yourself (a link of your router, its times); the icon stays the component's. */
@Directive({ selector: 'ng-template[oxDisruptionBannerItem]' })
export class OxDisruptionBannerItem {
  readonly template = inject<TemplateRef<DisruptionBannerItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxDisruptionBannerItem, context: unknown): context is DisruptionBannerItemContext {
    void context;
    return true;
  }
}

const DISRUPTION_BANNER_INSTANCE = new InjectionToken<OxDisruptionBanner>('DISRUPTION_BANNER_INSTANCE');

/**
 * The disruptions that touch what is on the page, above it in one box: the worst first, in the colour of
 * the worst, and the rest behind "3 more". Without disruptions there is nothing at all.
 *
 * ```html
 * <ox-disruption-banner [items]="disruptions" />
 * ```
 */
@Component({
  selector: 'ox-disruption-banner',
  imports: [Bind, ChevronDownIcon, ExclamationTriangleIcon, InfoCircleIcon, NgTemplateOutlet, TimesCircleIcon],
  template: `
    @if (items().length) {
      <section [class]="cx('box', { severity: worst() })" [pBind]="ptm('box')" [attr.aria-label]="ariaLabel() ?? texts().label">
        <ul [class]="cx('list')" [pBind]="ptm('list')">
          @for (item of shown(); track item.id) {
            <li [class]="cx('item')" [pBind]="ptm('item')">
              @switch (item.severity) {
                @case ('danger') {
                  <svg data-p-icon="times-circle" [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true" />
                }
                @case ('warn') {
                  <svg data-p-icon="exclamation-triangle" [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true" />
                }
                @default {
                  <svg data-p-icon="info-circle" [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true" />
                }
              }
              <span class="p-hidden-accessible">{{ texts()[item.severity] }}</span>
              <span [class]="cx('text')" [pBind]="ptm('text')">
                @if (ownItem(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item }" />
                } @else {
                  @if (item.href) {
                    <a [class]="cx('title')" [pBind]="ptm('title')" [href]="item.href" (click)="onSelect.emit({ originalEvent: $event, item })">{{ item.title }}</a>
                  } @else {
                    <span [class]="cx('title')" [pBind]="ptm('title')">{{ item.title }}</span>
                  }
                  @if (item.detail) {
                    <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ item.detail }}</span>
                  }
                }
              </span>
            </li>
          }
        </ul>
        @if (more() > 0) {
          <button type="button" [class]="cx('more')" [pBind]="ptm('more')" [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
            {{ expanded() ? texts().less : moreText() }}
            <svg data-p-icon="chevron-down" aria-hidden="true" />
          </button>
        }
      </section>
    }
  `,
  providers: [DisruptionBannerStyle, { provide: DISRUPTION_BANNER_INSTANCE, useExisting: OxDisruptionBanner }, { provide: PARENT_INSTANCE, useExisting: OxDisruptionBanner }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDisruptionBanner extends BaseComponent<DisruptionBannerPassThrough> {
  componentName = 'OxDisruptionBanner';
  $pcOxDisruptionBanner: OxDisruptionBanner | undefined = inject(DISRUPTION_BANNER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DisruptionBannerStyle);

  /** The disruptions, in any order. */
  readonly items = input<readonly Disruption[]>([]);
  /** How many are shown before "3 more". */
  readonly limit = input(2);
  /** Whether all of them are shown; two-way. */
  readonly expanded = model(false);
  /** The accessible name of the banner (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxDisruptionBannerItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<DisruptionBannerItemContext> | null>(null);

  /** The link of a disruption was clicked; call `originalEvent.preventDefault()` to open it with your router. */
  readonly onSelect = output<{ readonly originalEvent: MouseEvent; readonly item: Disruption }>();

  private readonly itemChild = contentChild(OxDisruptionBannerItem);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly worst = computed(() => worstSeverity(this.items()));
  protected readonly more = computed(() => this.items().length - Math.max(1, this.limit()));
  protected readonly moreText = computed(() => fillText(this.texts().more, { count: this.more() }));
  protected readonly shown = computed(() => {
    const sorted = sortDisruptions(this.items());
    return this.expanded() ? sorted : sorted.slice(0, Math.max(1, this.limit()));
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, DISRUPTION_BANNER_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'info', 'warn', 'danger']);
  }
}
