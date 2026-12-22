import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  type TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute, computed,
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
import { CheckIcon } from '@openng/optimus-ui/icons/check';
import { map } from 'rxjs';
import { JustifiedGridStyle } from './justified-grid-style';
import {
  type JustifiedGrouping,
  type JustifiedHeader,
  type JustifiedItem,
  type JustifiedMonth,
  type JustifiedTile,
  dayKey,
  entriesBetween,
  idRange,
  justifiedLayout,
  tileAcross,
} from './justified-layout';

/** What a tile template gets: the item, its index, whether it is selected and its size in px. */
export interface JustifiedTileContext<T> {
  readonly $implicit: T;
  readonly index: number;
  readonly selected: boolean;
  readonly width: number;
  readonly height: number;
}

/** Attributes for each element, through `pt` (`{ tile: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface JustifiedGridPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  content?: Record<string, unknown>;
  header?: Record<string, unknown>;
  headerLabel?: Record<string, unknown>;
  headerCheck?: Record<string, unknown>;
  tile?: Record<string, unknown>;
  picture?: Record<string, unknown>;
  check?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks. `selectGroup` is spoken, so it is a key of Optimus's
 * `translation.aria` (`{group}` is filled in); `today` and `yesterday` are visible, so they are
 * top-level keys of the translation. Set them with `Optimus.setTranslation`.
 */
export const JUSTIFIED_GRID_TRANSLATION_KEYS = {
  selectGroup: 'oxJustifiedGridSelectGroup',
  today: 'oxJustifiedGridToday',
  yesterday: 'oxJustifiedGridYesterday',
} as const;

const DEFAULT_TEXTS = {
  selectGroup: 'Select everything of {group}',
  today: 'Today',
  yesterday: 'Yesterday',
};

const JUSTIFIED_GRID_INSTANCE = new InjectionToken<OxJustifiedGrid>('JUSTIFIED_GRID_INSTANCE');

/** Pixels above and below the viewport that are drawn too, so a fast scroll shows no gaps. */
const OVERSCAN = 900;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in params ? String(params[key]) : whole,
  );
}

/**
 * A justified photo grid: rows filled to the width at each item's aspect ratio, grouped
 * under month and day headings, for thousands of items — only the tiles near the viewport are in
 * the page, so scrolling 3,000 stays smooth. The host is the scroll container.
 *
 * The page draws each tile with an `<ng-template #tile let-item>` (a generated picture, a thumbnail, a
 * video's length); the grid lays it out, links it (`hrefFor`: a real link, so Ctrl/⌘- and
 * middle-click open a new tab) and selects it.
 *
 * Selection, `[(selectedIds)]`: the round check on a tile (shown on hover, always while something
 * is selected) toggles it; Shift-click selects the range from the last one; while anything is
 * selected a click toggles instead of opening; a heading's check selects its day or month.
 * Keys: arrows move (up and down by row), Enter opens, Space toggles, Shift+Space the range,
 * Ctrl/⌘+A all, Escape clears. `open` gets the item to show.
 *
 * `months`, `scrollTop`, `viewportHeight` and `contentHeight` are public signals and `scrollTo()`
 * a method, so a date rail beside it can follow and steer it; `reveal(id)` brings an
 * item into view (after a viewer closed on another one).
 *
 * ```html
 * <ox-justified-grid [items]="photos" groupBy="day" [(selectedIds)]="selected" (open)="show($event)">
 *   <ng-template #tile let-item><img [src]="item.url" alt="" /></ng-template>
 * </ox-justified-grid>
 * ```
 */
