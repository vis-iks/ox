import { readMapTexts } from 'optimus-ext/geo';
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
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { markerGlyphOf } from 'optimus-ext/maplibre';
import { map as mapTo } from 'rxjs';
import {
  type MapLegendEntry,
  type MapLegendGroup,
  type MapLegendPattern,
  type MapLegendScaleEntry,
  type MapLegendSizesEntry,
  type MapLegendSymbol,
  type MapLegendSymbolEntry,
  entryName,
  gradientOf,
  legendGroups,
  scaleTicks,
  toggleId,
} from './map-legend-model';
import { MapLegendStyle } from './map-legend-style';

/** Attributes for each element of `ox-map-legend`, through `pt`, as every Optimus component takes them. */
export interface MapLegendPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  title?: Record<string, unknown>;
  group?: Record<string, unknown>;
  groupTitle?: Record<string, unknown>;
  entries?: Record<string, unknown>;
  entry?: Record<string, unknown>;
  label?: Record<string, unknown>;
  scale?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  step?: Record<string, unknown>;
  ticks?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  sizes?: Record<string, unknown>;
  circles?: Record<string, unknown>;
  size?: Record<string, unknown>;
  circle?: Record<string, unknown>;
}

/** Attributes for each element of `ox-map-legend-swatch`, through `pt`. */
export interface MapLegendSwatchPassThrough {
  host?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
  swatchSymbol?: Record<string, unknown>;
  swatchLabel?: Record<string, unknown>;
}

/**
 * The texts of `ox-map-legend`: `title` (the legend's heading, visible) is a top-level key of Optimus's
 * `translation`; `label` (the group's name for a screen reader) and `range` (`{from}`, `{to}`: how a
 * scale reads) are spoken, so under `translation.aria`.
 */
export const MAP_LEGEND_TRANSLATION_KEYS = { title: 'oxMapLegendTitle', label: 'oxMapLegendLabel', range: 'oxMapLegendRange' } as const;
type TextKey = keyof typeof MAP_LEGEND_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { title: 'Legend', label: 'Legend', range: '{from} to {to}' };

/** What an entry's template gets. */
export interface MapLegendEntryContext {
  readonly $implicit: MapLegendEntry;
  /** Switched off by the viewer. */
  readonly hidden: boolean;
}

/** Draws the symbol of a symbol entry (the disc, line or area), in place of the default one. */
@Directive({ selector: 'ng-template[oxMapLegendSymbol]' })
export class OxMapLegendSymbol {
  readonly template = inject<TemplateRef<MapLegendEntryContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapLegendSymbol, context: unknown): context is MapLegendEntryContext {
    void context;
    return true;
  }
}

/** Draws a whole entry, in place of its symbol and name; the button, `aria-pressed` and keys stay with the legend. */
@Directive({ selector: 'ng-template[oxMapLegendEntry]' })
export class OxMapLegendEntry {
  readonly template = inject<TemplateRef<MapLegendEntryContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapLegendEntry, context: unknown): context is MapLegendEntryContext {
    void context;
    return true;
  }
}

/** The symbol and name of one entry, with a switch of its own. */
interface EntryView {
  readonly entry: MapLegendEntry;
  readonly hidden: boolean;
  readonly switchable: boolean;
  /** How a screen reader names it. */
  readonly name: string;
  readonly symbol: MapLegendSymbolEntry | null;
  readonly scale: MapLegendScaleEntry | null;
  readonly sizes: MapLegendSizesEntry | null;
}

const MAP_LEGEND_INSTANCE = new InjectionToken<OxMapLegend>('MAP_LEGEND_INSTANCE');
const MAP_LEGEND_SWATCH_INSTANCE = new InjectionToken<OxMapLegendSwatch>('MAP_LEGEND_SWATCH_INSTANCE');
let swatchId = 0;

/**
 * The symbol of one layer the way the map draws it, so a legend tells layers apart by shape and
 * pattern as well as by colour: a disc (with an icon), a solid, dashed or dotted line, a plain or
 * hatched area, a heat ramp. It is decoration: the name next to it says what it is. Project the
 * name to draw an entry (`<ox-map-legend-swatch symbol="dashed">Ferry</ox-map-legend-swatch>`);
 * project an element with `oxMapLegendIcon` to draw your own icon in a disc.
 *
 * ```html
 * <ox-map-legend-swatch symbol="disc" icon="pi-home" color="var(--p-teal-500)">Home</ox-map-legend-swatch>
 * ```
 */
