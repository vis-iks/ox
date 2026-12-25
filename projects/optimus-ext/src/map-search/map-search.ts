import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { InputText } from '@openng/optimus-ui/inputtext';
import {
  type LngLat,
  MAP_CONTROLLER,
  type MapController,
  type MapPlace,
  type TextPart,
  fillText,
  formatDistance,
  haversineDistance,
  highlightParts,
  readMapTexts,
} from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import { type SearchSection, flatPlaces, searchSections, stepActive } from './map-search-model';
import { MapSearchStyle } from './map-search-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapSearchPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  field?: Record<string, unknown>;
  glyph?: Record<string, unknown>;
  input?: Record<string, unknown>;
  spinner?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  list?: Record<string, unknown>;
  group?: Record<string, unknown>;
  option?: Record<string, unknown>;
  link?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  match?: Record<string, unknown>;
  subtitle?: Record<string, unknown>;
  distance?: Record<string, unknown>;
  status?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`: `placeholder`, `recent`, `searching` and
 * `empty` (`{query}`) are top-level; `label`, `clear`, `list`, `away` (`{distance}`) and `count`
 * (`{n}`) are spoken, so they are under `translation.aria`.
 */
export const MAP_SEARCH_TRANSLATION_KEYS = {
  placeholder: 'oxMapSearchPlaceholder',
  recent: 'oxMapSearchRecent',
  searching: 'oxMapSearchSearching',
  empty: 'oxMapSearchEmpty',
  label: 'oxMapSearchLabel',
  clear: 'oxMapSearchClear',
  list: 'oxMapSearchList',
  away: 'oxMapSearchAway',
  count: 'oxMapSearchCount',
} as const;

type TextKey = keyof typeof MAP_SEARCH_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'clear', 'list', 'away', 'count'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  placeholder: 'Search places and addresses',
  recent: 'Recent',
  searching: 'Searching…',
  empty: 'No results for “{query}”',
  label: 'Search the map',
  clear: 'Clear search',
  list: 'Suggestions',
  away: '{distance} away',
  count: '{n} suggestions',
};

/** A suggestion with its words resolved, for a template that draws it. */
export interface MapSearchRow<T = unknown> {
  readonly $implicit: MapPlace<T>;
  /** The title cut into what matches the text and what does not. */
  readonly parts: readonly TextPart[];
  /** The text in the box. */
  readonly query: string;
  /** Formatted ("350 m"), `null` when the distance is unknown or hidden. */
  readonly distance: string | null;
  /** The distance as a spoken phrase ("350 m away"). */
  readonly distanceWords: string | null;
  /** The keyboard is on this one. */
  readonly active: boolean;
  /** It comes from the recent places, not from an answer. */
  readonly recent: boolean;
}

/** Draws what is inside a suggestion, in place of the icon, title and distance. The option, its role and its keys stay. */
@Directive({ selector: 'ng-template[oxMapSearchRow]' })
export class OxMapSearchRow<T = unknown> {
  readonly template = inject<TemplateRef<MapSearchRow<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxMapSearchRow<T>, context: unknown): context is MapSearchRow<T> {
    void context;
    return true;
  }
}

const MAP_SEARCH_INSTANCE = new InjectionToken<OxMapSearch>('MAP_SEARCH_INSTANCE');
let nextId = 0;

/**
 * A search box for places and addresses. It reports the text after a pause (`onSearch`); you answer
 * with `results`, which it lists under headings (the `category` of each place), with the match in
 * bold and the distance from the map's centre. With an empty box it offers the `recent` places.
 * It is a combobox: arrows move through the list, Enter picks (the first when none is chosen),
 * Escape closes, then clears. A pick reports `onSelect`, and moves the map there when it is inside
 * `ox-map` or has a `map`. A place with an `href` is a real link, so it opens in a new tab with a
 * modified click. It fetches nothing.
 *
 * ```html
 * <ox-map-search [results]="found()" [loading]="busy()" (onSearch)="ask($event)" (onSelect)="show($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-search',
  imports: [Bind, NgTemplateOutlet, ButtonModule, InputText, SpinnerIcon],
  template: `
    @let texts = texts$();
    <div [class]="cx('field')" [pBind]="ptm('field')">
      <i [class]="cx('glyph') + ' pi pi-search'" [pBind]="ptm('glyph')" aria-hidden="true"></i>
      <input
        pInputText
        type="search"
        role="combobox"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
        [class]="cx('input')"
        [pBind]="ptm('input')"
        [id]="uid + '-input'"
        [value]="value()"
        [placeholder]="placeholder() ?? texts.placeholder"
        [attr.aria-label]="ariaLabel() ?? texts.label"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? uid + '-list' : null"
        [attr.aria-activedescendant]="activeId()"
        (input)="onInput($event)"
        (focus)="focused.set(true); dismissed.set(false)"
        (blur)="focused.set(false)"
        (keydown)="onKey($event)"
      />
      @if (searching()) {
        <svg data-p-icon="spinner" [class]="cx('spinner') + ' pi-spin'" [pBind]="ptm('spinner')" style="width: 1em; height: 1em" aria-hidden="true"></svg>
      }
      @if (value()) {
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          icon="pi pi-times"
          [styleClass]="cx('clear')"
          [ariaLabel]="texts.clear"
          [pt]="{ root: ptm('clear') }"
          (onClick)="clear()"
        />
      }
    </div>
    @if (open()) {
      <div [class]="cx('panel')" [pBind]="ptm('panel')">
        @if (options().length) {
          <ul role="listbox" [id]="uid + '-list'" [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="texts.list" [attr.aria-busy]="searching()">
            @for (section of view(); track $index) {
              @if (section.heading) {
                <li role="presentation" [class]="cx('group')" [pBind]="ptm('group')">{{ section.heading }}</li>
              }
              @for (row of section.rows; track row.$implicit.id) {
                <!-- The keys come from the input (a combobox over this list); an option is picked with the pointer or Enter. -->
                <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
                <li
                  role="option"
                  [id]="uid + '-' + row.index"
                  [class]="cx('option', { active: row.active })"
                  [pBind]="ptm('option')"
                  [attr.aria-selected]="row.active"
                  [attr.data-place]="row.$implicit.id"
                  (mousedown)="$event.preventDefault()"
                  (mouseenter)="active.set(row.index)"
                  (click)="onOptionClick($event, row.$implicit)"
                >
                  @if (row.$implicit.href; as href) {
                    <a [class]="cx('link')" [pBind]="ptm('link')" [href]="href" tabindex="-1" draggable="false">
                      <ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="row" />
                    </a>
                  } @else {
                    <ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="row" />
                  }
                </li>
              }
            }
          </ul>
        } @else {
          <p [class]="cx('status')" [pBind]="ptm('status')">{{ searching() ? texts.searching : emptyText() }}</p>
        }
      </div>
    }
    <span [class]="cx('hidden')" [pBind]="ptm('hidden')" role="status" aria-live="polite">{{ announcement() }}</span>

    <ng-template #defaultRow let-place let-parts="parts" let-distance="distance" let-words="distanceWords" let-recent="recent">
      <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-place-color]="place.color ?? null" aria-hidden="true">
        <i [class]="place.icon ?? (recent ? 'pi pi-history' : 'pi pi-map-marker')"></i>
      </span>
      <span [class]="cx('text')" [pBind]="ptm('text')">
        <span [class]="cx('title')" [pBind]="ptm('title')">
          <!-- On one line: a space in the template would break the word where the match is. -->
          @for (part of parts; track $index) {@if (part.match) {<mark [class]="cx('match')" [pBind]="ptm('match')">{{ part.text }}</mark>} @else {<ng-container>{{ part.text }}</ng-container>}}</span>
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
  providers: [MapSearchStyle, { provide: MAP_SEARCH_INSTANCE, useExisting: OxMapSearch }, { provide: PARENT_INSTANCE, useExisting: OxMapSearch }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapSearch<T = unknown> extends BaseComponent<MapSearchPassThrough> {
  componentName = 'OxMapSearch';
  $pcOxMapSearch: OxMapSearch | undefined = inject(MAP_SEARCH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapSearchStyle);

  /** The suggestions for the text, best first; those with the same `category` in a row are listed under it. Your answer to `onSearch`. */
  readonly results = input<readonly MapPlace<T>[]>([]);
  /** Places offered when the box is empty (the last picks, kept by you). */
  readonly recent = input<readonly MapPlace<T>[]>([]);
  /** An answer is on its way: a spinner, and "Searching…" while there is nothing to list yet. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The text in the box; two-way, so a search carried in the URL can be put back. */
  readonly value = model('');
  /** The hint in the empty box; the default from the translation when `null`. */
  readonly placeholder = input<string | null>(null);
  /** The box's accessible name (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** How long typing rests before `onSearch`, ms. */
  readonly debounceMs = input(250);
  /** Below this many characters nothing is asked and the recent places show. */
  readonly minLength = input(2);
  /** Shows the distance of each suggestion that has one, or can be computed from `from`. */
  readonly showDistance = input(true, { transform: booleanAttribute });
  /** Where distances are from; the map's centre when `null` and the box is on a map. */
  readonly from = input<LngLat | null>(null);
  /** Moves the map to a picked place (when there is a map). */
  readonly flyOnSelect = input(true, { transform: booleanAttribute });
  /** The zoom a pick flies to. */
  readonly selectZoom = input(16);
  /** Empties the box after a pick, for a box that adds one place after another. */
  readonly clearOnSelect = input(false, { transform: booleanAttribute });
  /** The map to move and measure from, when the box is not inside `ox-map`. */
  readonly map = input<MapController | null>(null);
  /** `oxMapSearchRow` as an input, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<MapSearchRow<T>> | null>(null);

  /** The text, after a pause in typing (or at once on Enter or a clear); `''` when emptied. */
  readonly onSearch = output<string>();
  /** A suggestion was picked. */
  readonly onSelect = output<MapPlace<T>>();
  /** The box was cleared by its button or by Escape. */
  readonly onClear = output<void>();

  private readonly row = contentChild(OxMapSearchRow);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);
  protected readonly uid = `ox-map-search-${nextId++}`;
  protected readonly focused = signal(false);
  protected readonly dismissed = signal(false);
  protected readonly active = signal(-1);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly defaultRow = viewChild.required<TemplateRef<MapSearchRow<T>>>('defaultRow');
  protected readonly activeRow = computed(() => this.rowTemplate() ?? this.row()?.template ?? this.defaultRow());
  /** The text was typed and its `onSearch` is still to come. */
  private readonly pending = signal(false);
  protected readonly searching = computed(() => this.loading() || this.pending());

  protected readonly sections = computed<readonly SearchSection<T>[]>(() =>
    searchSections({ results: this.results(), recent: this.recent(), query: this.value(), minLength: this.minLength(), recentHeading: this.texts$().recent }),
  );
  protected readonly options = computed(() => flatPlaces(this.sections()));
  protected readonly open = computed(() => {
    if (!this.focused() || this.dismissed()) return false;
    return this.options().length > 0 || this.value().trim().length >= this.minLength();
  });
  protected readonly activeId = computed(() => (this.open() && this.active() >= 0 && this.active() < this.options().length ? `${this.uid}-${this.active()}` : null));
  protected readonly emptyText = computed(() => fillText(this.texts$().empty, { query: this.value().trim() }));
  protected readonly announcement = computed(() => {
    if (!this.open()) return '';
    const texts = this.texts$();
    if (this.options().length) return fillText(texts.count, { n: this.options().length });
    return this.searching() ? texts.searching : this.emptyText();
  });
  private readonly origin = computed(() => this.from() ?? this.controller()?.camera()?.center ?? null);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }

  /** Each section with its rows, numbered over the whole list. */
  protected readonly view = computed(() => {
    const query = this.value();
    const origin = this.showDistance() ? this.origin() : null;
    const texts = this.texts$();
    const active = this.active();
    let index = 0;
    return this.sections().map((section) => ({
      heading: section.heading,
      rows: section.places.map((place): MapSearchRow<T> & { readonly index: number } => {
        const metres = place.distance ?? (origin ? haversineDistance(origin, place.position) : null);
        const distance = metres === null ? null : formatDistance(metres);
        const own = index++;
        return {
          $implicit: place,
          index: own,
          parts: section.key === 'results' ? highlightParts(place.title, query) : [{ text: place.title, match: false }],
          query,
          distance,
          distanceWords: distance ? fillText(texts.away, { distance }) : null,
          active: own === active,
          recent: section.key === 'recent',
        };
      }),
    }));
  });

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.value.set(text);
    this.dismissed.set(false);
    this.active.set(-1);
    clearTimeout(this.timer());
    this.pending.set(text.trim().length >= this.minLength());
    this.timer.set(setTimeout(() => this.ask(text.trim()), text.trim() ? this.debounceMs() : 0));
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.options().length;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!count) return;
        event.preventDefault();
        if (this.dismissed()) this.dismissed.set(false);
        else this.active.set(stepActive(this.active(), event.key === 'ArrowDown' ? 1 : -1, count));
        return;
      case 'Enter': {
        if (this.open() && count) {
          event.preventDefault();
          this.pick(this.options()[Math.max(0, this.active())]);
        } else if (this.value().trim()) {
          // No suggestion to take: ask now instead of after the pause.
          clearTimeout(this.timer());
          this.ask(this.value().trim());
        }
        return;
      }
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          event.stopPropagation();
          this.dismissed.set(true);
          this.active.set(-1);
        } else if (this.value()) {
          event.preventDefault();
          event.stopPropagation();
          this.clear();
        }
        return;
    }
  }

  protected onOptionClick(event: MouseEvent, place: MapPlace<T>): void {
    // A modified click on a link is the browser's: a new tab. Anything else picks.
    if (place.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)) return;
    event.preventDefault();
    this.pick(place);
  }

  private ask(text: string): void {
    this.pending.set(false);
    this.onSearch.emit(text);
  }

  /** Picks a place as the keyboard or a click would. */
  pick(place: MapPlace<T>): void {
    this.onSelect.emit(place);
    this.dismissed.set(true);
    this.active.set(-1);
    if (this.flyOnSelect()) this.controller()?.flyTo(place.position, this.selectZoom());
    if (this.clearOnSelect()) this.value.set('');
    else this.value.set(place.title);
  }

  /** Empties the box and the list, and says so. */
  clear(): void {
    clearTimeout(this.timer());
    this.value.set('');
    this.active.set(-1);
    this.onClear.emit();
    this.ask('');
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_SEARCH_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  }
}