@Component({
  selector: 'ox-justified-grid',
  imports: [NgTemplateOutlet, Bind, CheckIcon],
  template: `
    <div [class]="cx('content')" [pBind]="ptm('content')" [style.height.px]="layout().height">
      @for (header of visibleHeaders(); track header.kind + header.key) {
        <div
          [class]="cx('header', { kind: header.kind })"
          [pBind]="ptm('header')"
          [style.transform]="'translateY(' + header.y + 'px)'"
          [style.height.px]="header.height"
        >
          <span [class]="cx('headerLabel')" [pBind]="ptm('headerLabel')">{{
            headerLabel(header)
          }}</span>
          @if (selectable()) {
            <span
              [class]="cx('headerCheck')"
              [pBind]="ptm('headerCheck')"
              role="checkbox"
              tabindex="-1"
              [attr.aria-checked]="groupSelected(header)"
              [attr.aria-label]="selectGroupLabel(header)"
              (click)="toggleGroup(header)"
              (keydown.enter)="toggleGroup(header)"
              ><svg data-p-icon="check" aria-hidden="true"></svg
            ></span>
          }
        </div>
      }
      @for (tile of visibleTiles(); track idAt(tile.index)) {
        <a
          [class]="
            cx('tile', {
              selected: isSelected(tile.index),
              current: idAt(tile.index) === currentId(),
            })
          "
          [pBind]="ptm('tile')"
          role="option"
          [attr.href]="hrefOf(tile.index)"
          [attr.tabindex]="tile.index === activeIndex() ? 0 : -1"
          [attr.aria-selected]="isSelected(tile.index)"
          [attr.aria-label]="labelOf(tile.index)"
          [attr.data-index]="tile.index"
          [style.transform]="'translate(' + tile.x + 'px,' + tile.y + 'px)'"
          [style.width.px]="tile.width"
          [style.height.px]="tile.height"
          (click)="onTileClick($event, tile.index)"
          (focus)="activeIndex.set(tile.index)"
          [attr.draggable]="dragType() ? 'true' : null"
          (dragstart)="onDragStart($event, tile.index)"
        >
          <span [class]="cx('picture')" [pBind]="ptm('picture')">
            <ng-container *ngTemplateOutlet="tileTemplate() ?? null; context: contextOf(tile)" />
          </span>
          @if (selectable()) {
            <!-- The mouse's check; the keyboard selects with Space on the tile. -->
            <span
              [class]="cx('check', { shown: selecting() })"
              [pBind]="ptm('check')"
              aria-hidden="true"
              (click)="onCheckClick($event, tile.index)"
              ><svg data-p-icon="check"></svg
            ></span>
          }
        </a>
      }
    </div>
    @if (!items().length && emptyText()) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() }}</p>
    }
  `,
  providers: [
    JustifiedGridStyle,
    { provide: JUSTIFIED_GRID_INSTANCE, useExisting: OxJustifiedGrid },
    { provide: PARENT_INSTANCE, useExisting: OxJustifiedGrid },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'listbox',
    'aria-multiselectable': 'true',
    '[attr.aria-label]': 'ariaLabel()',
    '(scroll)': 'onScroll()',
    '(keydown)': 'onKey($event)',
  },
  hostDirectives: [Bind],
})
export class OxJustifiedGrid<
  T extends JustifiedItem = JustifiedItem,