@Component({
  selector: 'ox-map-legend-swatch',
  imports: [Bind],
  template: `
    <span [class]="cx('swatchSymbol')" [pBind]="ptm('swatchSymbol')" [style.color]="color()" aria-hidden="true">
      @switch (shape()) {
        @case ('disc') {
          <span class="ox-map-legend-swatch-disc"></span>
        }
        @case ('icon') {
          <span class="ox-map-legend-swatch-disc">
            @if (glyph(); as glyph) {
              <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
                <path [attr.d]="glyph.fill" fill-rule="evenodd" />
                @if (glyph.stroke) {
                  <path [attr.d]="glyph.stroke" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
                }
              </svg>
            }
            <ng-content select="[oxMapLegendIcon]" />
          </span>
        }
        @case ('heat') {
          <svg viewBox="0 0 28 16" width="28" height="16">
            <defs>
              <linearGradient [attr.id]="patternId">
                <stop offset="0" stop-color="currentColor" stop-opacity="0.15" />
                <stop offset="0.6" stop-color="currentColor" stop-opacity="0.85" />
                <stop offset="1" style="stop-color: var(--p-red-500)" />
              </linearGradient>
            </defs>
            <rect x="2" y="4" width="24" height="8" rx="4" [attr.fill]="'url(#' + patternId + ')'" />
          </svg>
        }
        @case ('area') {
          <svg viewBox="0 0 28 16" width="28" height="16">
            <defs>
              <pattern [attr.id]="patternId" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                @if (look() === 'dotted') {
                  <circle cx="2.5" cy="2.5" r="1" fill="currentColor" />
                } @else {
                  <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" stroke-width="2" />
                }
              </pattern>
            </defs>
            <rect x="2" y="2" width="24" height="12" rx="2" fill="currentColor" fill-opacity="0.2" />
            @if (look() === 'hatched' || look() === 'dotted') {
              <rect x="2" y="2" width="24" height="12" rx="2" [attr.fill]="'url(#' + patternId + ')'" />
            }
            <rect x="2" y="2" width="24" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5" [attr.stroke-dasharray]="look() === 'dashed' ? '3 2' : null" />
          </svg>
        }
        @default {
          <svg viewBox="0 0 28 16" width="28" height="16">
            <line x1="2" y1="8" x2="26" y2="8" stroke="currentColor" stroke-width="3" stroke-linecap="round" [attr.stroke-dasharray]="dash()" />
          </svg>
        }
      }
    </span>
    <span [class]="cx('swatchLabel')" [pBind]="ptm('swatchLabel')"><ng-content /></span>
  `,
  providers: [MapLegendStyle, { provide: MAP_LEGEND_SWATCH_INSTANCE, useExisting: OxMapLegendSwatch }, { provide: PARENT_INSTANCE, useExisting: OxMapLegendSwatch }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('swatch')" },
  hostDirectives: [Bind],
})
export class OxMapLegendSwatch extends BaseComponent<MapLegendSwatchPassThrough> {
  componentName = 'OxMapLegendSwatch';
  $pcOxMapLegendSwatch: OxMapLegendSwatch | undefined = inject(MAP_LEGEND_SWATCH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapLegendStyle);

  /** What it looks like; `dashed` and `dotted` are a line with that pattern, `hatched` an area. */
  readonly symbol = input<MapLegendSymbol>('disc');
  /** How a line or an area is drawn besides its colour; the one `symbol` names by default. */
  readonly pattern = input<MapLegendPattern | null>(null);
  /** Any CSS colour, tokens too. */
  readonly color = input('var(--p-primary-color)');
  /** For `icon`: a name of the marker icon registry (`pi-home`); or project your own with `oxMapLegendIcon`. */
  readonly icon = input<string | null>(null);

  protected readonly patternId = `ox-map-legend-swatch-${swatchId++}`;
  protected readonly glyph = computed(() => {
    const icon = this.icon();
    return icon ? markerGlyphOf(icon) : null;
  });
  /** The shape drawn: the symbol with its shorthands (`dashed`, `dotted`, `hatched`) resolved. */
  protected readonly shape = computed(() => {
    const symbol = this.symbol();
    return symbol === 'dashed' || symbol === 'dotted' ? 'line' : symbol === 'hatched' ? 'area' : symbol;
  });
  /** The pattern drawn. */
  protected readonly look = computed<MapLegendPattern>(() => {
    const symbol = this.symbol();
    return this.pattern() ?? (symbol === 'dashed' || symbol === 'dotted' || symbol === 'hatched' ? symbol : 'solid');
  });
  protected readonly dash = computed(() => (this.look() === 'dashed' ? '5 3' : this.look() === 'dotted' ? '0.5 4' : null));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'swatch']));
  }
}

