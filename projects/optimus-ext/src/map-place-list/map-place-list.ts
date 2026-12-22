import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxEmptyState } from 'optimus-ext/empty-state';
import {
  type LngLat,
  type LngLatBox,
  MAP_CONTROLLER,
  type MapController,
  type MapPlace,
  cameraBox,
  fillText,
  formatDistance,
  readMapTexts,
} from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import { type PlaceListSort, focusIndex, placeRows } from './map-place-list-model';
import { MapPlaceListStyle } from './map-place-list-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapPlaceListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  head?: Record<string, unknown>;
  count?: Record<string, unknown>;
  view?: Record<string, unknown>;
  sort?: Record<string, unknown>;
  body?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  row?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  subtitle?: Record<string, unknown>;
  distance?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`: `countOne`, `countMany` (`{n}`),
 * `countView` (`{n}`, `{total}`), `onlyInView`, `byDistance`, `byName`, `empty`, `emptyView`
 * and `loading` are top-level; `list`, `sort` and `away` (`{distance}`) are spoken, so they are
 * under `translation.aria`.
 */
export const MAP_PLACE_LIST_TRANSLATION_KEYS = {
  countOne: 'oxMapPlaceListCountOne',
  countMany: 'oxMapPlaceListCountMany',
  countView: 'oxMapPlaceListCountView',
  onlyInView: 'oxMapPlaceListOnlyInView',
  byDistance: 'oxMapPlaceListByDistance',
  byName: 'oxMapPlaceListByName',
  empty: 'oxMapPlaceListEmpty',
  emptyView: 'oxMapPlaceListEmptyView',
  loading: 'oxMapPlaceListLoading',
  list: 'oxMapPlaceListList',
  sort: 'oxMapPlaceListSort',
  away: 'oxMapPlaceListAway',
} as const;

type TextKey = keyof typeof MAP_PLACE_LIST_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['list', 'sort', 'away'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  countOne: '1 place',
  countMany: '{n} places',
  countView: '{n} of {total} places in view',
  onlyInView: 'Only in view',
  byDistance: 'Nearest',
  byName: 'A–Z',
  empty: 'No places',
  emptyView: 'No places in view',
  loading: 'Loading places…',
  list: 'Places',
  sort: 'Sort places',
  away: '{distance} away',
};

/** A place's row with its words resolved, for a template that draws it. */
export interface MapPlaceListRow<T = unknown> {
  readonly $implicit: MapPlace<T>;
  readonly index: number;
  /** It is the selected place. */
  readonly selected: boolean;
  /** The pointer or the keyboard is on it, or the map's marker is hovered. */
  readonly hovered: boolean;
  /** Formatted ("350 m"); `null` when unknown. */
  readonly distance: string | null;
  /** "350 m away", for a screen reader. */
  readonly distanceWords: string | null;
}

/** Draws what is inside a row's button or link, in place of the icon, title, subtitle and distance. */
@Directive({ selector: 'ng-template[oxMapPlaceListRow]' })
export class OxMapPlaceListRow<T = unknown> {
  readonly template = inject<TemplateRef<MapPlaceListRow<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxMapPlaceListRow<T>, context: unknown): context is MapPlaceListRow<T> {
    void context;
    return true;
  }
}

/** What the actions template gets. */
export interface MapPlaceListActionsContext<T = unknown> {
  readonly $implicit: MapPlace<T>;
  readonly selected: boolean;
}

/** Draws the buttons at the end of a row (save, directions, a menu): beside the row's own button, so they stay separate tab stops. */
@Directive({ selector: 'ng-template[oxMapPlaceListActions]' })
export class OxMapPlaceListActions<T = unknown> {
  readonly template = inject<TemplateRef<MapPlaceListActionsContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxMapPlaceListActions<T>, context: unknown): context is MapPlaceListActionsContext<T> {
    void context;
    return true;
  }
}

const MAP_PLACE_LIST_INSTANCE = new InjectionToken<OxMapPlaceList>('MAP_PLACE_LIST_INSTANCE');
let nextId = 0;

/**
 * A list of places that moves with the map. Hover and selection go both ways: `hoveredId` and
 * `selectedId` are models, so a marker that is hovered lights its row and a row that is hovered or
 * focused can light its marker. "Only in view" narrows the list to what the map shows (the map it
 * sits in, or `bounds`); the list sorts by distance from the map's centre, or by name. A place with
 * an `href` is a real link (a modified click opens it elsewhere, a plain click selects). Up and
 * Down, Home and End move between rows; each row can carry actions of its own.
 *
 * ```html
 * <ox-map-place-list [places]="places" [(selectedId)]="selected" [(hoveredId)]="hovered" />
 * ```
 */
@Component({
  selector: 'ox-map-place-list',
  imports: [Bind, NgTemplateOutlet, FormsModule, SelectButton, ToggleSwitch, OxEmptyState],
  template: `
    @let texts = texts$();
    @if (showControls()) {
      <div [class]="cx('head')" [pBind]="ptm('head')">
        @if (showSort()) {
          <p-selectbutton
            size="small"
            [class]="cx('sort')"
            [options]="sortOptions()"
            optionLabel="label"
            optionValue="value"
            [allowEmpty]="false"
            [ngModel]="sort()"
            (ngModelChange)="sort.set($event)"
            [ariaLabel]="texts.sort"
          />
        }
        @if (showViewSwitch()) {
          <span [class]="cx('view')" [pBind]="ptm('view')">
            <p-toggleswitch [autofocus]="false" [inputId]="uid + '-view'" [ngModel]="onlyInView()" (ngModelChange)="onlyInView.set($event)" />
            <label [for]="uid + '-view'">{{ texts.onlyInView }}</label>
          </span>
        }
        <p [class]="cx('count')" [pBind]="ptm('count')" role="status">{{ countText() }}</p>
      </div>
    }
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @if (loading()) {
        <ox-empty-state kind="loading" [compact]="true" [title]="texts.loading" />
      } @else if (!rows().length) {
        <ox-empty-state kind="empty" icon="pi pi-map-marker" [compact]="true" [showActionButton]="false" [title]="onlyInView() && total() ? texts.emptyView : texts.empty" />
      } @else {
        <!-- The keys are heard from the rows' own buttons and links, which bubble to the list. -->
        <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
        <ul [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="texts.list" (keydown)="onKey($event)">
          @for (row of rows(); track row.$implicit.id) {
            <li
              [class]="cx('item', { hovered: row.hovered, selected: row.selected })"
              [pBind]="ptm('item')"
              [attr.data-place]="row.$implicit.id"
              (mouseenter)="hoveredId.set(row.$implicit.id)"
              (mouseleave)="hoveredId.set(null)"
              (focusin)="hoveredId.set(row.$implicit.id)"
              (focusout)="onFocusOut($event, row.$implicit.id)"
            >
              @if (row.$implicit.href; as href) {
                <a [class]="cx('row')" [pBind]="ptm('row')" [href]="href" data-row [attr.aria-current]="row.selected ? 'true' : null" (click)="onRowClick($event, row.$implicit)">
                  <ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="row" />
                </a>
              } @else {
                <button type="button" [class]="cx('row')" [pBind]="ptm('row')" data-row [attr.aria-pressed]="row.selected" (click)="onRowClick($event, row.$implicit)">
                  <ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="row" />
                </button>
              }
              @if (ownActions(); as actions) {
                <div [class]="cx('actions')" [pBind]="ptm('actions')">
                  <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: row.$implicit, selected: row.selected }" />
                </div>
              }
            </li>
          }
        </ul>
      }
    </div>

    <ng-template #defaultRow let-place let-distance="distance" let-words="distanceWords">
      <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-place-color]="place.color ?? null" aria-hidden="true">
        <i [class]="place.icon ?? 'pi pi-map-marker'"></i>
      </span>
      <span [class]="cx('text')" [pBind]="ptm('text')">
        <span [class]="cx('title')" [pBind]="ptm('title')">{{ place.title }}</span>
        @if (place.subtitle ?? place.address; as subtitle) {
          <span [class]="cx('subtitle')" [pBind]="ptm('subtitle')">{{ subtitle }}</span>
        }
      </span>
      @if (distance) {
        <span [class]="cx('distance')" [pBind]="ptm('distance')">
          <span aria-hidden="true">{{ distance }}</span>
          <span [class]="cx('hidden')">{{ words }}</span>
        </span>
      }
    </ng-template>
  `,
  providers: [MapPlaceListStyle, { provide: MAP_PLACE_LIST_INSTANCE, useExisting: OxMapPlaceList }, { provide: PARENT_INSTANCE, useExisting: OxMapPlaceList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapPlaceList<T = unknown> extends BaseComponent<MapPlaceListPassThrough> {
  componentName = 'OxMapPlaceList';
  $pcOxMapPlaceList: OxMapPlaceList | undefined = inject(MAP_PLACE_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapPlaceListStyle);

  /** The places to list. */
  readonly places = input<readonly MapPlace<T>[]>([]);
  /** The `id` of the place the pointer or keyboard is on, or whose marker is hovered; two-way. */
  readonly hoveredId = model<string | null>(null);
  /** The `id` of the selected place; two-way. A change from outside scrolls its row into view. */
  readonly selectedId = model<string | null>(null);
  /** Lists only the places the map shows; two-way, with a switch above the list. */
  readonly onlyInView = model(false);
  /** `distance` (nearest first) or `name`; two-way. */
  readonly sort = model<PlaceListSort>('distance');
  /** The area `onlyInView` keeps, `[[west, south], [east, north]]`; the map's own view when `null`. */
  readonly bounds = input<LngLatBox | null>(null);
  /** Where distances are from; the map's centre when `null` and the list is on a map. */
  readonly from = input<LngLat | null>(null);
  /** The places are on their way: a skeleton instead of the list. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The count line, the "only in view" switch and the sort. */
  readonly showControls = input(true, { transform: booleanAttribute });
  /** The switch "Only in view". */
  readonly showViewSwitch = input(true, { transform: booleanAttribute });
  /** The sort buttons. */
  readonly showSort = input(true, { transform: booleanAttribute });
  /** The map to measure from and follow, when the list is not inside `ox-map`. */
  readonly map = input<MapController | null>(null);
  /** `oxMapPlaceListRow` as an input, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<MapPlaceListRow<T>> | null>(null);
  /** `oxMapPlaceListActions` as an input. */
  readonly actionsTemplate = input<TemplateRef<MapPlaceListActionsContext<T>> | null>(null);

  /** A row was activated by click, Enter or Space (a modified click on a link is left to the browser). */
  readonly onSelect = output<MapPlace<T>>();

  private readonly rowChild = contentChild(OxMapPlaceListRow);
  private readonly actionsChild = contentChild(OxMapPlaceListActions);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly uid = `ox-map-place-list-${nextId++}`;
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly defaultRow = viewChild.required<TemplateRef<MapPlaceListRow<T>>>('defaultRow');
  protected readonly activeRow = computed(() => this.rowTemplate() ?? this.rowChild()?.template ?? this.defaultRow());
  protected readonly ownActions = computed(() => this.actionsTemplate() ?? this.actionsChild()?.template ?? null);

  protected readonly sortOptions = computed(() => [
    { label: this.texts$().byDistance, value: 'distance' },
    { label: this.texts$().byName, value: 'name' },
  ]);

  private readonly box = computed<LngLatBox | null>(() => {
    const own = this.bounds();
    if (own) return own;
    const controller = this.controller();
    return cameraBox(controller?.camera() ?? null, controller?.element() ?? null);
  });
  private readonly origin = computed(() => this.from() ?? this.controller()?.camera()?.center ?? null);
  private readonly listed = computed(() =>
    placeRows(this.places(), { box: this.box(), onlyInView: this.onlyInView(), from: this.origin(), sort: this.sort(), locale: undefined }),
  );
  protected readonly total = computed(() => this.listed().total);

  /** The places listed now, in order: what "only in view" and the sort leave. */
  readonly visible = computed(() => this.listed().rows);

  protected readonly rows = computed<readonly MapPlaceListRow<T>[]>(() => {
    const texts = this.texts$();
    const hovered = this.hoveredId();
    const selected = this.selectedId();
    return this.visible().map((place, index) => {
      const distance = place.distance === undefined ? null : formatDistance(place.distance);
      return {
        $implicit: place,
        index,
        selected: place.id === selected,
        hovered: place.id === hovered,
        distance,
        distanceWords: distance ? fillText(texts.away, { distance }) : null,
      };
    });
  });

  protected readonly countText = computed(() => {
    const texts = this.texts$();
    const n = this.visible().length;
    if (this.onlyInView()) return fillText(texts.countView, { n, total: this.total() });
    return n === 1 ? texts.countOne : fillText(texts.countMany, { n });
  });

  constructor() {
    super();
    effect(() => {
      const id = this.selectedId();
      if (id === null) return;
      untracked(() =>
        afterNextRender(
          () => {
            const row = [...this.host.querySelectorAll<HTMLElement>('[data-place]')].find((item) => item.dataset['place'] === id);
            const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
            row?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
          },
          { injector: this.injector },
        ),
      );
    });
  }

  protected onRowClick(event: MouseEvent, place: MapPlace<T>): void {
    // A modified click on a link belongs to the browser (a new tab); anything else selects.
    if (place.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)) return;
    event.preventDefault();
    this.selectedId.set(place.id);
    this.onSelect.emit(place);
  }

  protected onFocusOut(event: FocusEvent, id: string): void {
    const next = event.relatedTarget as Node | null;
    if (next && (event.currentTarget as HTMLElement).contains(next)) return;
    if (this.hoveredId() === id) this.hoveredId.set(null);
  }

  protected onKey(event: KeyboardEvent): void {
    const rows = [...this.host.querySelectorAll<HTMLElement>('[data-row]')];
    const at = rows.findIndex((row) => row.parentElement?.contains(event.target as Node));
    const to = at < 0 ? null : focusIndex(event.key, at, rows.length);
    if (to === null) return;
    event.preventDefault();
    rows[to]?.focus();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_PLACE_LIST_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  }
}