> extends BaseComponent<JustifiedGridPassThrough> {
  componentName = 'OxJustifiedGrid';
  $pcOxJustifiedGrid: OxJustifiedGrid | undefined =
    inject(JUSTIFIED_GRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(JustifiedGridStyle);

  /**
   * The items, newest first. Not required: `months`, `scrollTop` and `contentHeight` are read by
   * other components (a date rail beside the grid) and must not throw before the inputs are bound.
   */
  readonly items = input<readonly T[]>([]);
  /** Headings to group the items under: `day` (with month headings above), `month` only, or `none` for one unbroken grid. */
  readonly groupBy = input<JustifiedGrouping>('day');
  /** The rows' target height in px; smaller makes more, smaller tiles. */
  readonly rowHeight = input(220);
  /** The space between tiles and rows, in px. */
  readonly gap = input(4);
  /** The ids of the selected items, two-way, in the order of `items`. */
  readonly selectedIds = model<readonly string[]>([]);
  /** Shows the checks and lets the user select; off, a click or Enter only opens. */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** The item a viewer shows: ringed. */
  readonly currentId = input<string | null>(null);
  /** The address a tile links to (opening it in a new tab); `null` for none. */
  readonly hrefFor = input<((item: T) => string | null) | null>(null);
  /** The tile's accessible name; the item's id when left out. */
  readonly labelFor = input<((item: T) => string) | null>(null);
  /** The language of the headings' dates (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** What "now" is for "Today" and "Yesterday" (epoch ms). */
  readonly now = input<number>(Date.now());
  /** The accessible name of the grid: what the pictures are. */
  readonly ariaLabel = input<string | null>(null);
  /** Already translated, shown when there are no items. */
  readonly emptyText = input<string | null>(null);
  /** A tile was clicked (no selection under way) or Enter was pressed on it: the item to show. */
  readonly open = output<T>();
  /**
   * A drag type (`application/x.app-items`): tiles can be dragged — the selection when the tile is
   * in it, else the tile — carrying their ids as JSON, onto a target that takes the type (an
   * `app-tree` with `dropTypes`, a folder).
   */
  readonly dragType = input<string | null>(null);

  /** `<ng-template #tile let-item>`: draws the inside of each tile; it also gets `index`, `selected`, `width` and `height` in px. */
  protected readonly tileTemplate = contentChild<TemplateRef<JustifiedTileContext<T>>>('tile');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly texts = toSignal(
    this.config.translationObserver.pipe(map(() => this.readTexts())),
    { initialValue: this.readTexts() },
  );

  private readonly width = signal(0);
  readonly scrollTop = signal(0);
  readonly viewportHeight = signal(0);
  protected readonly activeIndex = signal(0);
  private readonly anchor = signal<number | null>(null);

  /** Narrow windows get shorter rows. */
  private readonly effectiveRowHeight = computed(() =>
    this.width() < 600 ? Math.round(this.rowHeight() * 0.55) : this.rowHeight(),
  );
  readonly layout = computed(() =>
    justifiedLayout(this.items(), this.width(), {
      rowHeight: this.effectiveRowHeight(),
      gap: this.gap(),
      groupBy: this.groupBy(),
    }),
  );
  readonly months = computed<readonly JustifiedMonth[]>(() => this.layout().months);
  readonly contentHeight = computed(() => this.layout().height);

  protected readonly visibleTiles = computed(() =>
    entriesBetween(
      this.layout().tiles,
      this.scrollTop() - OVERSCAN,
      this.scrollTop() + this.viewportHeight() + OVERSCAN,
    ),
  );
  protected readonly visibleHeaders = computed(() =>
    entriesBetween(
      this.layout().headers,
      this.scrollTop() - OVERSCAN,
      this.scrollTop() + this.viewportHeight() + OVERSCAN,
    ),
  );
  private readonly selectedSet = computed(() => new Set(this.selectedIds()));
  protected readonly selecting = computed(() => this.selectedIds().length > 0);
  private readonly ids = computed(() => this.items().map((item) => item.id));

  private readonly monthFormat = computed(
    () => new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }),
  );
  private readonly dayFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.locale(), { weekday: 'short', day: 'numeric', month: 'short' }),
  );
  private readonly dayYearFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.locale(), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
  );

  constructor() {
    super();
    const observer = new ResizeObserver(() => this.measure());
    observer.observe(this.host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
    afterNextRender(() => this.measure());
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private measure(): void {
    // The rows fill the content box: a host's padding (a page's gutter) is not room for tiles.
    const style = getComputedStyle(this.host);
    this.width.set(
      Math.max(
        0,
        this.host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      ),
    );
    this.viewportHeight.set(this.host.clientHeight);
    this.scrollTop.set(this.host.scrollTop);
  }

  private readonly frame = signal(0);
  protected onScroll(): void {
    if (this.frame()) return;
    this.frame.set(
      requestAnimationFrame(() => {
        this.frame.set(0);
        this.scrollTop.set(this.host.scrollTop);
      }),
    );
  }

  /** Scrolls the content to `top` px. */
  scrollTo(top: number, smooth = false): void {
    this.host.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    this.scrollTop.set(this.host.scrollTop);
  }

  /** Brings the item into view (centred when it was off screen) and makes it the keyboard's. */
  reveal(id: string): void {
    const index = this.ids().indexOf(id);
    if (index < 0) return;
    this.activeIndex.set(index);
    const tile = this.layout().tiles[index];
    if (!tile) return;
    const top = this.host.scrollTop;
    const bottom = top + this.host.clientHeight;
    if (tile.y < top || tile.y + tile.height > bottom)
      this.scrollTo(tile.y - (this.host.clientHeight - tile.height) / 2);
  }

  /** Focuses the active tile (rendering it first if it was scrolled away). */
  focusActive(): void {
    const index = this.activeIndex();
    this.reveal(this.ids()[index] ?? '');
    afterNextRender(
      () =>
        this.host
          .querySelector<HTMLElement>(`.ox-justified-grid-tile[data-index="${index}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  protected idAt(index: number): string {
    return this.items()[index]?.id ?? String(index);
  }

  protected hrefOf(index: number): string | null {
    const item = this.items()[index];
    return item ? (this.hrefFor()?.(item) ?? null) : null;
  }

  protected labelOf(index: number): string {
    const item = this.items()[index];
    return item ? (this.labelFor()?.(item) ?? item.id) : '';
  }

  protected isSelected(index: number): boolean {
    return this.selectedSet().has(this.idAt(index));
  }

  protected contextOf(tile: JustifiedTile): JustifiedTileContext<T> {
    return {
      $implicit: this.items()[tile.index],
      index: tile.index,
      selected: this.isSelected(tile.index),
      width: tile.width,
      height: tile.height,
    };
  }

  protected headerLabel(header: JustifiedHeader): string {
    if (header.kind === 'month') return this.monthFormat().format(header.at);
    const texts = this.texts();
    const now = this.now();
    if (header.key === dayKey(now)) return texts.today;
    if (header.key === dayKey(now - 86_400_000)) return texts.yesterday;
    return new Date(header.at).getFullYear() === new Date(now).getFullYear()
      ? this.dayFormat().format(header.at)
      : this.dayYearFormat().format(header.at);
  }

  protected selectGroupLabel(header: JustifiedHeader): string {
    return fill(this.texts().selectGroup, { group: this.headerLabel(header) });
  }

  protected groupSelected(header: JustifiedHeader): boolean {
    const selected = this.selectedSet();
    if (!selected.size) return false;
    for (let i = header.from; i < header.to; i++) if (!selected.has(this.idAt(i))) return false;
    return true;
  }

  protected toggleGroup(header: JustifiedHeader): void {
    const ids = this.ids().slice(header.from, header.to);
    const selected = new Set(this.selectedIds());
    const all = ids.every((id) => selected.has(id));
    for (const id of ids) {
      if (all) selected.delete(id);
      else selected.add(id);
    }
    this.selectedIds.set(this.ids().filter((id) => selected.has(id)));
  }

  private toggle(index: number, range: boolean): void {
    const id = this.idAt(index);
    const selected = new Set(this.selectedIds());
    const anchor = this.anchor();
    if (range && anchor !== null) {
      for (const one of idRange(this.ids(), anchor, index)) selected.add(one);
    } else if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    this.anchor.set(index);
    this.activeIndex.set(index);
    this.selectedIds.set(this.ids().filter((one) => selected.has(one)));
  }

  protected onCheckClick(event: MouseEvent, index: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.toggle(index, event.shiftKey);
  }

  protected onDragStart(event: DragEvent, index: number): void {
    const type = this.dragType();
    if (!type || !event.dataTransfer) return;
    const id = this.idAt(index);
    const ids = this.selectedSet().has(id) ? this.selectedIds() : [id];
    event.dataTransfer.setData(type, JSON.stringify(ids));
    event.dataTransfer.effectAllowed = 'move';
  }

  protected onTileClick(event: MouseEvent, index: number): void {
    // Ctrl/⌘- and middle-click follow the link into a new tab.
    if (event.ctrlKey || event.metaKey || event.button !== 0) return;
    event.preventDefault();
    if (this.selectable() && (event.shiftKey || this.selecting())) {
      this.toggle(index, event.shiftKey);
      return;
    }
    this.anchor.set(index);
    this.activeIndex.set(index);
    const item = this.items()[index];
    if (item) this.open.emit(item);
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.items().length;
    if (!count) return;
    const mod = event.ctrlKey || event.metaKey;
    const active = Math.min(this.activeIndex(), count - 1);
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = Math.min(count - 1, active + 1);
        break;
      case 'ArrowLeft':
        next = Math.max(0, active - 1);
        break;
      case 'ArrowDown':
        next = tileAcross(this.layout(), active, 1);
        break;
      case 'ArrowUp':
        next = tileAcross(this.layout(), active, -1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = count - 1;
        break;
      case 'Enter': {
        const item = this.items()[active];
        if (item && !mod) this.open.emit(item);
        break;
      }
      case ' ':
        if (this.selectable()) this.toggle(active, event.shiftKey);
        break;
      case 'Escape':
        if (!this.selecting()) return;
        this.selectedIds.set([]);
        break;
      case 'a':
      case 'A':
        if (!mod || !this.selectable()) return;
        this.selectedIds.set(this.ids());
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (next !== null) {
      if (event.shiftKey && this.selectable()) this.toggle(next, true);
      this.activeIndex.set(next);
      this.focusActive();
    }
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<
      Record<string, string | undefined>
    >;
    const visible = (key: string): string | undefined =>
      typeof translation[key] === 'string' ? (translation[key] as string) : undefined;
    return {
      selectGroup: aria[JUSTIFIED_GRID_TRANSLATION_KEYS.selectGroup] ?? DEFAULT_TEXTS.selectGroup,
      today: visible(JUSTIFIED_GRID_TRANSLATION_KEYS.today) ?? DEFAULT_TEXTS.today,
      yesterday: visible(JUSTIFIED_GRID_TRANSLATION_KEYS.yesterday) ?? DEFAULT_TEXTS.yesterday,
    };
  }
}
