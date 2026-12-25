import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { APP_SHELL, afterFrame, injectScreen } from 'optimus-ext/app-shell';
import { map } from 'rxjs';
import { type BarRows, ONE_ROW, edgeFades, nextRows, scrollToShow } from './app-bar-model';
import { AppBarStyle } from './app-bar-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AppBarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  menu?: Record<string, unknown>;
  page?: Record<string, unknown>;
  end?: Record<string, unknown>;
}
/** The elements of an `oxAppBarButton`, through `pt`. */
export interface AppBarButtonPassThrough {
  host?: Record<string, unknown>;
  button?: Record<string, unknown>;
  buttonBadge?: Record<string, unknown>;
}

/** The spoken texts of `ox-app-bar`, keys of Optimus's `translation.aria`. */
export const APP_BAR_TRANSLATION_KEYS = { openMenu: 'oxAppBarOpenMenu', closeMenu: 'oxAppBarCloseMenu' } as const;
type TextKey = keyof typeof APP_BAR_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { openMenu: 'Open menu', closeMenu: 'Close menu' };

/** The page's name in the bar: an icon (`pi`), a heading, and what may go first on a phone (class `ox-app-bar-extra`: a count, a tag). */
@Directive({ selector: '[oxAppBarTitle]', host: { class: 'ox-app-bar-title' } })
export class OxAppBarTitle {}

/** The page's tabs: plain links inside, the current one with `aria-current="page"` or the class `active`. They scroll, or take a row of their own, when they do not fit. */
@Directive({ selector: '[oxAppBarTabs]', host: { class: 'ox-app-bar-tabs' } })
export class OxAppBarTabs {}

/** The app's own parts, before the page's tabs: links set apart by a line. A phone hides them; give it a button with `oxAppBarSectionsMenu`. */
@Directive({ selector: '[oxAppBarSections]', host: { class: 'ox-app-bar-tabs ox-app-bar-sections' } })
export class OxAppBarSections {}

/** What stands in for `oxAppBarSections` on a phone: one button with the current part's name that opens the others. */
@Directive({ selector: '[oxAppBarSectionsMenu]', host: { class: 'ox-app-bar-sections-menu' } })
export class OxAppBarSectionsMenu {}

/** The page's buttons, at the end of its part of the bar; on a phone only their icons show. */
@Directive({ selector: '[oxAppBarActions]', host: { class: 'ox-app-bar-actions', '[class.ox-app-bar-actions-dense]': 'dense()' } })
export class OxAppBarActions {
  /** Many buttons (an editor): their icons alone on anything but a very wide window. */
  readonly dense = input(false, { transform: booleanAttribute });
}

/** A short note in the actions (a clock, a source): the first to go when the window gets smaller. */
@Directive({ selector: '[oxAppBarNote]', host: { class: 'ox-app-bar-note' } })
export class OxAppBarNote {}

/** Marks what stays at the bar's end whatever the page: search, notifications, the account menu. */
@Directive({ selector: '[oxAppBarEnd]' })
export class OxAppBarEnd {}

const APP_BAR_INSTANCE = new InjectionToken<OxAppBar>('APP_BAR_INSTANCE');
const APP_BAR_BUTTON_INSTANCE = new InjectionToken<OxAppBarButton>('APP_BAR_BUTTON_INSTANCE');

/**
 * The bar on top of an application: the page's name, tabs and buttons, and at its end what is always
 * there. Tabs are never cut off: when they do not fit on one row, at any width and in any language,
 * they move to a second one; on a phone they scroll first, the current one in view. Inside
 * `ox-app-shell` a phone's bar has the button that opens the app drawer.
 *
 * ```html
 * <ox-app-bar>
 *   <div oxAppBarTitle><i class="pi pi-inbox"></i><h1>Mail</h1></div>
 *   <nav oxAppBarTabs aria-label="Views"><a routerLink="inbox" routerLinkActive="active">Inbox</a>…</nav>
 *   <div oxAppBarActions><p-button icon="pi pi-pencil" label="Write" size="small" /></div>
 *   <button oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="3" aria-label="Notifications"></button>
 * </ox-app-bar>
 * ```
 */
