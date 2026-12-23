import { ChangeDetectionStrategy, Component, InjectionToken, type Signal, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Optimus } from '@openng/optimus-ui/config';
import { fillText } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { TransitModeIcon } from './transit-line-icon';
import { type TransitMode, type TransitTexts, type TransitTime, delayText, readTransitTexts, trackChanged, transitColor, transitInk } from './transit-line-model';
import { TransitLineStyle } from './transit-line-style';

/** Attributes for each element of `ox-transit-line`, through `pt`, as every Optimus component takes them. */
export interface TransitLinePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  name?: Record<string, unknown>;
}

/** Attributes for each element of `ox-transit-time`, through `pt`. */
export interface TransitTimePassThrough {
  host?: Record<string, unknown>;
  time?: Record<string, unknown>;
  planned?: Record<string, unknown>;
  delay?: Record<string, unknown>;
}

/** Attributes for each element of `ox-transit-platform`, through `pt`. */
export interface TransitPlatformPassThrough {
  host?: Record<string, unknown>;
  platform?: Record<string, unknown>;
  label?: Record<string, unknown>;
  was?: Record<string, unknown>;
  number?: Record<string, unknown>;
}

/** The words the transit components share, in the language Optimus has now. Call it in an injection context. */
export function injectTransitTexts(): Signal<TransitTexts> {
  const config = inject(Optimus);
  return toSignal(config.translationObserver.pipe(map(() => readTransitTexts(config.translation))), { initialValue: readTransitTexts(config.translation) });
}

const TRANSIT_LINE_INSTANCE = new InjectionToken<OxTransitLine>('TRANSIT_LINE_INSTANCE');
const TRANSIT_TIME_INSTANCE = new InjectionToken<OxTransitTime>('TRANSIT_TIME_INSTANCE');
const TRANSIT_PLATFORM_INSTANCE = new InjectionToken<OxTransitPlatform>('TRANSIT_PLATFORM_INSTANCE');

/**
 * A line of public transport as travellers know it: the vehicle's icon and the line's name on the colour of
 * its kind, or on the line's own colour from the timetable (`color`). Without a line it names the vehicle.
 *
 * ```html
 * <ox-transit-line mode="train" line="Intercity" />
 * <ox-transit-line mode="metro" line="E" color="#1c9ad6" />
 * ```
 */
