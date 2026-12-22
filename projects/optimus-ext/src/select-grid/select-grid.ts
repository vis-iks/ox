import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type SelectGridItem, type SelectGridState, clickChange, gridColumns, keyChange } from './select-grid-model';
import { SelectGridStyle } from './select-grid-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SelectGridPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  tile?: Record<string, unknown>;
  thumb?: Record<string, unknown>;
  image?: Record<string, unknown>;
  check?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  title?: Record<string, unknown>;
  caption?: Record<string, unknown>;
}

/** The spoken text of `ox-select-grid`, a key of Optimus's `translation.aria`: the list's name when `ariaLabel` is not given. */
export const SELECT_GRID_TRANSLATION_KEYS = { label: 'oxSelectGridLabel' } as const;
const DEFAULT_LABEL = 'Items';

/** A tile with its state resolved, for a template that draws it. */
export interface SelectGridTileView {
  readonly item: SelectGridItem;
  readonly index: number;
  readonly selected: boolean;
  /** The item a page has open (a ring around its thumbnail). */
  readonly current: boolean;
  /** The tile that takes Tab; arrows move it. */
  readonly active: boolean;
  /** The tile has come near the viewport: draw what is costly (a picture) only then. */
  readonly visible: boolean;
}
export interface SelectGridTileContext {
  readonly $implicit: SelectGridTileView;
}

/** Draws what is inside a tile in place of the thumbnail and the title. The option keeps its role, `aria-selected`, name, focus and keys. */
@Directive({ selector: 'ng-template[oxSelectGridTile]' })
export class OxSelectGridTile {
  readonly template = inject<TemplateRef<SelectGridTileContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSelectGridTile, context: unknown): context is SelectGridTileContext {
    void context;
    return true;
  }
}

/** Draws what is in the thumbnail box in place of the picture (artwork, a badge). The selection mark stays above it. */
@Directive({ selector: 'ng-template[oxSelectGridThumb]' })
export class OxSelectGridThumb {
  readonly template = inject<TemplateRef<SelectGridTileContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSelectGridThumb, context: unknown): context is SelectGridTileContext {
    void context;
    return true;
  }
}

/** Tells once when its element comes near the viewport, then stops watching: how a tile knows to draw its picture. Used by the grid itself. */
@Directive({ selector: '[oxSelectGridNear]' })
export class OxSelectGridNear {
  /** The element came near the viewport (200 px); fires once. */
  readonly oxSelectGridNear = output<void>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: IntersectionObserver | undefined;
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.oxSelectGridNear.emit();
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer?.disconnect();
          this.oxSelectGridNear.emit();
        },
        { rootMargin: '200px' },
      );
      observer.observe(element);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

const SELECT_GRID_INSTANCE = new InjectionToken<OxSelectGrid>('SELECT_GRID_INSTANCE');

/**
 * A responsive grid of tiles with multi-select, which `DataView` does not have: a click selects
 * one, Ctrl or ⌘ toggles, Shift selects a range; arrows move, Space toggles, Shift+Space selects the
 * range, Ctrl+A selects all, Escape clears, Enter or a double click asks to open. It is a
 * multi-selectable `listbox` of `option`s with one tab stop. A tile reports when it is near the
 * viewport, so a thumbnail draws only then. The states (loading, error, empty) are the app's: draw
 * them instead of the grid.
 *
 * ```html
 * <ox-select-grid [items]="photos" [(selectedIds)]="selected" ariaLabel="Photos" (onOpen)="open($event)" />
 * ```
 */
@Component({
  selector: 'ox-select-grid',
  imports: [Bind, NgTemplateOutlet, OxSelectGridNear],
  template: `
    @for (tile of tiles(); track tile.item.id) {
      <div
        [class]="cx('tile', { selected: tile.selected, current: tile.current })"
        [pBind]="ptm('tile')"
        role="option"
        [attr.data-index]="tile.index"
        [attr.aria-selected]="tile.selected"
        [attr.aria-label]="tile.item.label"
        [tabindex]="tile.active ? 0 : -1"
        (click)="onClick($event, tile.index)"
        (dblclick)="onOpen.emit(tile.item)"
        (keydown)="onKey($event, tile.index)"
        (oxSelectGridNear)="markNear(tile.item.id)"
      >
        @if (ownTile(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: tile }" />
        } @else {
          <div [class]="cx('thumb')" [pBind]="ptm('thumb')">
            @if (ownThumb(); as thumb) {
              <ng-container [ngTemplateOutlet]="thumb" [ngTemplateOutletContext]="{ $implicit: tile }" />
            } @else if (tile.item.src && tile.visible) {
              <img [class]="cx('image')" [pBind]="ptm('image')" [src]="tile.item.src" alt="" loading="lazy" />
            }
            <span [class]="cx('check')" [pBind]="ptm('check')" aria-hidden="true"><i class="pi" [class.pi-check-circle]="tile.selected" [class.pi-circle]="!tile.selected"></i></span>
          </div>
          <div [class]="cx('meta')" [pBind]="ptm('meta')" aria-hidden="true">
            <span [class]="cx('title')" [pBind]="ptm('title')">{{ tile.item.title ?? tile.item.label }}</span>
            @if (tile.item.caption) {
              <span [class]="cx('caption')" [pBind]="ptm('caption')">{{ tile.item.caption }}</span>
            }
          </div>
        }
      </div>
    }
  `,
  providers: [SelectGridStyle, { provide: SELECT_GRID_INSTANCE, useExisting: OxSelectGrid }, { provide: PARENT_INSTANCE, useExisting: OxSelectGrid }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'listbox',
    'aria-multiselectable': 'true',
    'aria-orientation': 'horizontal',
    '[attr.aria-label]': 'ariaLabel() ?? label()',
    '[style.grid-template-columns]': "'repeat(' + columns() + ', minmax(0, 1fr))'",
    '[style.gap.px]': 'gap()',
  },
  hostDirectives: [Bind],
})
export class OxSelectGrid extends BaseComponent<SelectGridPassThrough> {
  componentName = 'OxSelectGrid';
  $pcOxSelectGrid: OxSelectGrid | undefined = inject(SELECT_GRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SelectGridStyle);