@Component({
  selector: 'ox-app-bar',
  imports: [Bind],
  template: `
    @let t = texts();
    @if (menuShown()) {
      <button #menuButton type="button" [class]="cx('menu')" [pBind]="ptm('menu')" [attr.aria-expanded]="menuOpen()" [attr.aria-label]="menuOpen() ? t.closeMenu : t.openMenu" (click)="toggleMenu()">
        <i class="pi pi-bars" aria-hidden="true"></i>
      </button>
    }
    <div [class]="cx('page')" [pBind]="ptm('page')"><ng-content /></div>
    <div [class]="cx('end')" [pBind]="ptm('end')"><ng-content select="[oxAppBarEnd]" /></div>
  `,
  providers: [AppBarStyle, { provide: APP_BAR_INSTANCE, useExisting: OxAppBar }, { provide: PARENT_INSTANCE, useExisting: OxAppBar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'banner' },
  hostDirectives: [Bind],
})
export class OxAppBar extends BaseComponent<AppBarPassThrough> {
  componentName = 'OxAppBar';
  $pcOxAppBar: OxAppBar | undefined = inject(APP_BAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AppBarStyle);

  /** Shows the menu button; by default on a phone inside `ox-app-shell`. */
  readonly menuButton = input<boolean | null>(null);
  /** `true` or `false` for a phone's bar whatever the screen. */
  readonly phone = input<boolean | null>(null);

  /** The menu button was pressed (inside `ox-app-shell` it opened or closed the drawer too). */
  readonly onMenu = output<void>();

  private readonly shell = inject(APP_SHELL, { optional: true });
  private readonly screen = injectScreen();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly frame = afterFrame();
  private readonly focusFrame = afterFrame();
  private readonly menuElement = viewChild<ElementRef<HTMLElement>>('menuButton');
  private readonly rows = signal<BarRows>(ONE_ROW);
  private readonly strips = signal<readonly HTMLElement[]>([]);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly onPhone = computed(() => this.phone() ?? this.screen.phone());
  /** The tabs have a row of their own: always in a narrow window, elsewhere and on a phone when they do not fit. */
  readonly twoRows = computed(() => this.rows().stacked || (this.screen.narrow() && !this.onPhone()));
  protected readonly menuShown = computed(() => this.menuButton() ?? (!!this.shell && this.onPhone()));
  protected readonly menuOpen = computed(() => this.shell?.navOpen() ?? false);

  constructor() {
    super();
    // Another language: the same tabs, other widths.
    const texts = this.config.translationObserver.subscribe(() => this.recheck());
    let wasOpen = false;
    effect(() => {
      const open = this.menuOpen();
      if (wasOpen && !open) untracked(() => this.focusFrame(() => this.returnFocus()));
      wasOpen = open;
    });
    inject(DestroyRef).onDestroy(() => texts.unsubscribe());
    this.watch();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Measures again from one row, for a change of the bar it cannot see by itself. */
  recheck(): void {
    this.rows.set(ONE_ROW);
    this.frame(() => this.measure());
  }

  protected toggleMenu(): void {
    this.shell?.navOpen.update((open) => !open);
    this.onMenu.emit();
  }

  /** The drawer closed without a choice elsewhere: the focus goes back to the button that opened it. */
  private returnFocus(): void {
    const active = document.activeElement;
    if (!active || active === document.body || active.closest('.ox-nav-rail')) this.menuElement()?.nativeElement.focus();
  }

  private watch(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const measure = (): void => this.frame(() => this.measure());
    const resize = new ResizeObserver(measure);
    resize.observe(this.host);
    // Tabs that come with another page, and labels and counts that arrive later; a class that changes is the current tab's.
    const content = new MutationObserver(measure);
    content.observe(this.host, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-current'] });
    const scroll = (event: Event): void => {
      if (event.target instanceof HTMLElement && this.strips().includes(event.target)) this.fade(event.target);
    };
    this.host.addEventListener('scroll', scroll, { capture: true, passive: true });
    inject(DestroyRef).onDestroy(() => {
      resize.disconnect();
      content.disconnect();
      this.host.removeEventListener('scroll', scroll, { capture: true });
    });
  }

  private measure(): void {
    const strips = Array.from(this.host.querySelectorAll<HTMLElement>('.ox-app-bar-tabs'));
    const changed = strips.length !== this.strips().length || strips.some((strip, i) => strip !== this.strips()[i]);
    this.strips.set(strips);
    if (changed && this.rows().stacked) return this.recheck();
    const short = Math.max(0, ...strips.map((strip) => strip.scrollWidth - strip.clientWidth));
    const next = strips.length ? nextRows(this.rows(), short, window.innerWidth) : ONE_ROW;
    if (next !== this.rows()) {
      this.rows.set(next);
      this.frame(() => this.measure());
      return;
    }
    for (const strip of strips) this.reveal(strip);
  }

  private reveal(strip: HTMLElement): void {
    const active = strip.querySelector<HTMLElement>('a.active, a[aria-current="page"]');
    if (active && strip.scrollWidth > strip.clientWidth) {
      const left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
      const to = scrollToShow({ left, right: left + active.offsetWidth }, strip);
      if (to !== strip.scrollLeft) strip.scrollLeft = to;
    }
    this.fade(strip);
  }

  /** The edge of a row of tabs fades only while more is hidden past it, so a cut tab reads as "scroll for more". */
  private fade(strip: HTMLElement): void {
    const { start, end } = edgeFades(strip.scrollLeft, strip.clientWidth, strip.scrollWidth);
    const scrolls = start > 0 || end > 0;
    if (strip.classList.contains('ox-app-bar-scrolls') !== scrolls) strip.classList.toggle('ox-app-bar-scrolls', scrolls);
    strip.style.setProperty('--ox-fade-start', `${start}px`);
    strip.style.setProperty('--ox-fade-end', `${end}px`);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[APP_BAR_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}

/**
 * A round icon button for the bar's end, with a count on its shoulder, on a button or link of your
 * own. Name it with `aria-label`, the count included.
 *
 * ```html
 * <button oxAppBarButton icon="pi pi-bell" [badge]="unread()" aria-label="Notifications, 3 unread"></button>
 * ```
 */
@Component({
  selector: 'a[oxAppBarButton], button[oxAppBarButton]',
  imports: [Bind],
  template: `
    @if (icon(); as name) {
      <i [class]="name" aria-hidden="true"></i>
    }
    <ng-content />
    @if (hasBadge()) {
      <span [class]="cx('buttonBadge')" [pBind]="ptm('buttonBadge')" aria-hidden="true">{{ badge() }}</span>
    }
  `,
  providers: [AppBarStyle, { provide: APP_BAR_BUTTON_INSTANCE, useExisting: OxAppBarButton }, { provide: PARENT_INSTANCE, useExisting: OxAppBarButton }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('button')" },
  hostDirectives: [Bind],
})
export class OxAppBarButton extends BaseComponent<AppBarButtonPassThrough> {
  componentName = 'OxAppBarButton';
  $pcOxAppBarButton: OxAppBarButton | undefined = inject(APP_BAR_BUTTON_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AppBarStyle);

  /** The icon's classes (`pi pi-bell`); content of your own goes beside it. */
  readonly icon = input<string | null>(null);
  /** A count on its shoulder; `0` and empty show nothing. */
  readonly badge = input<string | number | null>(null);
  /** What it opens is open. */
  readonly active = input(false, { transform: booleanAttribute });

  protected readonly hasBadge = computed(() => !!this.badge() && this.badge() !== '0');

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'button']));
  }
}

/** Everything of `ox-app-bar`, for a standalone component's `imports`. */
export const OX_APP_BAR_IMPORTS = [OxAppBar, OxAppBarTitle, OxAppBarTabs, OxAppBarSections, OxAppBarSectionsMenu, OxAppBarActions, OxAppBarNote, OxAppBarEnd, OxAppBarButton] as const;
