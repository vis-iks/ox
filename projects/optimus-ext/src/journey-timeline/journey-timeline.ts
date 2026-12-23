import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ArrowRightIcon } from '@openng/optimus-ui/icons/arrowright';
import { BanIcon } from '@openng/optimus-ui/icons/ban';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxCrowding } from 'optimus-ext/crowding';
import { fillText, formatDistance, readMapTexts } from 'optimus-ext/geo';
import { OxTransitLine, OxTransitPlatform, OxTransitTime, TransitModeIcon, durationText, injectTransitTexts, transitColor } from 'optimus-ext/transit-line';
import { map } from 'rxjs';
import { type JourneyLeg, isOwnWay, journeyMinutes, legEnds } from './journey-timeline-model';
import { JourneyLegRow, JourneyStopRow } from './journey-stop-row';
import { JourneyTimelineStyle } from './journey-timeline-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface JourneyTimelinePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  leg?: Record<string, unknown>;
  row?: Record<string, unknown>;
  vias?: Record<string, unknown>;
  time?: Record<string, unknown>;
  rail?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  stop?: Record<string, unknown>;
  name?: Record<string, unknown>;
  body?: Record<string, unknown>;
  ride?: Record<string, unknown>;
  headsign?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  alert?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  way?: Record<string, unknown>;
  wayText?: Record<string, unknown>;
  distance?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  moment?: Record<string, unknown>;
  label?: Record<string, unknown>;
  arrow?: Record<string, unknown>;
  totals?: Record<string, unknown>;
  aside?: Record<string, unknown>;
  modeIcon?: Record<string, unknown>;
  info?: Record<string, unknown>;
  operator?: Record<string, unknown>;
  stops?: Record<string, unknown>;
  note?: Record<string, unknown>;
  details?: Record<string, unknown>;
  facts?: Record<string, unknown>;
  amenities?: Record<string, unknown>;
  amenity?: Record<string, unknown>;
}

/**
 * The texts, as keys of Optimus's `translation`: `transfer`, `tight` and `wait` between two rides, `stop` and
 * `stops` (`{count}`), `cancelled`, and in the summary `departure`, `arrival`, `direct`, `change` and `changes`
 * (`{count}`). `label` (the journey's name), `towards` and `details` (`{line}`) are read aloud only, under
 * `translation.aria`. The words for vehicles, minutes and platforms are `TRANSIT_TRANSLATION_KEYS`.
 */
export const JOURNEY_TIMELINE_TRANSLATION_KEYS = {
  transfer: 'oxJourneyTimelineTransfer',
  tight: 'oxJourneyTimelineTight',
  wait: 'oxJourneyTimelineWait',
  departure: 'oxJourneyTimelineDeparture',
  arrival: 'oxJourneyTimelineArrival',
  direct: 'oxJourneyTimelineDirect',
  change: 'oxJourneyTimelineChange',
  changes: 'oxJourneyTimelineChanges',
  stop: 'oxJourneyTimelineStop',
  stops: 'oxJourneyTimelineStops',
  cancelled: 'oxJourneyTimelineCancelled',
  label: 'oxJourneyTimelineLabel',
  towards: 'oxJourneyTimelineTowards',
  details: 'oxJourneyTimelineDetails',
} as const;
type TextKey = keyof typeof JOURNEY_TIMELINE_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  transfer: 'Change',
  tight: 'Short time to change',
  wait: 'Wait',
  departure: 'Departure',
  arrival: 'Arrival',
  direct: 'Direct',
  change: '1 transfer',
  changes: '{count} transfers',
  stop: '1 stop',
  stops: '{count} stops',
  cancelled: 'This ride is cancelled',
  label: 'Journey',
  towards: 'towards',
  details: 'Details of {line}',
};

/** What the templates get. */
export interface JourneyTimelineLegContext {
  readonly $implicit: JourneyLeg;
  /** Its place in `legs`. */
  readonly index: number;
}

/** Puts something of yours at the end of each ride, before the arrow: a button that shows it on a map, a menu. */
@Directive({ selector: 'ng-template[oxJourneyTimelineActions]' })
export class OxJourneyTimelineActions {
  readonly template = inject<TemplateRef<JourneyTimelineLegContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxJourneyTimelineActions, context: unknown): context is JourneyTimelineLegContext {
    void context;
    return true;
  }
}

