import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { afterFrame, injectScreen } from 'optimus-ext/app-shell';
import { map } from 'rxjs';
import { AccountMenuStyle } from './account-menu-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AccountMenuPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  name?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  head?: Record<string, unknown>;
  detail?: Record<string, unknown>;
}
/** The elements of an `oxAccountMenuItem`, through `pt`. */
export interface AccountMenuItemPassThrough {
  host?: Record<string, unknown>;
  item?: Record<string, unknown>;
  itemLabel?: Record<string, unknown>;
  itemValue?: Record<string, unknown>;
  itemMore?: Record<string, unknown>;
}

/** The spoken text of `ox-account-menu`, a key of Optimus's `translation.aria`; `{name}` is filled in. */
export const ACCOUNT_MENU_TRANSLATION_KEYS = { label: 'oxAccountMenuLabel' } as const;
const DEFAULT_LABEL = 'Account menu of {name}';

/** What the button's and the head's templates draw from. */
export interface AccountMenuView {
  readonly name: string;
  readonly detail: string | null;
  readonly open: boolean;
  /** Only room for an icon (a phone). */
  readonly small: boolean;
}
export interface AccountMenuContext {
  readonly $implicit: AccountMenuView;
}

/** Draws what is in the button (a picture, initials) in place of the name and the icon. The button, its name and keys stay the menu's. */
@Directive({ selector: 'ng-template[oxAccountMenuButton]' })
export class OxAccountMenuButton {
  readonly template = inject<TemplateRef<AccountMenuContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxAccountMenuButton, context: unknown): context is AccountMenuContext {
    void context;
    return true;
  }
}

/** Draws the menu's head in place of the name and the line under it. */
@Directive({ selector: 'ng-template[oxAccountMenuHead]' })
export class OxAccountMenuHead {
  readonly template = inject<TemplateRef<AccountMenuContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxAccountMenuHead, context: unknown): context is AccountMenuContext {
    void context;
    return true;
  }
}

/** Rows that belong together, set off by a line. */
@Directive({ selector: '[oxAccountMenuGroup]', host: { class: 'ox-account-menu-group', role: 'group' } })
export class OxAccountMenuGroup {}

/** A row that holds a control (a language select) instead of being one; using it leaves the menu open. */
@Directive({ selector: '[oxAccountMenuRow]', host: { class: 'ox-account-menu-row', role: 'none' } })
export class OxAccountMenuRow {}

const ACCOUNT_MENU_INSTANCE = new InjectionToken<OxAccountMenu>('ACCOUNT_MENU_INSTANCE');
const ACCOUNT_MENU_ITEM_INSTANCE = new InjectionToken<OxAccountMenuItem>('ACCOUNT_MENU_ITEM_INSTANCE');

/**
 * The menu at the top right: a button with who is signed in, and under it the account's rows
 * (appearance, language, sign out) as you write them. The arrow keys, Home and End walk the rows,
 * Escape and a click elsewhere close it, and choosing a row does. Rows that load something go in
 * your own `@defer (when open())`, with `[(open)]` bound.
 *
 * ```html
 * <ox-account-menu name="Robin de Vries" detail="robin · Editor">
 *   <button type="button" oxAccountMenuItem icon="pi pi-moon" label="Appearance" value="Dark" opens="dialog" (click)="appearance()"></button>
 *   <div oxAccountMenuGroup><button type="button" oxAccountMenuItem icon="pi pi-sign-out" label="Sign out" (click)="signOut()"></button></div>
 * </ox-account-menu>
 * ```
 */
