import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChildren, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { map } from 'rxjs';
import { type FacetGroup, type FacetSelection, facetSelectionSize, toggleFacetValue, visibleFacetValues } from './facet-model';
import { FacetsStyle } from './facets-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FacetsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  head?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  chevron?: Record<string, unknown>;
  badge?: Record<string, unknown>;
  body?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  search?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  checkbox?: Record<string, unknown>;
  label?: Record<string, unknown>;
  count?: Record<string, unknown>;
  none?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

/**
 * The texts it shows, as top-level keys of Optimus's translation: `clear`, `search` (`{facet}` is
 * the facet's label), `noMatch`, `showMore` (`{count}` hidden, `{total}` in all) and `showLess`.
 */
export const FACETS_TRANSLATION_KEYS = {
  clear: 'oxFacetsClear',
  search: 'oxFacetsSearch',
  noMatch: 'oxFacetsNoMatch',
  showMore: 'oxFacetsShowMore',
  showLess: 'oxFacetsShowLess',
} as const;

const DEFAULT_TEXTS = {
  clear: 'Clear',
  search: 'Search {facet}',
  noMatch: 'No matching values',
  showMore: 'Show {count} more',
  showLess: 'Show fewer',
};

const FACETS_INSTANCE = new InjectionToken<OxFacets>('FACETS_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

function toggled(set: ReadonlySet<string>, key: string): ReadonlySet<string> {
  const next = new Set(set);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

export interface FacetContext {
  readonly $implicit: FacetGroup;
}

/**
 * Draws the body of one facet, named by its `kind` or `key`: a price slider, a switch, a colour
 * row. `ox-facets` keeps the heading, the folding and *Clear*; the template owns its value.
 *
 * ```html
 * <ng-template oxFacet="price" let-facet><ox-histogram-slider … /></ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[oxFacet]' })
export class OxFacet {
  /** The `kind` (or, without one, the `key`) of the facets this template draws. */
  readonly name = input.required<string>({ alias: 'oxFacet' });
  readonly template = inject<TemplateRef<FacetContext>>(TemplateRef);

  static ngTemplateContextGuard(_directive: OxFacet, context: unknown): context is FacetContext {
    void context;
    return true;
  }
}

let nextId = 0;

/**
 * A faceted filter: groups of values with counts and checkboxes, OR within a group and AND across
 * groups (`matchesFacets`). Each group folds; a long one lists its first `limit` values with *Show
 * more* (a ticked value always stays in view) and gets a search field above `searchFrom` values.
 * Counts come from the page (`facetValues` counts them from rows). `selected` is a two-way model.
 * A facet that is no list of values gets a body of its own with `oxFacet`; ready-made ones are
 * entries of their own (`histogram-slider`, `facets-switch`), so a page only loads those it uses.
 *
 * ```html
 * <ox-facets [groups]="groups()" [(selected)]="selection" />
 * ```
 */
@Component({
  selector: 'ox-facets',
  imports: [Bind, NgTemplateOutlet, FormsModule, ButtonModule, Checkbox, IconField, InputIcon, InputText],
  template: `
    @for (facet of groups(); track facet.key) {
      @let chosen = selected()[facet.key] ?? [];
      @let isOpen = !closed().has(facet.key);
      @let body = bodies()[facet.kind ?? facet.key] ?? null;
      @if (facet.heading === false) {
        <div [class]="cx('group')" [pBind]="ptm('group')"><ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: facet }" /></div>
      } @else {
        <section [class]="cx('group')" [pBind]="ptm('group')" [attr.aria-labelledby]="uid + facet.key">
          <h3 [class]="cx('head')" [pBind]="ptm('head')">
            <button type="button" [class]="cx('toggle')" [pBind]="ptm('toggle')" [id]="uid + facet.key" [attr.aria-expanded]="isOpen" (click)="toggle(facet.key)">
              <i [class]="cx('chevron') + ' pi ' + chevron(isOpen)" [pBind]="ptm('chevron')" aria-hidden="true"></i>
              <span>{{ facet.label }}</span>
              @if (chosen.length) {
                <span [class]="cx('badge')" [pBind]="ptm('badge')">{{ chosen.length }}</span>
              }
            </button>
            @if (chosen.length || facet.active) {
              <p-button type="button" [class]="cx('clear')" [pt]="part('clear')" size="small" [text]="true" [label]="textOf('clear')" (onClick)="clearFacet(facet.key)" />
            }
          </h3>
          @if (isOpen) {
            <div [class]="cx('body')" [pBind]="ptm('body')">
              @if (body) {
                <ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: facet }" />
              } @else {
                @if ((facet.values?.length ?? 0) > searchFrom()) {
                  <p-iconfield [class]="cx('search')" [pt]="part('search')" iconPosition="left">
                    <p-inputicon styleClass="pi pi-search" />
                    <input
                      pInputText
                      type="search"
                      [attr.placeholder]="searchPlaceholder(facet)"
                      [attr.aria-label]="searchPlaceholder(facet)"
                      [value]="searches()[facet.key] ?? ''"
                      (input)="setSearch(facet.key, $any($event.target).value)"
                    />
                  </p-iconfield>
                }
                @let shown = visibleValues(facet);
                <ul [class]="cx('list')" [pBind]="ptm('list')">
                  @for (value of shown.values; track value.value) {
                    <li [class]="cx('item', { empty: value.count === 0 && !chosen.includes(value.value) })" [pBind]="ptm('item')">
                      <p-checkbox
                        [class]="cx('checkbox')"
                        [pt]="part('checkbox')"
                        [binary]="true"
                        [inputId]="uid + facet.key + '-' + $index"
                        [ngModel]="chosen.includes(value.value)"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setChecked(facet.key, value.value, $event)"
                      />
                      <label [class]="cx('label')" [pBind]="ptm('label')" [for]="uid + facet.key + '-' + $index">{{ value.label ?? value.value }}</label>
                      <span [class]="cx('count')" [pBind]="ptm('count')">{{ value.count }}</span>
                    </li>
                  } @empty {
                    <li [class]="cx('none')" [pBind]="ptm('none')">{{ textOf('noMatch') }}</li>
                  }
                </ul>
                @if (shown.hidden > 0 || expanded().has(facet.key)) {
                  <p-button
                    type="button"
                    [class]="cx('more')"
                    [pt]="part('more')"
                    size="small"
                    [text]="true"
                    [label]="expanded().has(facet.key) ? textOf('showLess') : showMoreText(shown.hidden, facet.values?.length ?? 0)"
                    (onClick)="toggleMore(facet.key)"
                  />
                }
              }
            </div>
          }
        </section>
      }
    }
  `,
  providers: [FacetsStyle, { provide: FACETS_INSTANCE, useExisting: OxFacets }, { provide: PARENT_INSTANCE, useExisting: OxFacets }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxFacets extends BaseComponent<FacetsPassThrough> {
  componentName = 'OxFacets';
  $pcOxFacets: OxFacets | undefined = inject(FACETS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FacetsStyle);

  /** The facets, in order, with the values and counts the page computed. */
  readonly groups = input<readonly FacetGroup[]>([]);
  /** The ticked values per facet key (two-way). */
  readonly selected = model<FacetSelection>({});
  /** How many values a facet lists before *Show more*. */
  readonly limit = input(5);
  /** A facet with more values than this gets a search field. */
  readonly searchFrom = input(8);
  /** Where the folding arrow is: before the heading, or at the far end of it. */
  readonly togglePosition = input<'start' | 'end'>('start');
  /** The *Clear* button's text, already translated; `null` takes the translation. */
  readonly clearLabel = input<string | null>(null);
  /** The search field's placeholder; `{facet}` is the facet's label. `null` takes the translation. */
  readonly searchLabel = input<string | null>(null);
  /** What shows when a search matches no value; `null` takes the translation. */
  readonly noMatchLabel = input<string | null>(null);
  /** The button that lists the rest of a long facet; `{count}` is how many it adds, `{total}` all values. */
  readonly showMoreLabel = input<string | null>(null);
  /** The button that folds a long facet back to `limit` values; `null` takes the translation. */
  readonly showLessLabel = input<string | null>(null);

  /** *Clear* was pressed on a facet, by key: a facet with its own body resets its value here. */
  readonly onClear = output<string>();

  private readonly bodyTemplates = contentChildren(OxFacet);
  protected readonly bodies = computed<Readonly<Record<string, TemplateRef<FacetContext> | undefined>>>(() =>
    Object.fromEntries(this.bodyTemplates().map((body) => [body.name(), body.template])),
  );

  protected readonly uid = `ox-facets-${nextId++}-`;
  protected readonly closed = signal<ReadonlySet<string>>(new Set());
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());
  protected readonly searches = signal<Readonly<Record<string, string>>>({});
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly texts = computed(() => ({
    clear: this.clearLabel() ?? this.translated().clear,
    search: this.searchLabel() ?? this.translated().search,
    noMatch: this.noMatchLabel() ?? this.translated().noMatch,
    showMore: this.showMoreLabel() ?? this.translated().showMore,
    showLess: this.showLessLabel() ?? this.translated().showLess,
  }));

  /** How many values are ticked, over all facets. */
  readonly total = computed(() => facetSelectionSize(this.selected()));

  protected readonly visibleValues = (facet: FacetGroup): ReturnType<typeof visibleFacetValues> =>
    visibleFacetValues(facet, {
      limit: this.limit(),
      search: this.searches()[facet.key] ?? '',
      expanded: this.expanded().has(facet.key),
      chosen: this.selected()[facet.key] ?? [],
    });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected textOf(key: keyof typeof DEFAULT_TEXTS): string {
    return this.texts()[key];
  }

  protected showMoreText(count: number, total: number): string {
    return fill(this.texts().showMore, { count, total });
  }

  protected searchPlaceholder(facet: FacetGroup): string {
    return fill(this.texts().search, { facet: facet.label });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof FacetsPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  /** At the start it points at what opens (right, down); at the end it points where it goes (down, up). */
  protected chevron(open: boolean): string {
    if (this.togglePosition() === 'end') return open ? 'pi-chevron-up' : 'pi-chevron-down';
    return open ? 'pi-chevron-down' : 'pi-chevron-right';
  }

  protected toggle(key: string): void {
    this.closed.update((set) => toggled(set, key));
  }

  protected toggleMore(key: string): void {
    this.expanded.update((set) => toggled(set, key));
  }

  protected setSearch(key: string, text: string): void {
    this.searches.update((searches) => ({ ...searches, [key]: text }));
  }

  protected setChecked(key: string, value: string, checked: boolean): void {
    this.selected.set(toggleFacetValue(this.selected(), key, value, checked));
  }

  protected clearFacet(key: string): void {
    if (this.selected()[key]?.length) this.selected.set({ ...this.selected(), [key]: [] });
    this.onClear.emit(key);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const top = (key: string, fallback: string): string => (typeof translation[key] === 'string' ? (translation[key] as string) : fallback);
    const keys = FACETS_TRANSLATION_KEYS;
    return {
      clear: top(keys.clear, DEFAULT_TEXTS.clear),
      search: top(keys.search, DEFAULT_TEXTS.search),
      noMatch: top(keys.noMatch, DEFAULT_TEXTS.noMatch),
      showMore: top(keys.showMore, DEFAULT_TEXTS.showMore),
      showLess: top(keys.showLess, DEFAULT_TEXTS.showLess),
    };
  }
}
