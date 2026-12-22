import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { type CoordinateOrder, type LngLat, MAP_CONTROLLER, type MapController, type MapInset, fitCamera, fillText } from 'optimus-ext/geo';
import { OX_MAP, injectTexts } from 'optimus-ext/maplibre';
import { type GotoPlace, type GotoProblem, type GotoResolution, type GotoTarget, frameOfTarget, looksLikeCoordinates, matchPlaces, resolveGoto } from './map-goto-model';
import { MapGotoStyle } from './map-goto-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapGotoPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  field?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  input?: Record<string, unknown>;
  button?: Record<string, unknown>;
  list?: Record<string, unknown>;
  option?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  message?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: the `placeholder`, why text is not somewhere to go
 * (`format`, `axes`, `minutes`, `latitude`, `longitude`, `noPlace` with `{text}`, `empty`) and what was
 * assumed (`assumedLatLon`, `assumedLonLat`). Under `translation.aria` are the names of the field
 * (`label`), the button (`go`) and the list of places (`places`).
 */
export const MAP_GOTO_TRANSLATION_KEYS = {
  placeholder: 'oxMapGotoPlaceholder',
  empty: 'oxMapGotoEmpty',
  format: 'oxMapGotoFormat',
  axes: 'oxMapGotoAxes',
  minutes: 'oxMapGotoMinutes',
  latitude: 'oxMapGotoLatitude',
  longitude: 'oxMapGotoLongitude',
  noPlace: 'oxMapGotoNoPlace',
  assumedLatLon: 'oxMapGotoAssumedLatLon',
  assumedLonLat: 'oxMapGotoAssumedLonLat',
  label: 'oxMapGotoLabel',
  go: 'oxMapGotoGo',
  places: 'oxMapGotoPlaces',
} as const;
type TextKey = keyof typeof MAP_GOTO_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  placeholder: 'Place or coordinates',
  empty: 'Type a place or coordinates.',
  format: 'Not a place or a position. Try 52.37, 4.89 or 52°22′ N 4°53′ E.',
  axes: 'Give one latitude (N or S) and one longitude (E or W).',
  minutes: 'Minutes and seconds go up to 59.',
  latitude: 'Latitude is between −90 and 90.',
  longitude: 'Longitude is between −180 and 180.',
  noPlace: 'No single place matches “{text}”.',
  assumedLatLon: 'Read as latitude, longitude',
  assumedLonLat: 'Read as longitude, latitude',
  label: 'Go to a place or coordinates',
  go: 'Go',
  places: 'Places',
};
const SPOKEN: readonly TextKey[] = ['label', 'go', 'places'];

/** What the field did: where it went, and what the text said. */
export interface MapGo {
  readonly kind: 'coordinates' | 'place';
  readonly target: GotoTarget;
  /** The position, for coordinates. */
  readonly position?: LngLat;
  /** The place, when one was chosen. */
  readonly place?: GotoPlace;
  /** The text as typed. */
  readonly text: string;
}

/** A place in the list with its state, for a template that draws it. */
export interface GotoPlaceView {
  readonly place: GotoPlace;
  /** The one the arrow keys are on. */
  readonly active: boolean;
}
export interface GotoPlaceContext {
  readonly $implicit: GotoPlaceView;
}

/** Draws each place in the list, in place of the label and detail. The option keeps its role, state and keys. */
@Directive({ selector: 'ng-template[oxMapGotoPlace]' })
export class OxMapGotoPlace {
  readonly template = inject<TemplateRef<GotoPlaceContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapGotoPlace, context: unknown): context is GotoPlaceContext {
    void context;
    return true;
  }
}

const MAP_GOTO_INSTANCE = new InjectionToken<OxMapGoto>('MAP_GOTO_INSTANCE');
const NO_INSET: MapInset = { left: 0, right: 0, top: 0, bottom: 0 };
let nextId = 0;

