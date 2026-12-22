import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, type Signal, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, model, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { APP_SHELL, afterFrame, injectScreen } from 'optimus-ext/app-shell';
import { map } from 'rxjs';
import { NavRailStyle } from './nav-rail-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface NavRailPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  foot?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
}
/** The elements of an `oxNavItem`, through `pt`. */
export interface NavItemPassThrough {
  host?: Record<string, unknown>;
  item?: Record<string, unknown>;
  itemIcon?: Record<string, unknown>;
  itemLabel?: Record<string, unknown>;
  itemBadge?: Record<string, unknown>;
}

/** The spoken texts of `ox-nav-rail`, keys of Optimus's `translation.aria`. */
export const NAV_RAIL_TRANSLATION_KEYS = { label: 'oxNavRailLabel', collapse: 'oxNavRailCollapse', expand: 'oxNavRailExpand' } as const;
type TextKey = keyof typeof NAV_RAIL_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { label: 'Apps', collapse: 'Show icons only', expand: 'Show names' };

/** Marks the head of the rail, your logo and name (usually a link home). What has the class `ox-nav-rail-hide` in it goes when only icons show. */
@Directive({ selector: '[oxNavRailBrand]', host: { class: 'ox-nav-rail-brand' } })
export class OxNavRailBrand {}

/** Marks what sits at the foot of the rail, above the fold button (a notice, a storage meter); not shown while only icons show. */
@Directive({ selector: '[oxNavRailFoot]' })
export class OxNavRailFoot {}

const NAV_RAIL_INSTANCE = new InjectionToken<OxNavRail>('NAV_RAIL_INSTANCE');
const NAV_ITEM_INSTANCE = new InjectionToken<OxNavItem>('NAV_ITEM_INSTANCE');

/**
 * The app drawer: your logo, a link per app or section, a foot, and a button that folds it to icons.
 * Inside `ox-app-shell` the frame says when it is folded and, on a phone, open over the page: the
 * focus goes into it, and the links close it. On its own, `collapsed`, `drawer` and `open` say so.
 *
 * ```html
 * <ox-nav-rail label="Apps" [(collapsed)]="collapsed">
 *   <a oxNavRailBrand routerLink="/"><img src="logo.svg" alt="" /><span class="ox-nav-rail-hide">Northstar</span></a>
 *   @for (app of apps; track app.id) {
 *     <a oxNavItem [icon]="app.icon" [label]="app.name" [badge]="app.unread" [routerLink]="app.path" [active]="app.id === current()"></a>
 *   }
 * </ox-nav-rail>
 * ```
 */
