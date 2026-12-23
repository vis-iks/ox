import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ArrowRightIcon } from '@openng/optimus-ui/icons/arrowright';
import { BanIcon } from '@openng/optimus-ui/icons/ban';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { type CrowdingLevel, OxCrowding } from 'optimus-ext/crowding';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { OxTransitLine, OxTransitPlatform, OxTransitTime, type TransitMode, type TransitTime, durationText, injectTransitTexts } from 'optimus-ext/transit-line';
import { map } from 'rxjs';
import { JourneyCardStyle } from './journey-card-style';

/** One part of the journey on the card: a ride, or a walk worth showing. */
export interface JourneyCardLeg {
  readonly mode: TransitMode;
  /** The line, or for a walk how long it is (`6 min`); the vehicle's name without one. */
  readonly line?: string | null;
  /** The line's own colour, as `ox-transit-line` takes it. */
  readonly color?: string | null;
  readonly textColor?: string | null;
  readonly cancelled?: boolean;
}

/** A way to get there, as the card shows it. */
export interface JourneyCardData {
  readonly departure: TransitTime;
  readonly arrival: TransitTime;
  readonly durationMin: number;
  readonly transfers: number;
  readonly legs: readonly JourneyCardLeg[];
  /** Where the first ride leaves from, and where it was planned to. */
  readonly platform?: string | null;
  readonly plannedPlatform?: string | null;
  readonly crowding?: CrowdingLevel | null;
  /** The price, already formatted. */
  readonly fare?: string | null;
  /** Something to know before choosing it, in a few words: `Works near Gouda`. */
  readonly notice?: string | null;
  readonly cancelled?: boolean;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface JourneyCardPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  box?: Record<string, unknown>;
  head?: Record<string, unknown>;
  times?: Record<string, unknown>;
  arrow?: Record<string, unknown>;
  duration?: Record<string, unknown>;
  ride?: Record<string, unknown>;
  legs?: Record<string, unknown>;
  separator?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  fare?: Record<string, unknown>;
  notice?: Record<string, unknown>;
  off?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `{count}` is the number of transfers. The words for vehicles, minutes and platforms are `TRANSIT_TRANSLATION_KEYS`. */
export const JOURNEY_CARD_TRANSLATION_KEYS = { direct: 'oxJourneyCardDirect', transfer: 'oxJourneyCardTransfer', transfers: 'oxJourneyCardTransfers', cancelled: 'oxJourneyCardCancelled' } as const;
type TextKey = keyof typeof JOURNEY_CARD_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { direct: 'Direct', transfer: '1 transfer', transfers: '{count} transfers', cancelled: 'Cancelled' };

const JOURNEY_CARD_INSTANCE = new InjectionToken<OxJourneyCard>('JOURNEY_CARD_INSTANCE');

/**
 * One way to get there, in a list to choose from: when it leaves and arrives with the delays, how long it
 * takes, the lines it uses, and the transfers, platform, crowding and price. With `selectable` the card is a
 * button, with `href` a link. Content put inside comes below it all.
 *
 * ```html
 * <ox-journey-card [journey]="journey" selectable [selected]="journey === chosen()" (onSelect)="chosen.set(journey)" />
 * ```
 */
@Component({
  selector: 'ox-journey-card',
  imports: [ArrowRightIcon, BanIcon, Bind, ChevronRightIcon, ExclamationTriangleIcon, NgTemplateOutlet, OxCrowding, OxTransitLine, OxTransitPlatform, OxTransitTime],
  template: `
    @if (href(); as address) {
      <a [class]="cx('box')" [pBind]="ptm('box')" [href]="address" [attr.aria-current]="selected() ? 'true' : null" (click)="onSelect.emit($event)">
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else if (selectable()) {
      <button type="button" [class]="cx('box')" [pBind]="ptm('box')" [attr.aria-pressed]="selected()" (click)="onSelect.emit($event)">
        <ng-container [ngTemplateOutlet]="content" />
      </button>
    } @else {
      <div [class]="cx('box')" [pBind]="ptm('box')">
        <ng-container [ngTemplateOutlet]="content" />
      </div>
    }

    <ng-template #content>
      @let j = journey();
      <span [class]="cx('head')" [pBind]="ptm('head')">
        <span [class]="cx('times')" [pBind]="ptm('times')">
          <ox-transit-time [time]="j.departure" [cancelled]="!!j.cancelled" />
          <span class="p-hidden-accessible">{{ words().to }}</span>
          <svg data-p-icon="arrow-right" [class]="cx('arrow')" [pBind]="ptm('arrow')" aria-hidden="true" />
          <ox-transit-time [time]="j.arrival" [cancelled]="!!j.cancelled" />
        </span>
        <span [class]="cx('duration')" [pBind]="ptm('duration')">{{ duration() }}</span>
      </span>
      <span [class]="cx('ride')" [pBind]="ptm('ride')">
        <span [class]="cx('legs')" [pBind]="ptm('legs')">
          @for (leg of j.legs; track $index) {
            @if (!$first) {
              <svg data-p-icon="chevron-right" [class]="cx('separator')" [pBind]="ptm('separator')" aria-hidden="true" />
            }
            <ox-transit-line size="small" [mode]="leg.mode" [line]="leg.line ?? null" [color]="leg.color ?? null" [textColor]="leg.textColor ?? null" [cancelled]="!!leg.cancelled" />
          }
        </span>
        @if (j.fare) {
          <span [class]="cx('fare')" [pBind]="ptm('fare')">{{ j.fare }}</span>
        }
      </span>
      <span [class]="cx('meta')" [pBind]="ptm('meta')">
        @if (j.cancelled) {
          <span [class]="cx('off')" [pBind]="ptm('off')"><svg data-p-icon="ban" aria-hidden="true" />{{ texts().cancelled }}</span>
        }
        <span>{{ transfers() }}</span>
        @if (j.platform && !j.cancelled) {
          <ox-transit-platform showLabel [platform]="j.platform" [planned]="j.plannedPlatform ?? null" />
        }
        @if (j.crowding) {
          <ox-crowding hideLabel [level]="j.crowding" />
        }
      </span>
      @if (j.notice) {
        <span [class]="cx('meta')" [pBind]="ptm('meta')">
          <span [class]="cx('notice')" [pBind]="ptm('notice')"><svg data-p-icon="exclamation-triangle" aria-hidden="true" />{{ j.notice }}</span>
        </span>
      }
      <ng-content />
    </ng-template>
  `,
  providers: [JourneyCardStyle, { provide: JOURNEY_CARD_INSTANCE, useExisting: OxJourneyCard }, { provide: PARENT_INSTANCE, useExisting: OxJourneyCard }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxJourneyCard extends BaseComponent<JourneyCardPassThrough> {
  componentName = 'OxJourneyCard';
  $pcOxJourneyCard: OxJourneyCard | undefined = inject(JOURNEY_CARD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(JourneyCardStyle);

  /** The journey. */
  readonly journey = input.required<JourneyCardData>();
  /** Makes the card a button. */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** Marks the chosen one with a ring in the primary colour. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** Makes the card a link to this address. */
  readonly href = input<string | null>(null);

  /** The card was pressed. For a link, call `preventDefault()` on the event to open it with your router. */
  readonly onSelect = output<MouseEvent>();

  protected readonly words = injectTransitTexts();
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly duration = computed(() => durationText(this.journey().durationMin, this.words()));
  protected readonly transfers = computed(() => {
    const count = this.journey().transfers;
    return count === 0 ? this.texts().direct : count === 1 ? this.texts().transfer : fillText(this.texts().transfers, { count });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, JOURNEY_CARD_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}