@Component({
  selector: 'ox-transit-line',
  imports: [Bind, TransitModeIcon],
  template: `
    <svg data-p-icon="ox-transit-mode" [mode]="mode()" [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true" />
    @if (line() || iconOnly()) {
      <span class="p-hidden-accessible">{{ texts()[mode()] }}</span>&ngsp;
    }
    @if (!bare()) {
      <span [class]="cx('name')" [pBind]="ptm('name')">{{ line() || texts()[mode()] }}</span>
    }
    @if (cancelled()) {
      &ngsp;<span class="p-hidden-accessible">{{ texts().cancelled }}</span>
    }
  `,
  providers: [TransitLineStyle, { provide: TRANSIT_LINE_INSTANCE, useExisting: OxTransitLine }, { provide: PARENT_INSTANCE, useExisting: OxTransitLine }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[style.background]': 'ground()', '[style.color]': 'ink()' },
  hostDirectives: [Bind],
})
export class OxTransitLine extends BaseComponent<TransitLinePassThrough> {
  componentName = 'OxTransitLine';
  $pcOxTransitLine: OxTransitLine | undefined = inject(TRANSIT_LINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TransitLineStyle);

  /** The vehicle: it picks the icon and the colour. */
  readonly mode = input.required<TransitMode>();
  /** The line's name or number (`Intercity`, `51`); the vehicle's name without one. */
  readonly line = input<string | null>(null);
  /** The line's own colour, as a timetable feed gives it (`#1c9ad6` or `1C9AD6`) or any CSS colour. */
  readonly color = input<string | null>(null);
  /** The colour of the text on `color`; black or white, whichever reads best, without one. */
  readonly textColor = input<string | null>(null);
  /** `small` for a row of them on a card. */
  readonly size = input<'small' | 'normal'>('normal');
  /** The icon alone when there is no line to name; the vehicle is still read aloud. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** It does not run: struck through and without its colour. */
  readonly cancelled = input(false, { transform: booleanAttribute });

  protected readonly texts = injectTransitTexts();
  protected readonly bare = computed(() => this.iconOnly() && !this.line());
  protected readonly ground = computed(() => (this.color() && !this.cancelled() ? transitColor(this.color() as string) : null));
  protected readonly ink = computed(() => (this.ground() ? (this.textColor() ? transitColor(this.textColor() as string) : transitInk(this.ground() as string)) : null));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

/**
 * A planned time with how late it is: `08:23 +4`. On time, or without live times, it is the time alone.
 *
 * ```html
 * <ox-transit-time [time]="{ planned: '08:23', delay: 4 }" />
 * ```
 */
@Component({
  selector: 'ox-transit-time',
  imports: [Bind],
  template: `
    <span [class]="cx('planned')" [pBind]="ptm('planned')">{{ time().planned }}</span>
    @if (delay() && !cancelled()) {
      <span [class]="cx('delay')" [pBind]="ptm('delay')" aria-hidden="true">{{ delay() }}</span>
      &ngsp;<span class="p-hidden-accessible">{{ spoken() }}</span>
    }
    @if (cancelled()) {
      &ngsp;<span class="p-hidden-accessible">{{ texts().cancelled }}</span>
    }
  `,
  providers: [TransitLineStyle, { provide: TRANSIT_TIME_INSTANCE, useExisting: OxTransitTime }, { provide: PARENT_INSTANCE, useExisting: OxTransitTime }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('time')" },
  hostDirectives: [Bind],
})
export class OxTransitTime extends BaseComponent<TransitTimePassThrough> {
  componentName = 'OxTransitTime';
  $pcOxTransitTime: OxTransitTime | undefined = inject(TRANSIT_TIME_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TransitLineStyle);

  /** The planned time and the minutes it is late. */
  readonly time = input.required<TransitTime>();
  /** It does not run: struck through, without a delay. */
  readonly cancelled = input(false, { transform: booleanAttribute });

  protected readonly texts = injectTransitTexts();
  protected readonly delay = computed(() => delayText(this.time().delay));
  protected readonly early = computed(() => (this.time().delay ?? 0) < 0);
  protected readonly spoken = computed(() => fillText(this.early() ? this.texts().early : this.texts().late, { minutes: Math.abs(this.time().delay ?? 0) }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'time']));
  }
}

/**
 * The platform, track or gate it leaves from. When that is another one than planned, the planned one is
 * struck through beside it.
 *
 * ```html
 * <ox-transit-platform platform="12" planned="11" showLabel />
 * ```
 */
@Component({
  selector: 'ox-transit-platform',
  imports: [Bind],
  template: `
    @if (showLabel()) {
      <span [class]="cx('label')" [pBind]="ptm('label')">{{ texts().platform }}</span>&ngsp;
    } @else {
      <span class="p-hidden-accessible">{{ texts().platform }}</span>&ngsp;
    }
    @if (changed()) {
      <span [class]="cx('was')" [pBind]="ptm('was')" aria-hidden="true">{{ planned() }}</span>
    }
    <span [class]="cx('number')" [pBind]="ptm('number')">{{ platform() }}</span>
    @if (changed()) {
      &ngsp;<span class="p-hidden-accessible">{{ was() }}</span>
    }
  `,
  providers: [TransitLineStyle, { provide: TRANSIT_PLATFORM_INSTANCE, useExisting: OxTransitPlatform }, { provide: PARENT_INSTANCE, useExisting: OxTransitPlatform }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('platform')" },
  hostDirectives: [Bind],
})
export class OxTransitPlatform extends BaseComponent<TransitPlatformPassThrough> {
  componentName = 'OxTransitPlatform';
  $pcOxTransitPlatform: OxTransitPlatform | undefined = inject(TRANSIT_PLATFORM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TransitLineStyle);

  /** Where it leaves from now. */
  readonly platform = input.required<string>();
  /** Where it was planned to leave from. */
  readonly planned = input<string | null>(null);
  /** The word "Platform" in front of it, where no column or heading says so. */
  readonly showLabel = input(false, { transform: booleanAttribute });

  protected readonly texts = injectTransitTexts();
  protected readonly changed = computed(() => trackChanged(this.platform(), this.planned()));
  protected readonly was = computed(() => fillText(this.texts().platformWas, { platform: this.planned() ?? '' }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'platform']));
  }
}