@Component({
  selector: 'ox-nav-rail',
  imports: [Bind],
  template: `
    @let t = texts();
    <ng-content select="[oxNavRailBrand]" />
    <nav [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="label() ?? t.label"><ng-content /></nav>
    <div [class]="cx('foot')" [pBind]="ptm('foot')"><ng-content select="[oxNavRailFoot]" /></div>
    @if (collapsible() && !drawer() && !narrow()) {
      <button type="button" [class]="cx('toggle')" [pBind]="ptm('toggle')" [attr.aria-label]="folded() ? t.expand : t.collapse" [attr.title]="folded() ? t.expand : t.collapse" (click)="fold()">
        <i [class]="folded() ? 'pi pi-angle-double-right' : 'pi pi-angle-double-left'" aria-hidden="true"></i>
      </button>
    }
  `,
  providers: [NavRailStyle, { provide: NAV_RAIL_INSTANCE, useExisting: OxNavRail }, { provide: PARENT_INSTANCE, useExisting: OxNavRail }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxNavRail extends BaseComponent<NavRailPassThrough> {
  componentName = 'OxNavRail';
  $pcOxNavRail: OxNavRail | undefined = inject(NAV_RAIL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(NavRailStyle);

  /** The name of the list of links for screen readers (already translated). */
  readonly label = input<string | null>(null);
  /** Icons only; two-way. Inside `ox-app-shell` the frame's `collapsed` counts instead. */
  readonly collapsed = model(false);
  /** Offers the button that folds it to icons. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** A drawer over the page instead of a column beside it; by default a phone's. */
  readonly drawerMode = input<boolean | null>(null);
  /** The drawer is open; two-way. Inside `ox-app-shell` the frame's `navOpen` counts instead. */
  readonly open = model(false);

  private readonly shell = inject(APP_SHELL, { optional: true });
  private readonly screen = injectScreen();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly afterFrame = afterFrame();
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  /** Whether it is a drawer over the page. */
  readonly drawer = computed(() => this.drawerMode() ?? this.screen.phone());
  protected readonly narrow = this.screen.narrow;
  protected readonly folded: Signal<boolean> = computed(() => (this.shell ?? this).collapsed());
  protected readonly shown = computed(() => (this.shell ? this.shell.navOpen() : this.open()));
  /** Whether only the icons show. */
  readonly compact = computed(() => !this.drawer() && (this.folded() || this.narrow()));

  constructor() {
    super();
    effect(() => {
      if (!this.drawer() || !this.shown()) return;
      untracked(() => this.afterFrame(() => this.focusCurrent()));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Closes the drawer (a link was chosen). */
  close(): void {
    (this.shell ? this.shell.navOpen : this.open).set(false);
  }

  /** Puts the focus on the current link, or the first one. */
  focusCurrent(): void {
    const list = this.host.querySelector('.ox-nav-rail-list');
    (list?.querySelector<HTMLElement>('[aria-current]') ?? list?.querySelector<HTMLElement>('a, button'))?.focus();
  }

  protected fold(): void {
    (this.shell ?? this).collapsed.update((folded) => !folded);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[NAV_RAIL_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}

/**
 * A link or button of the rail, on an element of your own, so it takes any router's link. The name
 * stays readable for screen readers while only icons show. Content of your own goes after the name
 * (give a count the class `ox-nav-item-badge`); an icon of your own has the attribute `oxNavItemIcon`.
 *
 * ```html
 * <a oxNavItem icon="pi pi-inbox" label="Mail" [badge]="12" badgeLabel="12 unread" routerLink="/mail" [active]="true"></a>
 * ```
 */
@Component({
  selector: 'a[oxNavItem], button[oxNavItem]',
  imports: [Bind],
  template: `
    @if (icon(); as name) {
      <i [class]="cx('itemIcon') + ' ' + name" [pBind]="ptm('itemIcon')" aria-hidden="true"></i>
    }
    <ng-content select="[oxNavItemIcon]" />
    <span [class]="cx('itemLabel')" [pBind]="ptm('itemLabel')">{{ label() }}</span>
    @if (hasBadge()) {
      <span [class]="cx('itemBadge')" [pBind]="ptm('itemBadge')" [attr.aria-hidden]="badgeLabel() ? 'true' : null">{{ badge() }}</span>
      @if (badgeLabel(); as spoken) {
        <span [class]="cx('itemSpoken')">{{ spoken }}</span>
      }
    }
    <ng-content />
  `,
  providers: [NavRailStyle, { provide: NAV_ITEM_INSTANCE, useExisting: OxNavItem }, { provide: PARENT_INSTANCE, useExisting: OxNavItem }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('item')", '[attr.aria-current]': "active() ? 'page' : null", '[attr.title]': 'rail?.compact() ? label() : null', '(click)': 'rail?.close()' },
  hostDirectives: [Bind],
})
export class OxNavItem extends BaseComponent<NavItemPassThrough> {
  componentName = 'OxNavItem';
  $pcOxNavItem: OxNavItem | undefined = inject(NAV_ITEM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(NavRailStyle);

  /** The name, already translated. */
  readonly label = input.required<string>();
  /** The icon's classes (`pi pi-inbox`). */
  readonly icon = input<string | null>(null);
  /** It is the page on screen. */
  readonly active = input(false, { transform: booleanAttribute });
  /** A count or a short word at its end; `0` and empty show nothing. */
  readonly badge = input<string | number | null>(null);
  /** What the badge means, spoken in its place ("12 unread"). */
  readonly badgeLabel = input<string | null>(null);

  protected readonly rail = inject(NAV_RAIL_INSTANCE, { optional: true });
  protected readonly hasBadge = computed(() => !!this.badge() && this.badge() !== '0');

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'item']));
  }
}

/** Everything of `ox-nav-rail`, for a standalone component's `imports`. */
export const OX_NAV_RAIL_IMPORTS = [OxNavRail, OxNavRailBrand, OxNavRailFoot, OxNavItem] as const;