/**
 * What the colours, lines and sizes on a map mean: symbols with their names, colour scales (in
 * steps or as a gradient) and sizes, in groups that fold away, the whole legend too. Entries with
 * `switchable` are buttons that show or hide what they explain: `hidden` lists the ids the viewer
 * switched off (two-way), and the page hides those layers. Put it in a corner of `ox-map`
 * (`oxCorner="bottom-left"`) or beside any map; it needs no map.
 *
 * ```html
 * <ox-map-legend oxCorner="bottom-left" [groups]="legend" [(hidden)]="off" />
 * ```
 */
@Component({
  selector: 'ox-map-legend',
  imports: [Bind, NgTemplateOutlet, OxMapLegendSwatch],
  template: `
    <ng-template #entryBody let-view>
      @if (ownEntry(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view.entry, hidden: view.hidden }" />
      } @else if (view.scale; as scale) {
        <span [class]="cx('scale')" [pBind]="ptm('scale')">
          @if (scale.label) {
            <span [class]="cx('label')" [pBind]="ptm('label')">{{ scale.label }}</span>
          }
          @if (scale.mode === 'steps') {
            <span [class]="cx('bar')" [pBind]="ptm('bar')" aria-hidden="true">
              @for (color of scale.colors; track $index) {
                <span [class]="cx('step')" [pBind]="ptm('step')" [style.background]="color"></span>
              }
            </span>
          } @else {
            <span [class]="cx('bar')" [pBind]="ptm('bar')" aria-hidden="true" [style.background]="gradient(scale.colors)"></span>
          }
          @if (ticks(scale).length) {
            <span [class]="cx('ticks')" [pBind]="ptm('ticks')" aria-hidden="true">
              @for (tick of ticks(scale); track $index) {
                <span [class]="cx('tick')" [pBind]="ptm('tick')" [style.left.%]="tick.at * 100">{{ tick.label }}</span>
              }
            </span>
          }
        </span>
      } @else if (view.sizes; as sizes) {
        <span [class]="cx('sizes')" [pBind]="ptm('sizes')">
          @if (sizes.label) {
            <span [class]="cx('label')" [pBind]="ptm('label')">{{ sizes.label }}</span>
          }
          <span [class]="cx('circles')" [pBind]="ptm('circles')" aria-hidden="true" [style.color]="sizes.color ?? 'var(--p-primary-color)'">
            @for (one of sizes.sizes; track $index) {
              <span [class]="cx('size')" [pBind]="ptm('size')">
                <span [class]="cx('circle')" [pBind]="ptm('circle')" [style.width.px]="one.size" [style.height.px]="one.size"></span>
                {{ one.label }}
              </span>
            }
          </span>
        </span>
      } @else if (view.symbol; as symbol) {
        @if (ownSymbol(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view.entry, hidden: view.hidden }" />
        } @else {
          <ox-map-legend-swatch [symbol]="symbol.symbol" [pattern]="symbol.pattern ?? null" [color]="symbol.color ?? 'var(--p-primary-color)'" [icon]="symbol.icon ?? null" />
        }
        <span [class]="cx('label')" [pBind]="ptm('label')">{{ symbol.label }}</span>
      }
    </ng-template>

    @if (collapsible()) {
      <button type="button" [class]="cx('title')" [pBind]="ptm('title')" [attr.aria-expanded]="open()" (click)="open.set(!open())">
        {{ title() ?? texts().title }}
        <i [class]="cx('chevron') + ' pi pi-chevron-down'" aria-hidden="true"></i>
      </button>
    } @else if (title() !== null) {
      <p [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</p>
    }
    @if (open()) {
      @for (group of shown(); track group.id) {
        <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="group.title ?? null">
          @if (group.title) {
            @if (collapsibleGroups()) {
              <button type="button" [class]="cx('groupTitle')" [pBind]="ptm('groupTitle')" [attr.aria-expanded]="!collapsedGroups().includes(group.id)" (click)="toggleGroup(group.id)">
                {{ group.title }}
                <i [class]="cx('chevron') + ' pi pi-chevron-down'" aria-hidden="true"></i>
              </button>
            } @else {
              <p [class]="cx('groupTitle')" [pBind]="ptm('groupTitle')">{{ group.title }}</p>
            }
          }
          @if (!collapsedGroups().includes(group.id)) {
            <ul [class]="cx('entries')" [pBind]="ptm('entries')">
              @for (view of views(group); track view.entry.id) {
                <li>
                  @if (view.switchable) {
                    <button type="button" [class]="cx('entry', { hidden: view.hidden })" [pBind]="ptm('entry')" [attr.aria-pressed]="!view.hidden" [attr.aria-label]="view.name" (click)="toggle(view.entry.id)">
                      <ng-container [ngTemplateOutlet]="entryBody" [ngTemplateOutletContext]="{ $implicit: view }" />
                    </button>
                  } @else {
                    <div [class]="cx('entry')" [pBind]="ptm('entry')" [attr.role]="view.scale || view.sizes ? 'img' : null" [attr.aria-label]="view.scale || view.sizes ? view.name : null">
                      <ng-container [ngTemplateOutlet]="entryBody" [ngTemplateOutletContext]="{ $implicit: view }" />
                    </div>
                  }
                </li>
              }
            </ul>
          }
        </div>
      }
    }
  `,
  providers: [MapLegendStyle, { provide: MAP_LEGEND_INSTANCE, useExisting: OxMapLegend }, { provide: PARENT_INSTANCE, useExisting: OxMapLegend }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'ariaLabel() ?? title() ?? texts().label' },
  hostDirectives: [Bind],
})
export class OxMapLegend extends BaseComponent<MapLegendPassThrough> {
  componentName = 'OxMapLegend';
  $pcOxMapLegend: OxMapLegend | undefined = inject(MAP_LEGEND_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapLegendStyle);

