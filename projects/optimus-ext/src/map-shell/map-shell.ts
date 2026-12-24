import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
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
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import type { MapInset } from 'optimus-ext/geo';
import { OxSideSheet, type SideSheetHeadContext } from 'optimus-ext/side-sheet';
import { map } from 'rxjs';
import { ShellFocus } from './map-shell-focus';
import { COVER_MARGIN, SHELL_PHONE_QUERY, type ShellCoverEdge, type ShellRailItem, hasBadge, mapCoverInset, railPress, shellKey } from './map-shell-model';
import { MapShellStyle } from './map-shell-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapShellPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  rail?: Record<string, unknown>;
  railGroup?: Record<string, unknown>;
  railItem?: Record<string, unknown>;
  badge?: Record<string, unknown>;
  map?: Record<string, unknown>;
  top?: Record<string, unknown>;
  edge?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

/** The spoken texts of `ox-map-shell`, keys of Optimus's `translation.aria`. */
export const MAP_SHELL_TRANSLATION_KEYS = { rail: 'oxMapShellRail', fold: 'oxMapShellFold', unfold: 'oxMapShellUnfold' } as const;
type TextKey = keyof typeof MAP_SHELL_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { rail: 'Panels', fold: 'Fold the side panel', unfold: 'Open the side panel' };

/** A rail item as a template draws it. */
export interface ShellRailView {
  readonly item: ShellRailItem;
  /** Its panel is the open one. */
  readonly active: boolean;
}
export interface ShellRailItemContext {
  readonly $implicit: ShellRailView;
}

/** Draws what is in a rail button (an icon with your own look, an avatar) in place of the item's icon. The button, its name and keys stay the shell's. */
@Directive({ selector: 'ng-template[oxShellRailItem]' })
export class OxShellRailItem {
  readonly template = inject<TemplateRef<ShellRailItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxShellRailItem, context: unknown): context is ShellRailItemContext {
    void context;
    return true;
  }
}

/**
 * Marks what floats over the map on an edge (`oxMapCover="top"`: a search card, a tool bar, a
 * legend), so that a camera can be framed clear of it: `ox-map-shell`'s `coverInset()` and
 * `mapCoverInset()` count the marked elements that overlap the map.
 */
@Directive({ selector: '[oxMapCover]', host: { '[attr.data-ox-map-cover]': 'edge()' } })
export class OxMapCover {
  /** The edge of the map it is pinned to. */
  readonly edge = input.required<ShellCoverEdge>({ alias: 'oxMapCover' });
}

/** Draws the side panel's head in place of its title: a search box over what it finds, as on Google Maps. The title stays the panel's name. */
@Directive({ selector: 'ng-template[oxShellSidebarHead]' })
export class OxShellSidebarHead {
  readonly template = inject<TemplateRef<SideSheetHeadContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxShellSidebarHead, context: unknown): context is SideSheetHeadContext {
    void context;
    return true;
  }
}

const MAP_SHELL_INSTANCE = new InjectionToken<OxMapShell>('MAP_SHELL_INSTANCE');

/**
 * The layout of a map page: an icon rail, a side panel (a draggable bottom sheet on a phone), the
 * map, an inspector on the right, a top and a status line. Pure layout and behaviour, no router and
 * no store: what is open is `panel`, `folded` and `sheet`, and the page decides what each panel shows.
 *
 * Content goes to named places: `oxShellSidebar`, `oxShellInspector`, `oxShellTop` (floats at the
 * top of the map) and `oxShellStatus` (the line along the bottom); everything else is the map.
 * `[` folds the side panel; Escape closes the panel focus is in, or goes back to its rail icon; a
 * panel opened gets the focus and closing it gives the focus back to what opened it.
 *
 * ```html
 * <ox-map-shell [items]="items" [(panel)]="panel" [(folded)]="folded" sidebarTitle="Places">
 *   <div oxShellSidebar>…</div>
 *   <ox-map flush [basemap]="style" />
 * </ox-map-shell>
 * ```
 */
