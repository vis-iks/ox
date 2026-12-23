import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type CrowdingLevel, OxCrowding } from 'optimus-ext/crowding';
import { readMapTexts } from 'optimus-ext/geo';
import { OxTransitLine, OxTransitPlatform, OxTransitTime, type TransitMode, type TransitTime } from 'optimus-ext/transit-line';
import { map } from 'rxjs';
import { DeparturesBoardStyle } from './departures-board-style';

/** One departure on the board. */
export interface Departure<T = unknown> {
  readonly id: string;
  readonly time: TransitTime;
  readonly mode: TransitMode;
  /** The line, with its own colour when it has one (`ox-transit-line`). */
  readonly line?: string | null;
  readonly color?: string | null;
  readonly textColor?: string | null;
  readonly destination: string;
  /** Where it leaves from, and where it was planned to. */
  readonly platform?: string | null;
  readonly plannedPlatform?: string | null;
  readonly cancelled?: boolean;
  /** A few words beside the destination: `via Schiphol`. */
  readonly note?: string | null;
  readonly crowding?: CrowdingLevel | null;
  /** The address of the trip's own page; the row is then a link. */
  readonly href?: string | null;
  /** Yours: comes back with the departure in `onSelect` and the template. */
  readonly data?: T;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DeparturesBoardPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  table?: Record<string, unknown>;
  head?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  row?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  name?: Record<string, unknown>;
  off?: Record<string, unknown>;
  note?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `label` (the board's name) is under `translation.aria`. */
export const DEPARTURES_BOARD_TRANSLATION_KEYS = {
  time: 'oxDeparturesBoardTime',
  line: 'oxDeparturesBoardLine',
  destination: 'oxDeparturesBoardDestination',
  platform: 'oxDeparturesBoardPlatform',
  cancelled: 'oxDeparturesBoardCancelled',
  empty: 'oxDeparturesBoardEmpty',
  label: 'oxDeparturesBoardLabel',
} as const;
type TextKey = keyof typeof DEPARTURES_BOARD_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  time: 'Time',
  line: 'Line',
  destination: 'Destination',
  platform: 'Platform',
  cancelled: 'Cancelled',
  empty: 'No departures',
  label: 'Departures',
};

/** What the note's template gets. */
export interface DeparturesBoardNoteContext {
  readonly $implicit: Departure;
}

/** Draws what comes after the destination yourself, in place of `note`: the stops on the way, a tag. */
@Directive({ selector: 'ng-template[oxDeparturesBoardNote]' })
export class OxDeparturesBoardNote {
  readonly template = inject<TemplateRef<DeparturesBoardNoteContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxDeparturesBoardNote, context: unknown): context is DeparturesBoardNoteContext {
    void context;
    return true;
  }
}

const DEPARTURES_BOARD_INSTANCE = new InjectionToken<OxDeparturesBoard>('DEPARTURES_BOARD_INSTANCE');

/**
 * The departures of a station or stop, as on the boards there: the time with its delay, the line, where it
 * goes and the platform, with a changed platform marked and a cancelled ride struck through. In a narrow place
 * the line moves under the destination. `selectable` makes every row a button; a row with `href` is a link.
 *
 * ```html
 * <ox-departures-board [departures]="departures" selectable (onSelect)="open($event.departure)" />
 * ```
 */
@Component({
  selector: 'ox-departures-board',
  imports: [Bind, NgTemplateOutlet, OxCrowding, OxTransitLine, OxTransitPlatform, OxTransitTime],
  template: `
    <div role="table" [class]="cx('table')" [pBind]="ptm('table')" [attr.aria-label]="ariaLabel() ?? texts().label">
      <div role="row" [class]="cx('head')" [pBind]="ptm('head')">
        <span role="columnheader" [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts().time }}</span>
        <span role="columnheader" [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts().line }}</span>
        <span role="columnheader" [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts().destination }}</span>
        <span role="columnheader" [class]="cx('heading', { column: 'platform' })" [pBind]="ptm('heading')">{{ texts().platform }}</span>
      </div>
      @for (row of departures(); track row.id) {
        <div role="row" [class]="cx('row', { cancelled: !!row.cancelled, pressable: !!row.href || selectable() })" [pBind]="ptm('row')">
          <span role="cell" [class]="cx('cell', { column: 'time' })" [pBind]="ptm('cell')"><ox-transit-time [time]="row.time" [cancelled]="!!row.cancelled" /></span>
          <span role="cell" [class]="cx('cell', { column: 'line' })" [pBind]="ptm('cell')">
            <ox-transit-line [mode]="row.mode" [line]="row.line ?? null" [color]="row.color ?? null" [textColor]="row.textColor ?? null" [cancelled]="!!row.cancelled" />
          </span>
          <span role="cell" [class]="cx('cell', { column: 'destination' })" [pBind]="ptm('cell')">
            @if (row.href) {
              <a [class]="cx('name')" [pBind]="ptm('name')" [href]="row.href" (click)="onSelect.emit({ originalEvent: $event, departure: row })">{{ row.destination }}</a>
            } @else if (selectable()) {
              <button type="button" [class]="cx('name')" [pBind]="ptm('name')" (click)="onSelect.emit({ originalEvent: $event, departure: row })">{{ row.destination }}</button>
            } @else {
              <span [class]="cx('name')" [pBind]="ptm('name')">{{ row.destination }}</span>
            }
            @if (row.cancelled) {
              <span [class]="cx('off')" [pBind]="ptm('off')">{{ texts().cancelled }}</span>
            }
            @if (ownNote(); as own) {
              <span [class]="cx('note')" [pBind]="ptm('note')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row }" /></span>
            } @else if (row.note) {
              <span [class]="cx('note')" [pBind]="ptm('note')">{{ row.note }}</span>
            }
          </span>
          <span role="cell" [class]="cx('cell', { column: 'platform' })" [pBind]="ptm('cell')">
            @if (row.crowding && !row.cancelled) {
              <ox-crowding hideLabel [level]="row.crowding" />
            }
            @if (row.platform && !row.cancelled) {
              <ox-transit-platform [platform]="row.platform" [planned]="row.plannedPlatform ?? null" />
            }
          </span>
        </div>
      } @empty {
        <div role="row" [class]="cx('empty')" [pBind]="ptm('empty')"><span role="cell">{{ texts().empty }}</span></div>
      }
    </div>
  `,
  providers: [DeparturesBoardStyle, { provide: DEPARTURES_BOARD_INSTANCE, useExisting: OxDeparturesBoard }, { provide: PARENT_INSTANCE, useExisting: OxDeparturesBoard }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDeparturesBoard extends BaseComponent<DeparturesBoardPassThrough> {
  componentName = 'OxDeparturesBoard';
  $pcOxDeparturesBoard: OxDeparturesBoard | undefined = inject(DEPARTURES_BOARD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DeparturesBoardStyle);

  /** The departures, in the order they are shown. */
  readonly departures = input<readonly Departure[]>([]);
  /** Makes every row a button. */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** The accessible name of the board (`Departures from Utrecht Centraal`, already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxDeparturesBoardNote` as an input, for a wrapper that passes its own content on. */
  readonly noteTemplate = input<TemplateRef<DeparturesBoardNoteContext> | null>(null);

  /** A row was pressed. For a link, call `originalEvent.preventDefault()` to open it with your router. */
  readonly onSelect = output<{ readonly originalEvent: MouseEvent; readonly departure: Departure }>();

  private readonly noteChild = contentChild(OxDeparturesBoardNote);
  protected readonly ownNote = computed(() => this.noteTemplate() ?? this.noteChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, DEPARTURES_BOARD_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label']);
  }
}