  /** Entries under titles. */
  readonly groups = input<readonly MapLegendGroup[]>([]);
  /** Entries without a group: a legend of a few lines needs no titles. */
  readonly entries = input<readonly MapLegendEntry[]>([]);
  /** The legend's heading; `null` for none (with `collapsible` the translation's `Legend`). */
  readonly title = input<string | null>(null);
  /** The heading folds the whole legend away to itself. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Shown, not folded away; two-way. */
  readonly open = model(true);
  /** A group with a title folds away by its title. */
  readonly collapsibleGroups = input(true, { transform: booleanAttribute });
  /** The ids of the groups folded away; two-way. */
  readonly collapsedGroups = model<readonly string[]>([]);
  /** The ids of the switchable entries the viewer switched off; two-way. */
  readonly hidden = model<readonly string[]>([]);
  /** No frame, shadow or padding: the legend inside a panel of your own. */
  readonly bare = input(false, { transform: booleanAttribute });
  /** The legend's accessible name (already translated); its title, else the translation's, when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxMapLegendSymbol` as an input, for a wrapper that passes its own content on. */
  readonly symbolTemplate = input<TemplateRef<MapLegendEntryContext> | null>(null);
  /** `oxMapLegendEntry` as an input, for a wrapper that passes its own content on. */
  readonly entryTemplate = input<TemplateRef<MapLegendEntryContext> | null>(null);

  /** A switchable entry was pressed: its id and whether it is hidden now. */
  readonly onToggle = output<{ readonly id: string; readonly hidden: boolean }>();

  private readonly symbolChild = contentChild(OxMapLegendSymbol);
  private readonly entryChild = contentChild(OxMapLegendEntry);
  protected readonly ownSymbol = computed(() => this.symbolTemplate() ?? this.symbolChild()?.template ?? null);
  protected readonly ownEntry = computed(() => this.entryTemplate() ?? this.entryChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly shown = computed(() => legendGroups(this.groups(), this.entries()));

  protected views(group: MapLegendGroup): readonly EntryView[] {
    const hidden = this.hidden();
    const between = this.texts().range;
    return group.entries.map((entry): EntryView => {
      const switchable = !!entry.switchable;
      return {
        entry,
        hidden: switchable && hidden.includes(entry.id),
        switchable,
        name: entryName(entry, between),
        symbol: entry.kind === 'scale' || entry.kind === 'sizes' ? null : entry,
        scale: entry.kind === 'scale' ? { ...entry, mode: entry.mode ?? 'gradient' } : null,
        sizes: entry.kind === 'sizes' ? entry : null,
      };
    });
  }

  protected ticks = scaleTicks;
  protected gradient = gradientOf;

  protected toggle(id: string): void {
    const next = toggleId(this.hidden(), id);
    this.hidden.set(next);
    this.onToggle.emit({ id, hidden: next.includes(id) });
  }

  protected toggleGroup(id: string): void {
    this.collapsedGroups.set(toggleId(this.collapsedGroups(), id));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts<TextKey>(this.config.translation, MAP_LEGEND_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'range']);
  }
}
