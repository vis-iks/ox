import { ChangeDetectionStrategy, Component, Directive, InjectionToken, ViewEncapsulation, inject, input, model } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { APP_SHELL, APP_SHELL_NARROW_QUERY, APP_SHELL_PHONE_QUERY, type AppShellChrome, type AppShellContent, type AppShellState, mediaMatches } from './app-shell-model';
import { AppShellStyle } from './app-shell-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AppShellPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  backdrop?: Record<string, unknown>;
  body?: Record<string, unknown>;
  content?: Record<string, unknown>;
}

/** Marks the app drawer of the frame, an `ox-nav-rail` or a column of your own: `<ox-nav-rail oxAppShellNav>`. */
@Directive({ selector: '[oxAppShellNav]', host: { oxAppShellNav: '' } })
export class OxAppShellNav {}

/** Marks the frame's top bar, an `ox-app-bar` or a header of your own: `<ox-app-bar oxAppShellBar>`. */
@Directive({ selector: '[oxAppShellBar]', host: { oxAppShellBar: '' } })
export class OxAppShellBar {}

const APP_SHELL_INSTANCE = new InjectionToken<OxAppShell>('APP_SHELL_INSTANCE');

/**
 * The frame of an application: an app drawer at the side, a bar on top and the page under it. The
 * drawer folds to icons, and on a phone slides over the page, with a backdrop; Escape closes it and
 * the page under it cannot be reached meanwhile. `chrome` fades the frame out while someone writes
 * (`quiet`) or takes it away (`none`, a presentation); `content` is a reading column, the full width,
 * or every pixel under the bar (`bleed`, a map).
 *
 * It knows no router, user or storage: `collapsed` and `navOpen` are two-way, the page keeps them.
 * The parts inside find the frame by injection (`APP_SHELL`), and work without one. In a box instead
 * of the window, set the CSS variable `--ox-app-height` on it.
 *
 * ```html
 * <ox-app-shell [(collapsed)]="collapsed" content="wide">
 *   <ox-nav-rail oxAppShellNav label="Apps">…<a oxNavItem icon="pi pi-inbox" label="Mail" routerLink="/mail"></a></ox-nav-rail>
 *   <ox-app-bar oxAppShellBar>…</ox-app-bar>
 *   <router-outlet />
 * </ox-app-shell>
 * ```
 */
@Component({
  selector: 'ox-app-shell',
  imports: [Bind],
  template: `
    <ng-content select="[oxAppShellNav]" />
    @if (phone() && navOpen() && chrome() !== 'none') {
      <div [class]="cx('backdrop')" [pBind]="ptm('backdrop')" aria-hidden="true" (click)="navOpen.set(false)"></div>
    }
    <div [class]="cx('body')" [pBind]="ptm('body')" [attr.inert]="phone() && navOpen() ? '' : null">
      <ng-content select="[oxAppShellBar]" />
      <main [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></main>
    </div>
  `,
  providers: [
    AppShellStyle,
    { provide: APP_SHELL, useExisting: OxAppShell },
    { provide: APP_SHELL_INSTANCE, useExisting: OxAppShell },
    { provide: PARENT_INSTANCE, useExisting: OxAppShell },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(document:keydown.escape)': 'onEscape($event)' },
  hostDirectives: [Bind],
})
export class OxAppShell extends BaseComponent<AppShellPassThrough> implements AppShellState {
  componentName = 'OxAppShell';
  $pcOxAppShell: OxAppShell | undefined = inject(APP_SHELL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AppShellStyle);

  /** The app drawer shows icons only; two-way. A phone ignores it. */
  readonly collapsed = model(false);
  /** A phone's app drawer is open over the page; two-way. */
  readonly navOpen = model(false);
  /** The whole frame (`full`), faded out while someone writes (`quiet`), or the page alone (`none`). */
  readonly chrome = input<AppShellChrome>('full');
  /** The page is a reading column, `wide`, or fills every pixel under the bar without scrolling (`bleed`). */
  readonly content = input<AppShellContent>('column');
  /** The media query that makes it a phone. */
  readonly phoneQuery = input(APP_SHELL_PHONE_QUERY);
  /** The media query under which the drawer shows icons only and the bar's tabs take a second row. */
  readonly narrowQuery = input(APP_SHELL_NARROW_QUERY);

  /** Whether the layout is the phone's. */
  readonly phone = mediaMatches(this.phoneQuery, APP_SHELL_PHONE_QUERY);
  /** Whether the window is narrow (a phone is too). */
  readonly narrow = mediaMatches(this.narrowQuery, APP_SHELL_NARROW_QUERY);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected onEscape(event: Event): void {
    if (event.defaultPrevented || !this.phone() || !this.navOpen()) return;
    event.preventDefault();
    this.navOpen.set(false);
  }
}

/** Everything of `ox-app-shell`, for a standalone component's `imports`. */
export const OX_APP_SHELL_IMPORTS = [OxAppShell, OxAppShellNav, OxAppShellBar] as const;