/** Puts something of yours in what a leg folds out to: a picture of the train, the way to walk. Only for legs with `details` set. */
@Directive({ selector: 'ng-template[oxJourneyTimelineDetails]' })
export class OxJourneyTimelineDetails {
  readonly template = inject<TemplateRef<JourneyTimelineLegContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxJourneyTimelineDetails, context: unknown): context is JourneyTimelineLegContext {
    void context;
    return true;
  }
}

/** A row between two stops that is not a ride: a stretch travelled yourself, a change, a wait. */
interface Way {
  readonly kind: 'own' | 'change' | 'wait';
  readonly minutes: number;
  readonly text: string;
  readonly tight?: boolean;
}

const JOURNEY_TIMELINE_INSTANCE = new InjectionToken<OxJourneyTimeline>('JOURNEY_TIMELINE_INSTANCE');

/**
 * A journey from start to end as one line down the page: times and durations left of it, the stops and the
 * rides right of it, every ride in the colour of its line. A ride folds out to its stops in between, its facts
 * and what it has on board. Walks, changes and waits are rows of their own, and a change that is tight says so.
 * `showSummary` puts the times, the duration and the transfers above it all. For a trip under way, `live` on a stop marks where
 * it is.
 *
 * ```html
 * <ox-journey-timeline [legs]="journey.legs" />
 * ```
 */