  /** The tiles, in order, each with an `id`, a spoken `label` and what to show. */
  readonly items = input<readonly SelectGridItem[]>([]);
  /** The ids of the selected items; two-way. */
  readonly selectedIds = model<readonly string[]>([]);
  /** The `id` of the item a page has open (in a lightbox); its thumbnail gets a ring. */
  readonly currentId = input<string | null>(null);
  /** The smallest tile width in px; the grid fits as many columns as it can. */
  readonly minTileWidth = input(144);
  /** The space between tiles, px. */
  readonly gap = input(8);
  /** The list's name, already translated; the translation's `oxSelectGridLabel` when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxSelectGridTile` as an input, for a wrapper that passes its own content on. */
  readonly tileTemplate = input<TemplateRef<SelectGridTileContext> | null>(null);
  /** `oxSelectGridThumb` as an input. */
  readonly thumbTemplate = input<TemplateRef<SelectGridTileContext> | null>(null);

  /** Enter or a double click on a tile asks to open its item. */
  readonly onOpen = output<SelectGridItem>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tileSlot = contentChild(OxSelectGridTile);
  private readonly thumbSlot = contentChild(OxSelectGridThumb);
  protected readonly ownTile = computed(() => this.tileTemplate() ?? this.tileSlot()?.template ?? null);
  protected readonly ownThumb = computed(() => this.thumbTemplate() ?? this.thumbSlot()?.template ?? null);
  protected readonly label = toSignal(this.config.translationObserver.pipe(map(() => this.readLabel())), { initialValue: this.readLabel() });
  private readonly width = signal(0);
  private readonly near = signal<ReadonlySet<string>>(new Set());
  private readonly activeIndex = signal(0);
  private anchor = 0;

  /** How many columns there are now. */
  readonly columns = computed(() => gridColumns(this.width(), this.minTileWidth(), this.gap()));
  private readonly selected = computed(() => new Set(this.selectedIds()));
  private readonly tabIndex = computed(() => Math.min(this.activeIndex(), Math.max(0, this.items().length - 1)));
  protected readonly tiles = computed<readonly SelectGridTileView[]>(() => {
    const selected = this.selected();
    const near = this.near();
    const active = this.tabIndex();
    const current = this.currentId();
    return this.items().map((item, index) => ({ item, index, selected: selected.has(item.id), current: item.id === current, active: index === active, visible: near.has(item.id) }));
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const read = (): void => this.width.set(this.host.clientWidth);
      read();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(read);
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Moves the focus to the tile at `index` (clamped). */
  focusTile(index: number): void {
    const target = Math.min(Math.max(index, 0), this.items().length - 1);
    this.activeIndex.set(target);
    this.host.querySelector<HTMLElement>(`[data-index="${target}"]`)?.focus();
  }

  protected markNear(id: string): void {
    this.near.set(new Set(this.near()).add(id));
  }

  private state(): SelectGridState {
    return { ids: this.items().map((item) => item.id), selected: this.selectedIds(), anchor: this.anchor, columns: this.columns() };
  }

  private apply(change: { readonly selected?: readonly string[]; readonly anchor?: number; readonly active?: number }): void {
    if (change.active !== undefined) this.activeIndex.set(change.active);
    if (change.anchor !== undefined) this.anchor = change.anchor;
    if (change.selected) this.selectedIds.set(change.selected);
  }

  protected onClick(event: MouseEvent, index: number): void {
    this.apply(clickChange(this.state(), index, event.shiftKey, event.ctrlKey || event.metaKey));
  }

  protected onKey(event: KeyboardEvent, index: number): void {
    const change = keyChange(this.state(), index, event.key, event.shiftKey, event.ctrlKey || event.metaKey);
    if (!change) return;
    event.preventDefault();
    this.apply(change);
    if (change.open !== undefined) this.onOpen.emit(this.items()[change.open]);
    if (change.active !== undefined) this.focusTile(change.active);
  }

  /** The text from Optimus's translation, English where the key is missing. */
  private readLabel(): string {
    const value = ((this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>)[SELECT_GRID_TRANSLATION_KEYS.label];
    return typeof value === 'string' ? value : DEFAULT_LABEL;
  }
}
