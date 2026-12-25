import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { MAP_CONTROLLER, type MapController, fillText, formatDistance, readMapTexts } from 'optimus-ext/geo';
import { type OxStopContext, OxStopList } from 'optimus-ext/stop-list';
import { map as mapTo } from 'rxjs';
import {
  DEFAULT_TRAVEL_MODES,
  type DirectionsRequest,
  type DirectionsRoute,
  type DirectionsState,
  type DirectionsStep,
  type DirectionsStop,
  MAX_DIRECTIONS_STOPS,
  type TravelModeOption,
  addStop,
  canRequest,
  ensureEnds,
  localDateTime,
  moveStop,
  removeStop,
  requestKey,
  requestOf,
  setStop,
  swapEnds,
  travelTimeParts,
} from './map-directions-model';
import { DRAWN_MODES, OxTravelModeIcon } from './map-directions-icons';
import { MapDirectionsStyle } from './map-directions-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapDirectionsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  modes?: Record<string, unknown>;
  mode?: Record<string, unknown>;
  modeNote?: Record<string, unknown>;
  trip?: Record<string, unknown>;
  stop?: Record<string, unknown>;
  field?: Record<string, unknown>;
  add?: Record<string, unknown>;
  when?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  body?: Record<string, unknown>;
  routes?: Record<string, unknown>;
  route?: Record<string, unknown>;
  time?: Record<string, unknown>;
  text?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  tag?: Record<string, unknown>;
  steps?: Record<string, unknown>;
  step?: Record<string, unknown>;
  stepIcon?: Record<string, unknown>;
  status?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`. Top-level (visible): the stops'
 * placeholders (`placeFrom`, `placeTo`, `placeVia`), `addStop`, `swap`, the departure choices
 * (`leaveNow`, `leaveAt`, `arriveBy`), `getDirections`, `routes`, `steps`, `noRoute`, `failed`,
 * `searching`, `hours` and `minutes` (`{n}`), `lessThanMinute`, `stopsCount` (`{n}`) and the default
 * modes (`modeCar`, `modeBike`, `modeFoot`, `modeTransit`). Spoken, so under `translation.aria`:
 * `label`, `modes`, `removeStop` (`{name}`), `stopName` (`{n}`), `departure`,
 * `routeList`, `stepList`, `routeSummary` (`{time}`, `{distance}`) and `time`.
 */
export const MAP_DIRECTIONS_TRANSLATION_KEYS = {
  placeFrom: 'oxMapDirectionsPlaceFrom',
  placeTo: 'oxMapDirectionsPlaceTo',
  placeVia: 'oxMapDirectionsPlaceVia',
  addStop: 'oxMapDirectionsAddStop',
  swap: 'oxMapDirectionsSwap',
  leaveNow: 'oxMapDirectionsLeaveNow',
  leaveAt: 'oxMapDirectionsLeaveAt',
  arriveBy: 'oxMapDirectionsArriveBy',
  getDirections: 'oxMapDirectionsGetDirections',
  routes: 'oxMapDirectionsRoutes',
  steps: 'oxMapDirectionsSteps',
  noRoute: 'oxMapDirectionsNoRoute',
  failed: 'oxMapDirectionsFailed',
  searching: 'oxMapDirectionsSearching',
  hours: 'oxMapDirectionsHours',
  minutes: 'oxMapDirectionsMinutes',
  lessThanMinute: 'oxMapDirectionsLessThanMinute',
  modeCar: 'oxMapDirectionsModeCar',
  modeBike: 'oxMapDirectionsModeBike',
  modeFoot: 'oxMapDirectionsModeFoot',
  modeTransit: 'oxMapDirectionsModeTransit',
  label: 'oxMapDirectionsLabel',
  modes: 'oxMapDirectionsModes',
  removeStop: 'oxMapDirectionsRemoveStop',
  stopName: 'oxMapDirectionsStopName',
  departure: 'oxMapDirectionsDeparture',
  routeList: 'oxMapDirectionsRouteList',
  stepList: 'oxMapDirectionsStepList',
  routeSummary: 'oxMapDirectionsRouteSummary',
  time: 'oxMapDirectionsTime',
} as const;

type TextKey = keyof typeof MAP_DIRECTIONS_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'modes', 'removeStop', 'stopName', 'departure', 'routeList', 'stepList', 'routeSummary', 'time'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  placeFrom: 'Choose starting point',
  placeTo: 'Choose destination',
  placeVia: 'Add a stop',
  addStop: 'Add stop',
  swap: 'Swap start and destination',
  leaveNow: 'Leave now',
  leaveAt: 'Leave at',
  arriveBy: 'Arrive by',
  getDirections: 'Get directions',
  routes: 'Routes',
  steps: 'Steps',
  noRoute: 'No route found between these places.',
  failed: 'The route could not be calculated.',
  searching: 'Finding routes…',
  hours: '{n} h',
  minutes: '{n} min',
  lessThanMinute: '< 1 min',
  modeCar: 'Car',
  modeBike: 'Bike',
  modeFoot: 'Walk',
  modeTransit: 'Public transport',
  label: 'Directions',
  modes: 'Travel mode',
  removeStop: 'Remove {name}',
  stopName: 'Stop {n}',
  departure: 'When',
  routeList: 'Route alternatives',
  stepList: 'Route steps',
  routeSummary: '{time}, {distance}',
  time: 'Time',
};

/** What the stop template gets: the stop with its place in the trip, and the moves a stop's field makes. */
export interface DirectionsStopContext extends OxStopContext<DirectionsStop> {
  /** What an empty field asks for ("Choose destination"). */
  readonly placeholder: string;
  /** A name for the stop for a screen reader. */
  readonly name: string;
  /** Changes this stop (its name while typing, its position once chosen). */
  readonly set: (patch: Partial<Omit<DirectionsStop, 'id'>>) => void;
  /** Removes this stop (the ends are emptied). */
  readonly remove: () => void;
  readonly moveUp: () => void;
  readonly moveDown: () => void;
}

/** Draws a stop's field in place of the text box and its buttons, for a geocoding search of your own. */
@Directive({ selector: 'ng-template[oxMapDirectionsStop]' })
export class OxMapDirectionsStop {
  readonly template = inject<TemplateRef<DirectionsStopContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapDirectionsStop, context: unknown): context is DirectionsStopContext {
    void context;
    return true;
  }
}

/** What the departure template gets. */
export interface DirectionsDepartureContext {
  /** Local time (`2026-11-07T14:30`), `null` for now. */
  readonly $implicit: string | null;
  readonly arriveBy: boolean;
  /** Sets when to leave (`null` is now) and whether that is the arrival. */
  readonly set: (departAt: string | null, arriveBy: boolean) => void;
}

/** Draws the departure slot in place of "Leave now / Leave at / Arrive by" and its time field. */
@Directive({ selector: 'ng-template[oxMapDirectionsDeparture]' })
export class OxMapDirectionsDeparture {
  readonly template = inject<TemplateRef<DirectionsDepartureContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapDirectionsDeparture, context: unknown): context is DirectionsDepartureContext {
    void context;
    return true;
  }
}

/** One text of a stop's position, for the default field: its name, else its coordinates. */
function stopText(stop: DirectionsStop): string {
  if (stop.name) return stop.name;
  return stop.position ? `${stop.position[1].toFixed(5)}, ${stop.position[0].toFixed(5)}` : '';
}

const MAP_DIRECTIONS_INSTANCE = new InjectionToken<OxMapDirections>('MAP_DIRECTIONS_INSTANCE');
let nextId = 0;

/**
 * A trip planner's panel: from, stops on the way (add, remove, swap two neighbours),
 * the way of travelling, when to leave or arrive, and the answer: alternatives with time and
 * distance, and the steps of the chosen one. It asks nothing itself: when a complete trip, mode or
 * time changes it says `onRequest` (once for the same question), and you answer with `routes` and a
 * `state`. A loading, empty or failed answer is said in words, with a retry. Picking a step reports
 * it and, in `ox-map`, flies the map there. Each stop's field is a text box that reports typing as
 * the stop's `name`; give `oxMapDirectionsStop` to put your own search there.
 *
 * ```html
 * <ox-map-directions [(stops)]="stops" [(mode)]="mode" [routes]="routes()" [state]="state()" (onRequest)="ask($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-directions',
  imports: [Bind, NgTemplateOutlet, FormsModule, ButtonModule, InputText, SelectButton, TooltipModule, OxEmptyState, OxStopList, OxTravelModeIcon],
  template: `
    @let texts = texts$();
    <div [class]="cx('modes')" [pBind]="ptm('modes')" role="group" [attr.aria-label]="texts.modes">
      @for (option of modeButtons(); track option.id) {
        <button type="button" [class]="cx('mode')" [pBind]="ptm('mode')" [attr.data-mode]="option.id" [attr.aria-pressed]="mode() === option.id" [attr.aria-label]="option.note ? option.label + ', ' + option.note : option.label" [pTooltip]="option.label" tooltipPosition="bottom" (click)="mode.set(option.id)">
          @if (option.icon) {
            <i [class]="option.icon" aria-hidden="true"></i>
          } @else if (option.drawn) {
            <svg data-p-icon="ox-travel-mode" [mode]="option.id" aria-hidden="true"></svg>
          } @else {
            {{ option.label }}
          }
          @if (option.note) {
            <span [class]="cx('modeNote')" [pBind]="ptm('modeNote')">{{ option.note }}</span>
          }
        </button>
      }
    </div>
    <div [class]="cx('trip')" [pBind]="ptm('trip')">
      <ox-stop-list [stops]="stops()" [template]="wrapped()" [actionLabel]="texts.swap" (onAction)="swap()" swappable (onSwap)="exchange($event)" />
    </div>
    @if (stops().length < maxStops()) {
      <p-button [class]="cx('add')" type="button" size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="texts.addStop" (onClick)="add()" />
    }
    @if (showDeparture()) {
      <div [class]="cx('when')" [pBind]="ptm('when')">
        @if (ownDeparture(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="departureContext()" />
        } @else {
          <p-selectbutton size="small" [options]="whenOptions()" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="when()" (ngModelChange)="setWhen($event)" [ariaLabel]="texts.departure" />
          @if (departAt(); as time) {
            <input pInputText type="datetime-local" [value]="time" [attr.aria-label]="arriveBy() ? texts.arriveBy : texts.leaveAt" (change)="departAt.set($any($event.target).value || null)" />
          }
        }
      </div>
    }
    @if (!autoRequest()) {
      <p-button [class]="cx('add')" type="button" size="small" icon="pi pi-directions" [label]="texts.getDirections" [disabled]="!ready()" (onClick)="request(true)" />
    }
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @switch (state()) {
        @case ('loading') {
          <div [class]="cx('status')" [pBind]="ptm('status')"><ox-empty-state kind="loading" [compact]="true" [title]="texts.searching" /></div>
        }
        @case ('error') {
          <div [class]="cx('status')" [pBind]="ptm('status')"><ox-empty-state kind="error" [compact]="true" [title]="error() ?? texts.failed" (onAction)="request(true); onRetry.emit()" /></div>
        }
        @case ('empty') {
          <div [class]="cx('status')" [pBind]="ptm('status')"><ox-empty-state kind="no-results" icon="pi pi-directions" [compact]="true" [showActionButton]="false" [title]="texts.noRoute" /></div>
        }
        @case ('ready') {
          @if (ready() && routes().length) {
            <h3 [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts.routes }}</h3>
            <ul [class]="cx('routes')" [pBind]="ptm('routes')" [attr.aria-label]="texts.routeList">
              @for (route of routes(); track route.id) {
                <li>
                  <button type="button" [class]="cx('route')" [pBind]="ptm('route')" [attr.aria-pressed]="route.id === selectedId()" [attr.data-route]="route.id" [attr.aria-label]="routeWords(route)" (click)="selectedId.set(route.id)">
                    <span [class]="cx('time')" [pBind]="ptm('time')">{{ time(route.duration) }}</span>
                    <span [class]="cx('text')" [pBind]="ptm('text')">
                      <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ distance(route.distance) }}{{ route.summary ? ' · ' + route.summary : '' }}</span>
                    </span>
                    @if (route.tag) {
                      <span [class]="cx('tag')" [pBind]="ptm('tag')">{{ route.tag }}</span>
                    }
                  </button>
                </li>
              }
            </ul>
          }
          @if (ready() && chosenSteps().length) {
            <h3 [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts.steps }}</h3>
            <ol [class]="cx('steps')" [pBind]="ptm('steps')" [attr.aria-label]="texts.stepList">
              @for (step of chosenSteps(); track step.id) {
                <li>
                  <button type="button" [class]="cx('step')" [pBind]="ptm('step')" [attr.data-step]="step.id" (click)="pickStep(step)">
                    <i [class]="cx('stepIcon') + ' ' + (step.icon ?? 'pi pi-arrow-right')" [pBind]="ptm('stepIcon')" aria-hidden="true"></i>
                    <span [class]="cx('text')" [pBind]="ptm('text')">
                      <span>{{ step.instruction }}</span>
                      @if (step.distance !== undefined) {
                        <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ distance(step.distance) }}</span>
                      }
                    </span>
                  </button>
                </li>
              }
            </ol>
          }
        }
      }
    </div>
    <span [class]="cx('hidden')" role="status" aria-live="polite">{{ announcement() }}</span>

    <ng-template #stopWrap let-stop let-index="index" let-first="first" let-last="last">
      @let context = stopContext(stop, index, first, last);
      @if (ownStop(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="context" />
      } @else {
        <div [class]="cx('stop')" [pBind]="ptm('stop')">
          <input
            pInputText
            pSize="small"
            [class]="cx('field')"
            [pBind]="ptm('field')"
            [value]="context.text"
            [placeholder]="context.placeholder"
            [attr.aria-label]="context.placeholder"
            autocomplete="off"
            (input)="context.set({ name: $any($event.target).value, position: null })"
          />
          @if (stops().length > 2 || stop.name || stop.position) {
            <p-button [class]="cx('remove')" type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="fill(texts.removeStop, context.name)" (onClick)="context.remove()" />
          }
        </div>
      }
    </ng-template>
  `,
  providers: [MapDirectionsStyle, { provide: MAP_DIRECTIONS_INSTANCE, useExisting: OxMapDirections }, { provide: PARENT_INSTANCE, useExisting: OxMapDirections }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapDirections extends BaseComponent<MapDirectionsPassThrough> {
  componentName = 'OxMapDirections';
  $pcOxMapDirections: OxMapDirections | undefined = inject(MAP_DIRECTIONS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapDirectionsStyle);

  /** The trip, first to last; two-way. Fewer than two are filled up with empty ends. */
  readonly stops = model<readonly DirectionsStop[]>([]);
  /** The way of travelling, an `id` of `modes`; two-way. */
  readonly mode = model('car');
  /** The ways of travelling to offer; car, bike, walking and public transport by default. */
  readonly modes = input<readonly TravelModeOption[]>(DEFAULT_TRAVEL_MODES);
  /** When to leave, local time (`2026-11-07T14:30`); `null` is now; two-way. */
  readonly departAt = model<string | null>(null);
  /** `departAt` is when to be there; two-way. */
  readonly arriveBy = model(false);
  /** The alternatives, best first. Your answer to `onRequest`. */
  readonly routes = input<readonly DirectionsRoute[]>([]);
  /** The `id` of the route chosen; two-way. Without a choice the first is the chosen one. */
  readonly selectedId = model<string | null>(null);
  /** Where the answer stands: `loading`, `ready`, `empty` (no route) or `error`. */
  readonly state = input<DirectionsState>('idle');
  /** The words for a failure (already translated); a default when `null`. */
  readonly error = input<string | null>(null);
  /** The most points a trip may have. */
  readonly maxStops = input(MAX_DIRECTIONS_STOPS);
  /** Asks (`onRequest`) as soon as the trip is complete and whenever it changes; without it a "Get directions" button asks. */
  readonly autoRequest = input(true, { transform: booleanAttribute });
  /** The "Leave now / Leave at / Arrive by" row. */
  readonly showDeparture = input(true, { transform: booleanAttribute });
  /** The zoom a picked step flies to. */
  readonly stepZoom = input(17);
  /** The map to move, when the panel is not inside `ox-map`. */
  readonly map = input<MapController | null>(null);
  /** `oxMapDirectionsStop` as an input, for a wrapper that passes its own content on. */
  readonly stopTemplate = input<TemplateRef<DirectionsStopContext> | null>(null);
  /** `oxMapDirectionsDeparture` as an input. */
  readonly departureTemplate = input<TemplateRef<DirectionsDepartureContext> | null>(null);

  /** A route should be computed: the trip is complete and something about it changed. */
  readonly onRequest = output<DirectionsRequest>();
  /** Try again was pressed after a failure; `onRequest` follows. */
  readonly onRetry = output<void>();
  /** A step was picked. */
  readonly onStepSelect = output<DirectionsStep>();

  private readonly stopChild = contentChild(OxMapDirectionsStop);
  private readonly departureChild = contentChild(OxMapDirectionsDeparture);
  private readonly stopWrap = viewChild.required<TemplateRef<OxStopContext<DirectionsStop>>>('stopWrap');
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);
  private readonly uid = `ox-map-directions-${nextId++}`;
  private readonly lastKey = signal('');
  private readonly spare = signal(0);
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly ownStop = computed(() => this.stopTemplate() ?? this.stopChild()?.template ?? null);
  protected readonly ownDeparture = computed(() => this.departureTemplate() ?? this.departureChild()?.template ?? null);
  protected readonly ready = computed(() => canRequest(this.stops()));
  protected readonly chosen = computed(() => this.routes().find((route) => route.id === this.selectedId()) ?? this.routes()[0] ?? null);
  protected readonly chosenSteps = computed<readonly DirectionsStep[]>(() => this.chosen()?.steps ?? []);
  protected readonly when = computed(() => (this.departAt() === null ? 'now' : this.arriveBy() ? 'arrive' : 'depart'));
  protected readonly whenOptions = computed(() => [
    { label: this.texts$().leaveNow, value: 'now' },
    { label: this.texts$().leaveAt, value: 'depart' },
    { label: this.texts$().arriveBy, value: 'arrive' },
  ]);
  protected readonly departureContext = computed<DirectionsDepartureContext>(() => ({
    $implicit: this.departAt(),
    arriveBy: this.arriveBy(),
    set: (departAt, arriveBy) => {
      this.departAt.set(departAt);
      this.arriveBy.set(arriveBy);
    },
  }));
  protected readonly modeButtons = computed(() => {
    const texts = this.texts$() as Readonly<Record<string, string>>;
    return this.modes().map((option) => ({
      id: option.id,
      icon: option.icon,
      note: option.note,
      drawn: DRAWN_MODES.includes(option.id),
      label: option.label ?? texts[`mode${option.id.charAt(0).toUpperCase()}${option.id.slice(1)}`] ?? option.id,
    }));
  });
  protected readonly announcement = computed(() => {
    const texts = this.texts$();
    switch (this.state()) {
      case 'loading':
        return texts.searching;
      case 'error':
        return this.error() ?? texts.failed;
      case 'empty':
        return texts.noRoute;
      case 'ready': {
        const route = this.ready() ? this.chosen() : null;
        return route ? fillText(texts.routeSummary, { time: this.time(route.duration), distance: this.distance(route.distance) }) : '';
      }
      default:
        return '';
    }
  });

  constructor() {
    super();
    // A trip always has its two ends.
    effect(() => {
      const stops = this.stops();
      if (stops.length < 2) untracked(() => this.stops.set(ensureEnds(stops, () => this.newId())));
    });
    effect(() => {
      const request = requestOf(this.stops(), this.mode(), this.departAt(), this.arriveBy());
      if (!request || !this.autoRequest()) return;
      untracked(() => this.request(false, request));
    });
  }

  private newId(): string {
    this.spare.update((own) => own + 1);
    return `${this.uid}-stop-${this.spare()}`;
  }

  /** Says `onRequest` for the trip as it is. Without `force`, only when the question is a new one. */
  request(force = false, given?: DirectionsRequest | null): void {
    const request = given ?? requestOf(this.stops(), this.mode(), this.departAt(), this.arriveBy());
    if (!request) return;
    const key = requestKey(request);
    if (!force && key === this.lastKey()) return;
    this.lastKey.set(key);
    this.onRequest.emit(request);
  }

  protected stopContext(stop: DirectionsStop, index: number, first: boolean, last: boolean): DirectionsStopContext & { readonly text: string } {
    const texts = this.texts$();
    const count = this.stops().length;
    return {
      $implicit: stop,
      index,
      first,
      last,
      text: stopText(stop),
      placeholder: first ? texts.placeFrom : last ? texts.placeTo : texts.placeVia,
      name: stopText(stop) || fillText(texts.stopName, { n: index + 1 }),
      set: (patch) => this.stops.set(setStop(this.stops(), index, patch)),
      remove: () => this.stops.set(removeStop(this.stops(), index)),
      moveUp: () => this.stops.set(moveStop(this.stops(), index, index - 1)),
      moveDown: () => this.stops.set(moveStop(this.stops(), index, Math.min(count - 1, index + 1))),
    };
  }

  protected readonly wrapped = computed(() => this.stopWrap());

  protected add(): void {
    this.stops.set(addStop(this.stops(), this.newId(), this.maxStops()));
  }

  protected swap(): void {
    this.stops.set(swapEnds(this.stops()));
  }

  protected exchange(index: number): void {
    this.stops.set(moveStop(this.stops(), index, index + 1));
  }

  protected setWhen(value: 'now' | 'depart' | 'arrive'): void {
    if (value === 'now') this.departAt.set(null);
    else this.departAt.set(this.departAt() ?? localDateTime(new Date()));
    this.arriveBy.set(value === 'arrive');
  }

  protected pickStep(step: DirectionsStep): void {
    this.onStepSelect.emit(step);
    if (step.position) this.controller()?.flyTo(step.position, this.stepZoom());
  }

  protected fill(text: string, name: string): string {
    return fillText(text, { name });
  }

  protected distance(metres: number): string {
    return formatDistance(metres);
  }

  /** "1 h 5 min", "12 min", "< 1 min". */
  protected time(seconds: number): string {
    const texts = this.texts$();
    const { hours, minutes } = travelTimeParts(seconds);
    if (!hours && !minutes) return texts.lessThanMinute;
    return [hours ? fillText(texts.hours, { n: hours }) : '', minutes ? fillText(texts.minutes, { n: minutes }) : ''].filter(Boolean).join(' ');
  }

  protected routeWords(route: DirectionsRoute): string {
    return `${fillText(this.texts$().routeSummary, { time: this.time(route.duration), distance: this.distance(route.distance) })}${route.summary ? `, ${route.summary}` : ''}${route.tag ? `, ${route.tag}` : ''}`;
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_DIRECTIONS_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  }
}