/**
 * A compact field that takes the place to go to: coordinates (decimal or degrees-minutes-seconds, with
 * letters or signs, `lat, lon` or `lon, lat` where the numbers say which), the name of one of the `places`
 * you give (with suggestions as you type), or a `target` your page sets (a point, an area, a saved view).
 * The map moves there clear of what covers it (`inset`). Text that is not somewhere to go says why, in
 * words, and a guess at the order is said too.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-goto oxCorner="top-left" [places]="cities" (onGo)="recent.add($event)" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-goto',
  imports: [Bind, ButtonModule, InputText, NgTemplateOutlet],
  template: `
    <div [class]="cx('field')" [pBind]="ptm('field')" [attr.data-invalid]="problem() ? '' : null">
      <i [class]="cx('icon') + ' pi pi-search'" [pBind]="ptm('icon')" aria-hidden="true"></i>
      <input
        pInputText
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        [class]="cx('input')"
        [pBind]="ptm('input')"
        [value]="text()"
        [placeholder]="texts().placeholder"
        [attr.aria-label]="texts().label"
        [attr.aria-expanded]="listOpen()"
        [attr.aria-controls]="listId"
        aria-autocomplete="list"
        [attr.aria-activedescendant]="activeId()"
        [attr.aria-invalid]="problem() ? 'true' : null"
        [attr.aria-describedby]="message() ? messageId : null"
        (input)="type($any($event.target).value)"
        (keydown)="key($event)"
        (focus)="focused.set(true)"
        (blur)="leave()"
      />
      <p-button type="submit" icon="pi pi-arrow-right" [styleClass]="cx('button')" [pt]="{ root: ptm('button') }" [ariaLabel]="texts().go" (onClick)="submit()" />
    </div>
    @if (listOpen()) {
      <ul [id]="listId" role="listbox" [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="texts().places">
        @for (view of views(); track view.place.id) {
          <li role="option" [id]="optionId(view.place)" [class]="cx('option')" [pBind]="ptm('option')" [attr.aria-selected]="view.active" tabindex="-1" (mousedown)="$event.preventDefault()" (click)="choose(view.place)" (keydown.enter)="choose(view.place)">
            @if (ownPlace(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
            } @else {
              <span>{{ view.place.label }}</span>
              @if (view.place.detail) {
                <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ view.place.detail }}</span>
              }
            }
          </li>
        }
      </ul>
    }
    @if (message(); as message) {
      <p [id]="messageId" [class]="cx('message')" [pBind]="ptm('message')" [attr.data-tone]="problem() ? 'error' : 'info'" role="status">{{ message }}</p>
    }
  `,
  providers: [MapGotoStyle, { provide: MAP_GOTO_INSTANCE, useExisting: OxMapGoto }, { provide: PARENT_INSTANCE, useExisting: OxMapGoto }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapGoto extends BaseComponent<MapGotoPassThrough> {
  componentName = 'OxMapGoto';
  $pcOxMapGoto: OxMapGoto | undefined = inject(MAP_GOTO_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapGotoStyle);

  /** The map to move; inside `ox-map` leave it out. */
  readonly map = input<MapController | null>(null);
  /** Places to find by name; none is fine, then only coordinates are taken. */
  readonly places = input<readonly GotoPlace[]>([]);
  /** Somewhere to go, set by your page (a point, an area, a saved view): the map moves there when it changes to something. It is not reported by `onGo`. */
  readonly target = input<GotoTarget | null>(null);
  /** What is typed; two-way. */
  readonly text = model('');
  /** Which comes first when the numbers do not say. */
  readonly order = input<CoordinateOrder>('lat-lon');
  /** The zoom a point goes to, unless it names its own. */
  readonly pointZoom = input(15);
  /** The deepest zoom an area or saved view is fitted to. */
  readonly maxZoom = input(17);
  /** Pixels of the map covered by panels: the target is put in the middle of the rest (`insetFor` measures them). */
  readonly inset = input<MapInset>(NO_INSET);
  /** `oxMapGotoPlace` as an input, for a wrapper that passes its own content on. */
  readonly placeTemplate = input<TemplateRef<GotoPlaceContext> | null>(null);

  /** The map was sent somewhere by what was typed or chosen. */
  readonly onGo = output<MapGo>();
  /** What was typed is not somewhere to go, and why. */
  readonly onInvalid = output<GotoProblem>();

  private readonly slot = contentChild(OxMapGotoPlace);
  protected readonly ownPlace = computed(() => this.placeTemplate() ?? this.slot()?.template ?? null);
  protected readonly texts = injectTexts<TextKey>(this.config, MAP_GOTO_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  private readonly ref = inject(OX_MAP, { optional: true });
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });

  private readonly serial = nextId++;
  protected readonly listId = `ox-map-goto-list-${this.serial}`;
  protected readonly messageId = `ox-map-goto-message-${this.serial}`;
  protected readonly focused = signal(false);
  private readonly active = signal(-1);
  /** The reason the last try did not go anywhere; cleared by typing. */
  private readonly failed = signal<GotoProblem | null>(null);
  private readonly dismissed = signal(false);
  /** The last go read the numbers in the `order` for want of anything that says which is which. Cleared by typing. */
  private readonly assumed = signal(false);

  protected readonly suggestions = computed(() => (this.places().length ? matchPlaces(this.places(), looksLikeCoordinates(this.text()) ? '' : this.text()) : []));
  protected readonly listOpen = computed(() => this.focused() && !this.dismissed() && this.suggestions().length > 0 && !looksLikeCoordinates(this.text()));
  protected readonly views = computed<readonly GotoPlaceView[]>(() => this.suggestions().map((place, index) => ({ place, active: index === this.active() })));
  protected readonly activeId = computed(() => {
    const place = this.listOpen() ? this.suggestions()[this.active()] : undefined;
    return place ? this.optionId(place) : null;
  });
  protected readonly problem = computed(() => this.failed());
  /** What is shown under the field: the reason, or the order that was assumed. */
  protected readonly message = computed(() => {
    const texts = this.texts();
    const reason = this.failed();
    if (reason) return fillText(texts[reason], { text: this.text() });
    return this.assumed() ? (this.order() === 'lat-lon' ? texts.assumedLatLon : texts.assumedLonLat) : null;
  });

  constructor() {
    super();
    effect(() => {
      const target = this.target();
      const map = this.ref?.map();
      if (target && (map || !this.ref)) untracked(() => this.moveTo(target));
    });
  }

  protected optionId(place: GotoPlace): string {
    return `${this.listId}-${place.id}`;
  }

  protected type(value: string): void {
    this.text.set(value);
    this.failed.set(null);
    this.assumed.set(false);
    this.dismissed.set(false);
    this.active.set(-1);
  }

  protected leave(): void {
    this.focused.set(false);
    this.active.set(-1);
  }

  protected key(event: KeyboardEvent): void {
    const count = this.suggestions().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!count) return;
      event.preventDefault();
      this.dismissed.set(false);
      this.active.update((now) => (event.key === 'ArrowDown' ? (now + 1) % count : (now - 1 + count) % count));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const place = this.listOpen() ? this.suggestions()[this.active()] : undefined;
      if (place) this.choose(place);
      else this.submit();
    } else if (event.key === 'Escape' && this.listOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.dismissed.set(true);
    }
  }

  /** Goes where the text says, or reports why it cannot. */
  submit(): void {
    const text = this.text();
    this.apply(resolveGoto(text, this.places(), this.order(), this.pointZoom()), text);
  }

  /** Goes to a place of the list, as a choice there does. */
  choose(place: GotoPlace): void {
    this.text.set(place.label);
    this.failed.set(null);
    this.assumed.set(false);
    this.dismissed.set(true);
    this.active.set(-1);
    this.moveTo(place.target);
    this.onGo.emit({ kind: 'place', target: place.target, place, text: place.label });
  }

  private apply(result: GotoResolution, text: string): void {
    this.dismissed.set(true);
    if (!result.ok) {
      this.failed.set(result.reason);
      this.onInvalid.emit(result.reason);
      return;
    }
    this.failed.set(null);
    this.assumed.set(result.kind === 'coordinates' && result.assumed);
    this.moveTo(result.target);
    this.onGo.emit(result.kind === 'place' ? { kind: 'place', target: result.target, place: result.place, text } : { kind: 'coordinates', target: result.target, position: result.position, text });
  }

  /** Moves the map to a target, clear of what covers it. */
  moveTo(target: GotoTarget): void {
    const frame = frameOfTarget(target, this.pointZoom());
    const inset = this.inset();
    if (this.ref && !this.map()) {
      this.ref.controller.frameCamera(frame, { inset, maxZoom: this.maxZoom() });
      return;
    }
    // A map that is not `ox-map`: fly to the camera worked out for its size.
    const map = this.map() ?? this.injected;
    const element = map?.element();
    if (!map) return;
    const size = { width: element?.clientWidth ?? 0, height: element?.clientHeight ?? 0 };
    const fitted = size.width && size.height ? fitCamera({ center: frame.center, zoom: frame.zoom, bounds: frame.bounds }, size, inset) : frame;
    map.flyTo(fitted.center, Math.min(fitted.zoom, this.maxZoom()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