@Component({
  selector: 'ox-map-shell',
  imports: [Bind, ButtonModule, NgTemplateOutlet, OxSideSheet],
  template: `
    @let t = texts();
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @if (rails().length) {
        <nav [class]="cx('rail')" [pBind]="ptm('rail')" [attr.aria-label]="railLabel() ?? t.rail">
          @for (group of [rails(), foot()]; track $index) {
            <div [class]="cx('railGroup')" [pBind]="ptm('railGroup')">
              @for (view of group; track view.item.id) {
                <span [class]="cx('railItem')" [pBind]="ptm('railItem')" [attr.data-ox-rail]="view.item.id">
                  <p-button
                    type="button"
                    size="small"
                    severity="secondary"
                    [text]="!view.active"
                    [rounded]="!labelled()"
                    [icon]="ownRailItem() ? '' : view.item.icon"
                    [iconPos]="labelled() ? 'top' : 'left'"
                    [label]="labelled() ? view.item.label : undefined"
                    [ariaLabel]="view.item.label"
                    [attr.title]="labelled() ? null : view.item.label"
                    [disabled]="view.item.disabled ?? false"
                    [pt]="{ root: { 'aria-pressed': view.item.panel === false ? null : view.active } }"
                    (onClick)="press(view.item)"
                  >
                    @if (ownRailItem(); as own) {
                      <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                    }
                  </p-button>
                  @if (badgeOf(view.item); as badge) {
                    <span [class]="cx('badge')" [pBind]="ptm('badge')" aria-hidden="true">{{ badge }}</span>
                  }
                </span>
              }
            </div>
          }
        </nav>
      }

      @if (sidebar() && !(isPhone() && inspectorOpen())) {
        <ox-side-sheet
          [title]="sidebarTitle() ?? activeLabel()"
          [phone]="isPhone()"
          [(folded)]="folded"
          [(open)]="sheet"
          [closable]="sidebarClosable()"
          [foldable]="false"
          [headTemplate]="ownSidebarHead()"
          [showing]="sidebarView() ?? panel()"
          [attr.data-ox-map-cover]="isPhone() ? 'bottom' : null"
          (onClose)="closeSidebar()"
          (onHeight)="sheetHeight.set($event)"
        >
          <ng-content select="[oxShellSidebar]" />
        </ox-side-sheet>
      }

      <div [class]="cx('map')" [pBind]="ptm('map')" data-ox-shell-map>
        <ng-content />
        <div [class]="cx('top')" [pBind]="ptm('top')" data-ox-map-cover="top"><ng-content select="[oxShellTop]" /></div>
        @if (sidebar() && !isPhone()) {
          <button
            type="button"
            [class]="cx('edge')"
            [pBind]="ptm('edge')"
            [attr.aria-expanded]="!folded()"
            [attr.aria-label]="folded() ? t.unfold : t.fold"
            [attr.title]="folded() ? t.unfold : t.fold"
            (click)="folded.set(!folded())"
          >
            <i class="pi pi-chevron-left" aria-hidden="true"></i>
          </button>
        }
      </div>

      @if (inspectorOpen()) {
        <ox-side-sheet
          side="end"
          [title]="inspectorTitle()"
          [phone]="isPhone()"
          [folded]="isPhone() && inspectorFolded()"
          (foldedChange)="inspectorFolded.set($event)"
          closable
          [attr.data-ox-map-cover]="isPhone() ? 'bottom' : null"
          (onClose)="closeInspector()"
          (onHeight)="sheetHeight.set($event)"
        >
          <ng-content select="[oxShellInspector]" />
        </ox-side-sheet>
      }
    </div>
    <footer [class]="cx('status')" [pBind]="ptm('status')"><ng-content select="[oxShellStatus]" /></footer>
  `,
  providers: [MapShellStyle, { provide: MAP_SHELL_INSTANCE, useExisting: OxMapShell }, { provide: PARENT_INSTANCE, useExisting: OxMapShell }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[style.--ox-shell-bottom.px]': 'sheetHeight()', 'data-ox-map-frame': '', '(document:keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxMapShell extends BaseComponent<MapShellPassThrough> {
  componentName = 'OxMapShell';
  $pcOxMapShell: OxMapShell | undefined = inject(MAP_SHELL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapShellStyle);

  /** The rail's icons, in order; the ones with `foot` go to its bottom. None, no rail. */
  readonly items = input<readonly ShellRailItem[]>([]);
  /** The id of the open rail panel, `null` for none; two-way. Pressing an icon sets it, pressing the open one folds the side panel. */
  readonly panel = model<string | null>(null);
  /** The side panel is folded away (a phone's sheet rests at its title); two-way. */
  readonly folded = model(false);
  /** How far up a phone's unfolded sheet reaches, `half` or `full`; two-way. */
  readonly sheet = model<'half' | 'full'>('half');
  /** The inspector on the map's right (a bottom sheet instead of the side panel on a phone) is open; two-way. */
  readonly inspectorOpen = model(false);
  /** Whether there is a side panel at all. */
  readonly sidebar = input(true, { transform: booleanAttribute });
  /** The side panel's title, already translated; by default the label of the open rail item. */
  readonly sidebarTitle = input<string | null>(null);
  /** The side panel shows a detail that has Close and that Escape closes (a place, a result), not a rail panel. */
  readonly sidebarClosable = input(false, { transform: booleanAttribute });
  /** What the side panel shows now when it is not the open rail panel (a detail's id); focus returns to what opened it when it changes back. */
  readonly sidebarView = input<string | null>(null);
  /** The inspector's title, already translated. */
  readonly inspectorTitle = input('');
  /** `true` or `false` for a phone layout whatever the screen; by default the screen decides (`phoneQuery`). */
  readonly phone = input<boolean | null>(null);
  /** The media query that makes it a phone. */
  readonly phoneQuery = input(SHELL_PHONE_QUERY);
  /** The rail shows each item's label under its icon (never on a phone, which has no room for it). */
  readonly railLabels = input(false, { transform: booleanAttribute });
  /** The rail's accessible name (already translated). */
  readonly railLabel = input<string | null>(null);
  /** `oxShellRailItem` as an input, for a wrapper that passes its own content on. */
  readonly railItemTemplate = input<TemplateRef<ShellRailItemContext> | null>(null);
  /** `oxShellSidebarHead` as an input. */
  readonly sidebarHeadTemplate = input<TemplateRef<SideSheetHeadContext> | null>(null);

  /** A rail icon was pressed; a command (`panel: false`) is only this. */
  readonly onItemPress = output<ShellRailItem>();
  /** The side panel's Close, or Escape in a closable detail. */
  readonly onSidebarClose = output<void>();
  /** The inspector's Close, or Escape inside it (`inspectorOpen` is already `false`). */
  readonly onInspectorClose = output<void>();
  /** The height of the phone's bottom sheet in px, `0` when there is none: what floats above it moves up (also the CSS variable `--ox-shell-bottom`). */
  readonly onSheetHeight = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly railItem = contentChild(OxShellRailItem);
  protected readonly ownRailItem = computed(() => this.railItemTemplate() ?? this.railItem()?.template ?? null);
  private readonly sidebarHead = contentChild(OxShellSidebarHead);
  protected readonly ownSidebarHead = computed(() => this.sidebarHeadTemplate() ?? this.sidebarHead()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly screenPhone = signal(false);
  /** Whether the layout is the phone's. */
  readonly isPhone = computed(() => this.phone() ?? this.screenPhone());
  /** Whether the rail shows labels now. */
  readonly labelled = computed(() => this.railLabels() && !this.isPhone() && !this.ownRailItem());
  protected readonly sheetHeight = signal(0);
  protected readonly inspectorFolded = signal(false);

  private readonly views = computed<readonly ShellRailView[]>(() => this.items().map((item) => ({ item, active: item.panel !== false && item.id === this.panel() })));
  protected readonly rails = computed(() => this.views().filter((view) => !view.item.foot));
  protected readonly foot = computed(() => this.views().filter((view) => view.item.foot));
  protected readonly activeLabel = computed(() => this.items().find((item) => item.id === this.panel())?.label ?? '');
  private readonly focus = new ShellFocus(
    this.host,
    inject(Injector),
    computed(() => this.sidebarView() ?? this.panel()),
    computed(() => (this.inspectorOpen() ? 'inspector' : null)),
  );

  constructor() {
    super();
    effect((onCleanup) => {
      if (typeof matchMedia === 'undefined') return;
      const query = matchMedia(this.phoneQuery());
      this.screenPhone.set(query.matches);
      const change = (event: MediaQueryListEvent): void => this.screenPhone.set(event.matches);
      query.addEventListener('change', change);
      onCleanup(() => query.removeEventListener('change', change));
    });
    effect(() => this.onSheetHeight.emit(this.sheetHeight()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /**
   * The inset that keeps a framed area clear of what floats over the map: every `oxMapCover`
   * element in the shell counts on its edge (the phone's bottom sheet too), plus `margin` px. Give
   * it to `MapLibreController.frameCamera` together with the camera.
   */
  coverInset(margin = COVER_MARGIN): MapInset {
    const map = this.host.querySelector('[data-ox-shell-map]');
    return map ? mapCoverInset(map, this.host, margin) : { top: margin, right: margin, bottom: margin, left: margin };
  }

  /** Opens a rail panel, unfolded (what pressing its icon does when another is open). */
  open(id: string): void {
    this.panel.set(id);
    this.folded.set(false);
  }

  /** Call it before you put a detail away with a button of your own (Back): focus then returns to what opened the detail, as it does with Close. */
  returnFocus(): void {
    this.focus.closing(this.sidebarView() ?? this.panel());
  }

  protected badgeOf(item: ShellRailItem): string | null {
    return hasBadge(item.badge) ? String(item.badge) : null;
  }

  protected press(item: ShellRailItem): void {
    this.onItemPress.emit(item);
    if (item.panel === false || item.disabled) return;
    const next = railPress(this.panel(), this.folded(), item.id);
    this.panel.set(next.panel);
    this.folded.set(next.folded);
  }

  protected closeSidebar(): void {
    this.returnFocus();
    this.onSidebarClose.emit();
  }

  protected closeInspector(): void {
    this.inspectorOpen.set(false);
    this.onInspectorClose.emit();
  }

  protected onKey(event: KeyboardEvent): void {
    const key = shellKey(event);
    if (!key) return;
    if (key === 'fold') {
      if (!this.sidebar()) return;
      event.preventDefault();
      this.folded.set(!this.folded());
      return;
    }
    // A panel with Close handles Escape itself; a rail panel stays open and gives the focus to its icon.
    const rail = this.panel();
    if (this.focus.panelOf(event.target) !== 'sidebar' || !rail) return;
    this.focus.toRail(rail);
    event.preventDefault();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[MAP_SHELL_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
