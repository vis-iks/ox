import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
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
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { type FacetGroup, type FacetSelection, OxFacets } from 'optimus-ext/facets';
import { type LngLatBox, MAP_CONTROLLER, type MapController, type MapPlace, cameraBox, fillText, readMapTexts } from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import {
  type InViewResult,
  type MapFilterCategory,
  type MapFilterChip,
  type MapFilterFacet,
  type MapFilterState,
  categoriesOf,
  facetGroups,
  inView,
  orderChips,
} from './map-filter-model';
import { MapFilterStyle } from './map-filter-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapFilterPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  chips?: Record<string, unknown>;
  chip?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  label?: Record<string, unknown>;
  count?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  pill?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`: `summary` (`{shown}`, `{total}`),
 * `filterOne`, `filterMany` (`{n}`), `clear` and `filters` are top-level; `label`, `chip`
 * (`{label}`, `{n}`) and `clearAll` are spoken, so they are under `translation.aria`.
 */
export const MAP_FILTER_TRANSLATION_KEYS = {
  summary: 'oxMapFilterSummary',
  filterOne: 'oxMapFilterOne',
  filterMany: 'oxMapFilterMany',
  clear: 'oxMapFilterClear',
  filters: 'oxMapFilterFilters',
  label: 'oxMapFilterLabel',
  chip: 'oxMapFilterChip',
  clearAll: 'oxMapFilterClearAll',
} as const;

type TextKey = keyof typeof MAP_FILTER_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'chip', 'clearAll'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  summary: 'Showing {shown} of {total} in view',
  filterOne: '1 filter',
  filterMany: '{n} filters',
  clear: 'Clear',
  filters: 'Filters',
  label: 'Categories',
  chip: '{label}, {n} in view',
  clearAll: 'Clear all filters',
};

/** What the chip template gets: the chip with its numbers, and its spoken name. */
export interface MapFilterChipContext {
  readonly $implicit: MapFilterChip;
  /** "Cafés, 12 in view", or just the label when the count is unknown. */
  readonly words: string;
}

/** What the panel template gets: the facet groups and what is ticked, with the two moves a panel makes. */
export interface MapFilterPanelContext {
  readonly $implicit: readonly FacetGroup[];
  readonly selection: FacetSelection;
  /** Replaces the ticked facet values. */
  readonly select: (selection: FacetSelection) => void;
  /** Unticks every category and facet value. */
  readonly clear: () => void;
  /** What the filter shows now. */
  readonly result: InViewResult;
}

/** Draws a category chip's inside, in place of its icon, label and count. The button, its pressed state and its keys stay. */
@Directive({ selector: 'ng-template[oxMapFilterChip]' })
export class OxMapFilterChip {
  readonly template = inject<TemplateRef<MapFilterChipContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapFilterChip, context: unknown): context is MapFilterChipContext {
    void context;
    return true;
  }
}

/** Draws the filter panel that opens under the pill, in place of `ox-facets`. */
@Directive({ selector: 'ng-template[oxMapFilterPanel]' })
export class OxMapFilterPanel {
  readonly template = inject<TemplateRef<MapFilterPanelContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapFilterPanel, context: unknown): context is MapFilterPanelContext {
    void context;
    return true;
  }
}

const MAP_FILTER_INSTANCE = new InjectionToken<OxMapFilter>('MAP_FILTER_INSTANCE');
let nextId = 0;

/**
 * What a map shows, narrowed: a row of category chips that scrolls sideways, the pill "Showing 12 of
 * 80 in view · 2 filters" with Clear, and a panel of facets (`ox-facets`) behind a Filters button.
 * Give it the `places`; it counts what is in view from the map it sits in (or `bounds`), and the
 * chips say how many each category holds there. The selections are two-way (`selected`,
 * `facetSelection`), so the page filters its own markers with `inView(places, box, state)`, or reads
 * `onFilter`. Without `categories` the chips are the categories the places have.
 *
 * ```html
 * <ox-map-filter [places]="places" [(selected)]="categories" />
 * ```
 */
@Component({
  selector: 'ox-map-filter',
  imports: [Bind, NgTemplateOutlet, ButtonModule, OxFacets],
  template: `
    @let texts = texts$();
    @if (showChips() && chips().length) {
      <div
        role="group"
        [class]="cx('chips')"
        [pBind]="ptm('chips')"
        [attr.aria-label]="ariaLabel() ?? texts.label"
        (keydown)="onChipKey($event)"
      >
        @for (chip of chips(); track chip.id) {
          <button
            type="button"
            [class]="cx('chip', { on: chip.on, empty: chip.inView === 0 })"
            [pBind]="ptm('chip')"
            [style.--ox-category-color]="chip.color ?? null"
            [attr.aria-pressed]="chip.on"
            [attr.data-category]="chip.id"
            [attr.aria-label]="words(chip)"
            (click)="toggle(chip.id)"
            (focus)="reveal($event)"
          >
            @if (ownChip(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: chip, words: words(chip) }" />
            } @else {
              @if (chip.icon) {
                <i [class]="cx('icon') + ' ' + chip.icon" [pBind]="ptm('icon')" aria-hidden="true"></i>
              }
              <span [class]="cx('label')" [pBind]="ptm('label')">{{ chip.label }}</span>
              @if (chip.inView !== null) {
                <span [class]="cx('count')" [pBind]="ptm('count')" aria-hidden="true">{{ chip.inView }}</span>
              }
            }
          </button>
        }
      </div>
    }
    @if (showSummary() || hasPanel()) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
        @if (showSummary()) {
          <div [class]="cx('pill')" [pBind]="ptm('pill')">
            <span [class]="cx('summary')" [pBind]="ptm('summary')" role="status">{{ summaryText() }}</span>
            @if (result().filters > 0) {
              <p-button
                type="button"
                size="small"
                severity="secondary"
                [text]="true"
                [rounded]="true"
                [label]="texts.clear"
                [styleClass]="cx('clear')"
                [ariaLabel]="texts.clearAll"
                [pt]="{ root: ptm('clear') }"
                (onClick)="clear()"
              />
            }
          </div>
        }
        @if (hasPanel()) {
          <p-button
            type="button"
            size="small"
            severity="secondary"
            [outlined]="true"
            [rounded]="true"
            icon="pi pi-sliders-h"
            [label]="texts.filters"
            [styleClass]="cx('toggle')"
            [pt]="togglePt()"
            (onClick)="panelOpen.set(!panelOpen())"
          />
        }
      </div>
    }
    @if (hasPanel() && panelOpen()) {
      <div [class]="cx('panel')" [pBind]="ptm('panel')" [id]="uid + '-panel'">
        @if (ownPanel(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="panelContext()" />
        } @else {
          <ox-facets [groups]="groups()" [selected]="facetSelection()" (selectedChange)="facetSelection.set($event)" />
        }
      </div>
    }
  `,
  providers: [MapFilterStyle, { provide: MAP_FILTER_INSTANCE, useExisting: OxMapFilter }, { provide: PARENT_INSTANCE, useExisting: OxMapFilter }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapFilter<T = unknown> extends BaseComponent<MapFilterPassThrough> {
  componentName = 'OxMapFilter';
  $pcOxMapFilter: OxMapFilter | undefined = inject(MAP_FILTER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapFilterStyle);

  /** The places to count and filter. Each is in the category named by its `category`. */
  readonly places = input<readonly MapPlace<T>[]>([]);
  /** The chips; the categories of the `places` (most frequent first) when empty. */
  readonly categories = input<readonly MapFilterCategory[]>([]);
  /** The ticked category ids; two-way. None ticked shows everything. */
  readonly selected = model<readonly string[]>([]);
  /** The facets of the panel: how to read each value from a place. Without any there is no Filters button. */
  readonly facets = input<readonly MapFilterFacet<T>[]>([]);
  /** The ticked facet values; two-way. */
  readonly facetSelection = model<FacetSelection>({});
  /** Whether the facet panel is open; two-way. */
  readonly panelOpen = model(false);
  /** The area to count in, `[[west, south], [east, north]]`; the map's own view when `null`. */
  readonly bounds = input<LngLatBox | null>(null);
  /** The x of "Showing x of y" when you count it yourself (a server's answer); counted from `places` when `null`. */
  readonly shownCount = input<number | null>(null);
  /** The y of "Showing x of y" when you count it yourself. */
  readonly totalCount = input<number | null>(null);
  /** Filters you apply beside these (a name search): they add to the count, and `onClear` is how you hear they should go. */
  readonly extraFilters = input(0);
  /** Lists the ticked chips first and then those with most in view. */
  readonly sortByCount = input(true, { transform: booleanAttribute });
  /** The row of chips. */
  readonly showChips = input(true, { transform: booleanAttribute });
  /** The pill "Showing x of y". */
  readonly showSummary = input(true, { transform: booleanAttribute });
  /** The chips' group name (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** The map to count in, when the filter is not inside `ox-map`. */
  readonly map = input<MapController | null>(null);
  /** `oxMapFilterChip` as an input, for a wrapper that passes its own content on. */
  readonly chipTemplate = input<TemplateRef<MapFilterChipContext> | null>(null);
  /** `oxMapFilterPanel` as an input. */
  readonly panelTemplate = input<TemplateRef<MapFilterPanelContext> | null>(null);

  /** What is shown changed: the places in view that pass, with the counts. */
  readonly onFilter = output<InViewResult<T>>();
  /** Clear was pressed, after the ticked chips and facet values went; clear your own `extraFilters` now. */
  readonly onClear = output<void>();

  private readonly chipChild = contentChild(OxMapFilterChip);
  private readonly panelChild = contentChild(OxMapFilterPanel);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly uid = `ox-map-filter-${nextId++}`;
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly ownChip = computed(() => this.chipTemplate() ?? this.chipChild()?.template ?? null);
  protected readonly ownPanel = computed(() => this.panelTemplate() ?? this.panelChild()?.template ?? null);
  protected readonly hasPanel = computed(() => this.facets().length > 0 || this.ownPanel() !== null);

  /** The box the places are counted in. */
  readonly box = computed<LngLatBox | null>(() => {
    const own = this.bounds();
    if (own) return own;
    const controller = this.controller();
    return cameraBox(controller?.camera() ?? null, controller?.element() ?? null);
  });
  private readonly state = computed<MapFilterState<T>>(() => ({ categories: this.selected(), facets: this.facetSelection(), facetDefs: this.facets() }));
  /** What is in view and what passes the filter. */
  readonly result = computed<InViewResult<T>>(() => {
    const found = inView(this.places(), this.box(), this.state());
    return { ...found, filters: found.filters + this.extraFilters() };
  });
  protected readonly groups = computed(() => facetGroups(this.places(), this.box(), this.state()));
  protected readonly panelContext = computed<MapFilterPanelContext>(() => ({
    $implicit: this.groups(),
    selection: this.facetSelection(),
    select: (selection) => this.facetSelection.set(selection),
    clear: () => this.clear(),
    result: this.result(),
  }));

  protected readonly togglePt = computed(() => ({ root: { ...this.ptm('toggle'), 'aria-expanded': this.panelOpen(), 'aria-controls': `${this.uid}-panel` } }));

  protected readonly chips = computed<readonly MapFilterChip[]>(() => {
    const given = this.categories();
    const base = given.length ? given : categoriesOf(this.places());
    const counts = this.result().counts;
    const known = this.places().length > 0 || given.some((category) => category.count !== undefined);
    const on = new Set(this.selected());
    return orderChips(
      base.map((category) => ({ ...category, on: on.has(category.id), inView: category.count ?? (known ? (counts[category.id] ?? 0) : null) })),
      this.sortByCount(),
    );
  });

  protected readonly summaryText = computed(() => {
    const texts = this.texts$();
    const result = this.result();
    const shown = this.shownCount() ?? result.shown;
    const total = this.totalCount() ?? result.total;
    const base = fillText(texts.summary, { shown, total });
    const filters = result.filters;
    return filters ? `${base} · ${filters === 1 ? texts.filterOne : fillText(texts.filterMany, { n: filters })}` : base;
  });

  constructor() {
    super();
    effect(() => {
      const result = this.result();
      untracked(() => this.onFilter.emit(result));
    });
  }

  /** A chip's spoken name: the label and how many are in view. */
  protected words(chip: MapFilterChip): string {
    return chip.inView === null ? chip.label : fillText(this.texts$().chip, { label: chip.label, n: chip.inView });
  }

  /** Ticks or unticks a category. */
  toggle(id: string): void {
    const now = this.selected();
    this.selected.set(now.includes(id) ? now.filter((each) => each !== id) : [...now, id]);
  }

  /** Unticks every category and facet value, then says so. */
  clear(): void {
    this.selected.set([]);
    this.facetSelection.set({});
    this.onClear.emit();
  }

  protected reveal(event: FocusEvent): void {
    (event.target as HTMLElement).scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  protected onChipKey(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const chips = [...this.host.querySelectorAll<HTMLElement>('[data-category]')];
    const at = chips.indexOf(event.target as HTMLElement);
    if (at < 0) return;
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const step = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? chips.length - 1 : Math.max(0, Math.min(chips.length - 1, at + step));
    event.preventDefault();
    chips[next]?.focus();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_FILTER_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  }
}