@Component({
  selector: 'ox-account-menu',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <button #button type="button" [class]="cx('button')" [pBind]="ptm('button')" aria-haspopup="menu" [attr.aria-expanded]="open()" [attr.aria-label]="spoken()" (click)="toggle($event)" (keydown.arrowDown)="$event.preventDefault(); show(true)">
      @if (ownButton(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" />
      } @else {
        <span [class]="cx('name')" [pBind]="ptm('name')">{{ name() }}</span>
        <i [class]="cx('icon') + ' ' + icon()" [pBind]="ptm('icon')" aria-hidden="true"></i>
      }
    </button>
    @if (open()) {
      <div #panel [class]="cx('panel')" [pBind]="ptm('panel')" role="menu" tabindex="-1" [attr.aria-label]="spoken()" (keydown)="onKey($event)" (click)="onChoose($event)">
        @if (ownHead(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" />
        } @else {
          <div [class]="cx('head')" [pBind]="ptm('head')" role="none">
            <strong>{{ name() }}</strong>
            @if (detail(); as line) {
              <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ line }}</span>
            }
          </div>
        }
        <ng-content />
      </div>
    }
  `,
  providers: [AccountMenuStyle, { provide: ACCOUNT_MENU_INSTANCE, useExisting: OxAccountMenu }, { provide: PARENT_INSTANCE, useExisting: OxAccountMenu }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(document:click)': 'onOutside($event)', '(document:keydown.escape)': 'onEscape($event)' },
  hostDirectives: [Bind],
})
export class OxAccountMenu extends BaseComponent<AccountMenuPassThrough> {
  componentName = 'OxAccountMenu';
  $pcOxAccountMenu: OxAccountMenu | undefined = inject(ACCOUNT_MENU_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AccountMenuStyle);

  /** Who is signed in. */
  readonly name = input('');
  /** The line under the name in the menu (a username, a role), already translated. */
  readonly detail = input<string | null>(null);
  /** The button's icon, classes. */
  readonly icon = input('pi pi-cog');
  /** The menu is open; two-way. */
  readonly open = model(false);
  /** The button's and the menu's spoken name (already translated). */
  readonly label = input<string | null>(null);
  /** Only the icon in the button; by default on a phone. */
  readonly iconOnly = input<boolean | null>(null);
  /** `oxAccountMenuButton` as an input, for a wrapper that passes its own content on. */
  readonly buttonTemplate = input<TemplateRef<AccountMenuContext> | null>(null);
  /** `oxAccountMenuHead` as an input. */
  readonly headTemplate = input<TemplateRef<AccountMenuContext> | null>(null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly screen = injectScreen();
  private readonly afterFrame = afterFrame();
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('button');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly buttonSlot = contentChild(OxAccountMenuButton);
  private readonly headSlot = contentChild(OxAccountMenuHead);
  protected readonly ownButton = computed(() => this.buttonTemplate() ?? this.buttonSlot()?.template ?? null);
  protected readonly ownHead = computed(() => this.headTemplate() ?? this.headSlot()?.template ?? null);
  private readonly defaultLabel = toSignal(this.config.translationObserver.pipe(map(() => this.readLabel())), { initialValue: this.readLabel() });
  protected readonly spoken = computed(() => this.label() ?? this.defaultLabel().replace('{name}', this.name()));
  /** Whether the button shows only its icon. */
  readonly small = computed(() => this.iconOnly() ?? this.screen.phone());
  protected readonly view = computed<AccountMenuView>(() => ({ name: this.name(), detail: this.detail(), open: this.open(), small: this.small() }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Opens it; with `focus` the first row gets the focus. */
  show(focus = false): void {
    this.open.set(true);
    if (focus) this.afterFrame(() => this.items()[0]?.focus());
  }

  /** Closes it; with `focus` the focus goes back to the button. */
  hide(focus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (focus) this.button().nativeElement.focus();
  }

  protected toggle(event: MouseEvent): void {
    // A click without a pointer (Enter, Space) starts at the first row.
    if (this.open()) this.hide();
    else this.show(event.detail === 0);
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Tab') return this.hide();
    const items = this.items();
    const at = items.indexOf(document.activeElement as HTMLElement);
    // A control inside a row keeps its own arrow keys.
    if (at < 0 && event.target instanceof Element && event.target.closest('.ox-account-menu-row')) return;
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? items.length - 1 : at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (to === undefined || !items.length) return;
    event.preventDefault();
    items[(to + items.length) % items.length].focus();
  }

  protected onChoose(event: Event): void {
    if (event.target instanceof Element && event.target.closest('[role="menuitem"]')) this.hide(event instanceof MouseEvent && event.detail === 0);
  }

  protected onOutside(event: Event): void {
    if (event.target instanceof Node && !event.composedPath().includes(this.host)) this.hide();
  }

  protected onEscape(event: Event): void {
    if (event.defaultPrevented || !this.open()) return;
    event.preventDefault();
    this.hide(true);
  }

  private items(): readonly HTMLElement[] {
    return Array.from(this.panel()?.nativeElement.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)') ?? []);
  }

  private readLabel(): string {
    const value = ((this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>)[ACCOUNT_MENU_TRANSLATION_KEYS.label];
    return typeof value === 'string' ? value : DEFAULT_LABEL;
  }
}

/**
 * A row of the menu, on a button or link of your own: an icon, a name, the setting's value at its end
 * and a mark when it opens something. Content of your own goes after the name.
 */
@Component({
  selector: 'a[oxAccountMenuItem], button[oxAccountMenuItem]',
  imports: [Bind],
  template: `
    @if (icon(); as name) {
      <i [class]="name" aria-hidden="true"></i>
    }
    <span [class]="cx('itemLabel')" [pBind]="ptm('itemLabel')">{{ label() }}</span>
    <ng-content />
    @if (value(); as text) {
      <span [class]="cx('itemValue')" [pBind]="ptm('itemValue')">{{ text }}</span>
    }
    @if (opens()) {
      <i [class]="cx('itemMore') + ' pi pi-chevron-right'" [pBind]="ptm('itemMore')" aria-hidden="true"></i>
    }
  `,
  providers: [AccountMenuStyle, { provide: ACCOUNT_MENU_ITEM_INSTANCE, useExisting: OxAccountMenuItem }, { provide: PARENT_INSTANCE, useExisting: OxAccountMenuItem }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('item')", role: 'menuitem', tabindex: '-1', '[attr.aria-haspopup]': 'opens()' },
  hostDirectives: [Bind],
})
export class OxAccountMenuItem extends BaseComponent<AccountMenuItemPassThrough> {
  componentName = 'OxAccountMenuItem';
  $pcOxAccountMenuItem: OxAccountMenuItem | undefined = inject(ACCOUNT_MENU_ITEM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AccountMenuStyle);

  /** The row's name, already translated. */
  readonly label = input.required<string>();
  /** The icon's classes (`pi pi-moon`). */
  readonly icon = input<string | null>(null);
  /** The setting's value now, at the row's end ("Dark"), already translated. */
  readonly value = input<string | null>(null);
  /** What the row opens, if anything: shows the chevron and says so to screen readers. */
  readonly opens = input<'dialog' | 'menu' | null>(null);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'item']));
  }
}

/** Everything of `ox-account-menu`, for a standalone component's `imports`. */
export const OX_ACCOUNT_MENU_IMPORTS = [OxAccountMenu, OxAccountMenuButton, OxAccountMenuHead, OxAccountMenuGroup, OxAccountMenuRow, OxAccountMenuItem] as const;