@Component({
  selector: 'ox-journey-timeline',
  imports: [ArrowRightIcon, BanIcon, Bind, ChevronDownIcon, ExclamationTriangleIcon, NgTemplateOutlet, OxCrowding, OxTransitLine, OxTransitPlatform, OxTransitTime, JourneyLegRow, JourneyStopRow, Tooltip, TransitModeIcon],
  template: `
    @if (showSummary() && summary(); as sum) {
      <div [class]="cx('summary')" [pBind]="ptm('summary')">
        <span [class]="cx('moment')" [pBind]="ptm('moment')">
          <span [class]="cx('label')" [pBind]="ptm('label')">{{ texts().departure }}</span>&ngsp;
          <ox-transit-time [time]="sum.departure" />
        </span>&ngsp;
        <svg data-p-icon="arrow-right" [class]="cx('arrow')" [pBind]="ptm('arrow')" aria-hidden="true" />
        <span [class]="cx('moment')" [pBind]="ptm('moment')">
          <span [class]="cx('label')" [pBind]="ptm('label')">{{ texts().arrival }}</span>&ngsp;
          <ox-transit-time [time]="sum.arrival" />
        </span>&ngsp;
        <span [class]="cx('totals')" [pBind]="ptm('totals')">
          <span><i class="pi pi-clock" aria-hidden="true"></i>{{ duration(sum.minutes) }}</span>&ngsp;
          <span><i class="pi pi-arrow-right-arrow-left" aria-hidden="true"></i>{{ changesText(sum.changes) }}</span>
        </span>&ngsp;
        @if (sum.stop?.platform; as platform) {
          <span [class]="cx('moment')" [pBind]="ptm('moment')">
            <span [class]="cx('label')" [pBind]="ptm('label')" aria-hidden="true">{{ words().platform }}</span>
            <ox-transit-platform [platform]="platform" [planned]="sum.stop.plannedPlatform ?? null" />
          </span>
        }
      </div>
    }
    <ol [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="ariaLabel() ?? texts().label">
      @for (leg of legs(); track $index; let i = $index) {
        @let own = isOwnWay(leg.mode);
        @let ends = legEnds(legs(), i);
        @let folds = foldable(leg);
        @let unfolded = folds && open().has(i);
        <li [class]="cx('leg', { leg, own })" [pBind]="ptm('leg')" [style.--ox-journeytimeline-color]="leg.color ? transitColor(leg.color) : null">
          @if (own && ends.from) {
            <ng-container [ngTemplateOutlet]="stopRow" [ngTemplateOutletContext]="{ $implicit: leg.from, kind: 'start' }" />
          }
          @for (way of ways(leg); track way.kind) {
            @let opens = folds && way.kind === 'own';
            <div [class]="cx('row', { kind: 'way', folds: opens })" [pBind]="ptm('row')">
              <span [class]="cx('aside')" [pBind]="ptm('aside')">{{ duration(way.minutes) }}</span>
              <span [class]="cx('rail')" [pBind]="ptm('rail')" aria-hidden="true"></span>
              <div [class]="cx('way')" [pBind]="ptm('way')">
                <span [class]="cx('wayText', { tight: way.tight })" [pBind]="ptm('wayText')">
                  @if (way.tight) {
                    <svg data-p-icon="exclamation-triangle" aria-hidden="true" />
                  }
                  {{ way.text }}
                  @if (way.kind === 'own' && leg.distance) {
                    <span [class]="cx('distance')" [pBind]="ptm('distance')">{{ distance(leg.distance) }}</span>
                  }
                </span>
                @if (opens) {
                  <ng-container [ngTemplateOutlet]="foldButton" [ngTemplateOutletContext]="{ $implicit: leg, index: i }" />
                }
              </div>
            </div>
            @if (opens && unfolded) {
              <ng-container [ngTemplateOutlet]="panel" [ngTemplateOutletContext]="{ $implicit: leg, index: i }" />
            }
          }
          @if (!own) {
            <ng-container [ngTemplateOutlet]="stopRow" [ngTemplateOutletContext]="{ $implicit: leg.from, kind: 'start' }" />
            <div [class]="cx('row', { kind: 'body', folds })" [pBind]="ptm('row')">
              <span [class]="cx('aside')" [pBind]="ptm('aside')">
                <svg data-p-icon="ox-transit-mode" [mode]="leg.mode" [class]="cx('modeIcon')" [pBind]="ptm('modeIcon')" />
                {{ duration(leg.durationMin) }}
              </span>
              <span [class]="cx('rail')" [pBind]="ptm('rail')" aria-hidden="true"></span>
              <div [class]="cx('body')" [pBind]="ptm('body')">
                <div [class]="cx('info')" [pBind]="ptm('info')">
                  <div [class]="cx('ride')" [pBind]="ptm('ride')">
                    <ox-transit-line [mode]="leg.mode" [line]="leg.line ?? null" [color]="leg.color ?? null" [textColor]="leg.textColor ?? null" [cancelled]="!!leg.cancelled" />
                    @if (leg.operator) {
                      <span [class]="cx('operator')" [pBind]="ptm('operator')">{{ leg.operator }}</span>
                    }
                  </div>
                  @if (leg.headsign) {
                    <span [class]="cx('headsign')" [pBind]="ptm('headsign')"><span class="p-hidden-accessible">{{ texts().towards }} </span><svg data-p-icon="arrow-right" aria-hidden="true" />{{ leg.headsign }}</span>
                  }
                  @if (leg.stops?.length; as count) {
                    <span [class]="cx('stops')" [pBind]="ptm('stops')">{{ count === 1 ? texts().stop : stopsText(count) }}</span>
                  }
                  @if (leg.cancelled) {
                    <p [class]="cx('alert', { cancelled: true })" [pBind]="ptm('alert')"><svg data-p-icon="ban" aria-hidden="true" />{{ texts().cancelled }}</p>
                  }
                  @for (alert of leg.alerts; track $index) {
                    <p [class]="cx('alert', {})" [pBind]="ptm('alert')"><svg data-p-icon="exclamation-triangle" aria-hidden="true" />{{ alert }}</p>
                  }
                </div>
                @if (leg.crowding && !unfolded) {
                  <ox-crowding [level]="leg.crowding" [hideLabel]="folds" />
                }
                @if (ownActions(); as actions) {
                  <span [class]="cx('actions')" [pBind]="ptm('actions')">
                    <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: leg, index: i }" />
                  </span>
                }
                @if (folds) {
                  <ng-container [ngTemplateOutlet]="foldButton" [ngTemplateOutletContext]="{ $implicit: leg, index: i }" />
                }
              </div>
            </div>
          }
          @if (!own && unfolded && hasPanel(leg)) {
            <ng-container [ngTemplateOutlet]="panel" [ngTemplateOutletContext]="{ $implicit: leg, index: i }" />
          }
          @if (unfolded && leg.stops?.length) {
            <ol [class]="cx('vias')" [pBind]="ptm('vias')">
              @for (stop of leg.stops; track $index) {
                <li style="display: contents"><ng-container [ngTemplateOutlet]="stopRow" [ngTemplateOutletContext]="{ $implicit: stop, kind: 'via' }" /></li>
              }
            </ol>
          }
          @if (ends.to) {
            <ng-container [ngTemplateOutlet]="stopRow" [ngTemplateOutletContext]="{ $implicit: leg.to, kind: 'end' }" />
          }
        </li>
      }
    </ol>

    <ng-template #stopRow oxJourneyTimelineStopRow let-stop let-kind="kind">
      <div [class]="cx('row', { kind, stop })" [pBind]="ptm('row')" [attr.aria-current]="stop.live === 'next' ? 'location' : null">
        <ox-transit-time [class]="cx('time')" [time]="stop.time" [cancelled]="!!stop.cancelled" />
        <span [class]="cx('rail')" [pBind]="ptm('rail')" aria-hidden="true"><span [class]="cx('marker')" [pBind]="ptm('marker')"></span></span>
        <span [class]="cx('stop')" [pBind]="ptm('stop')">
          @if (stop.href) {
            <a [class]="cx('name')" [pBind]="ptm('name')" [href]="stop.href">{{ stop.name }}</a>
          } @else {
            <span [class]="cx('name')" [pBind]="ptm('name')">{{ stop.name }}</span>
          }
          @if (stop.platform) {
            <ox-transit-platform showLabel [platform]="stop.platform" [planned]="stop.plannedPlatform ?? null" />
          }
          @if (stop.note) {
            <span [class]="cx('note')" [pBind]="ptm('note')">{{ stop.note }}</span>
          }
        </span>
      </div>
    </ng-template>

    <!-- What a leg folds out to, above its stops in between. -->
    <ng-template #panel oxJourneyTimelineLeg let-leg let-index="index">
      <div [class]="cx('row', { kind: 'details' })" [pBind]="ptm('row')">
        <span [class]="cx('rail')" [pBind]="ptm('rail')" aria-hidden="true"></span>
        <div [class]="cx('details')" [pBind]="ptm('details')">
          @if (leg.crowding) {
            <ox-crowding [level]="leg.crowding" />
          }
          @if (leg.facts?.length) {
            <dl [class]="cx('facts')" [pBind]="ptm('facts')">
              @for (fact of leg.facts; track $index) {
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              }
            </dl>
          }
          @if (leg.details && ownDetails(); as details) {
            <ng-container [ngTemplateOutlet]="details" [ngTemplateOutletContext]="{ $implicit: leg, index }" />
          }
          @if (leg.amenities?.length) {
            <ul [class]="cx('amenities')" [pBind]="ptm('amenities')">
              @for (amenity of leg.amenities; track $index) {
                <li [class]="cx('amenity')" [pBind]="ptm('amenity')" [pTooltip]="amenity.label" tooltipPosition="top">
                  @if (amenity.icon) {
                    <i [class]="amenity.icon" aria-hidden="true"></i>
                  } @else {
                    <span aria-hidden="true">{{ amenity.short }}</span>
                  }
                  <span class="p-hidden-accessible">{{ amenity.label }}</span>
                </li>
              }
            </ul>
          }
        </div>
      </div>
    </ng-template>

    <!-- The arrow is the button; its ::after covers the whole row, so a press anywhere on it counts. -->
    <ng-template #foldButton oxJourneyTimelineLeg let-leg let-index="index">
      <button type="button" [class]="cx('toggle')" [pBind]="ptm('toggle')" [attr.aria-expanded]="open().has(index)" [attr.aria-label]="detailsText(leg)" (click)="toggle(index)">
        <svg data-p-icon="chevron-down" aria-hidden="true" />
      </button>
    </ng-template>
  `,
  providers: [JourneyTimelineStyle, { provide: JOURNEY_TIMELINE_INSTANCE, useExisting: OxJourneyTimeline }, { provide: PARENT_INSTANCE, useExisting: OxJourneyTimeline }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxJourneyTimeline extends BaseComponent<JourneyTimelinePassThrough> {
  componentName = 'OxJourneyTimeline';
  $pcOxJourneyTimeline: OxJourneyTimeline | undefined = inject(JOURNEY_TIMELINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(JourneyTimelineStyle);

  /** The parts of the journey, in order. */
  readonly legs = input<readonly JourneyLeg[]>([]);
  /** The times, the duration, the transfers and the platform to start from, above the journey. */
  readonly showSummary = input(false, { transform: booleanAttribute });
  /** The rides start folded out, with their stops in between, as for a trip that is followed. */
  readonly stopsOpen = input(false, { transform: booleanAttribute });
  /** Fewer minutes than this to change, the wait included, is tight. */
  readonly tightBelow = input(3);
  /** The language of the distances (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** The accessible name of the list (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxJourneyTimelineActions` as an input, for a wrapper that passes its own content on. */
  readonly actionsTemplate = input<TemplateRef<JourneyTimelineLegContext> | null>(null);

  /** `oxJourneyTimelineDetails` as an input. */
  readonly detailsTemplate = input<TemplateRef<JourneyTimelineLegContext> | null>(null);

  private readonly detailsChild = contentChild(OxJourneyTimelineDetails);
  protected readonly ownDetails = computed(() => this.detailsTemplate() ?? this.detailsChild()?.template ?? null);
  private readonly actionsChild = contentChild(OxJourneyTimelineActions);
  protected readonly ownActions = computed(() => this.actionsTemplate() ?? this.actionsChild()?.template ?? null);
  protected readonly words = injectTransitTexts();
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  /** The legs that are folded out. It starts again with another journey, not when the times of this one change. */
  private readonly journey = computed(() => `${this.stopsOpen()}|${this.legs().map((leg) => `${leg.mode} ${leg.line} ${leg.from.name} ${leg.from.time.planned}`).join('|')}`);
  protected readonly open = linkedSignal<string, ReadonlySet<number>>({
    source: this.journey,
    computation: () => new Set(this.stopsOpen() ? this.legs().map((_, index) => index) : []),
  });

  protected readonly isOwnWay = isOwnWay;
  protected readonly legEnds = legEnds;
  protected readonly transitColor = transitColor;

  protected duration(minutes: number): string {
    return durationText(minutes, this.words());
  }

  protected readonly summary = computed(() => {
    const legs = this.legs();
    if (!legs.length) return null;
    const rides = legs.filter((leg) => !isOwnWay(leg.mode));
    return { departure: legs[0].from.time, arrival: legs[legs.length - 1].to.time, minutes: journeyMinutes(legs), changes: Math.max(0, rides.length - 1), stop: rides.at(0)?.from };
  });

  /** The rows between two rides: with a stretch travelled yourself that one and the wait after it, before a ride the change and the wait. */
  protected ways(leg: JourneyLeg): readonly Way[] {
    const [texts, change, wait] = [this.texts(), leg.transferMin ?? null, leg.waitMin ?? null];
    const rows: Way[] = [];
    if (isOwnWay(leg.mode)) rows.push({ kind: 'own', minutes: leg.durationMin, text: this.words()[leg.mode] });
    else if (change !== null) {
      const tight = change + (wait ?? 0) < this.tightBelow();
      rows.push({ kind: 'change', minutes: change, text: tight ? texts.tight : leg.transferNote || texts.transfer, tight });
    }
    if (wait !== null) rows.push({ kind: 'wait', minutes: wait, text: texts.wait });
    return rows;
  }

  /** Whether a leg has more to show than its row and its stops in between. */
  protected hasPanel(leg: JourneyLeg): boolean {
    return !!(leg.crowding || leg.facts?.length || leg.amenities?.length || (leg.details && this.ownDetails()));
  }

  protected foldable(leg: JourneyLeg): boolean {
    return !!(leg.stops?.length || leg.facts?.length || leg.amenities?.length || (leg.details && this.ownDetails()));
  }

  protected detailsText(leg: JourneyLeg): string {
    return fillText(this.texts().details, { line: leg.line || this.words()[leg.mode] });
  }

  protected changesText(count: number): string {
    return count === 0 ? this.texts().direct : count === 1 ? this.texts().change : fillText(this.texts().changes, { count });
  }

  protected stopsText(count: number): string {
    return fillText(this.texts().stops, { count });
  }

  protected distance(metres: number): string {
    return formatDistance(metres, this.locale());
  }

  protected toggle(index: number): void {
    this.open.update((open) => {
      const next = new Set(open);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, JOURNEY_TIMELINE_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'towards', 'details']);
  }
}
