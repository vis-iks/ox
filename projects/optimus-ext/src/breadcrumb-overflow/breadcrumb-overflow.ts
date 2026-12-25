import { ChangeDetectorRef, ComponentRef, DestroyRef, Directive, ElementRef, InjectionToken, ViewContainerRef, afterEveryRender, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { MenuItem } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Breadcrumb } from '@openng/optimus-ui/breadcrumb';
import { Menu } from '@openng/optimus-ui/menu';
import { map } from 'rxjs';
import { BreadcrumbOverflowStyle } from './breadcrumb-overflow-style';

/**
 * The two spoken texts, as keys of Optimus's `translation.aria` (set them with `Optimus.setTranslation`):
 * the name of the *...* button (`{count}` is how many levels it holds) and of the list it opens.
 */
export const BREADCRUMB_OVERFLOW_TRANSLATION_KEYS = { more: 'oxBreadcrumbOverflowMore', hidden: 'oxBreadcrumbOverflowHidden' } as const;

const DEFAULT_TEXTS = { more: '{count} more levels', hidden: 'Hidden levels' };

const BREADCRUMB_OVERFLOW_INSTANCE = new InjectionToken<OxBreadcrumbOverflow>('BREADCRUMB_OVERFLOW_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Folds a long trail of a `p-breadcrumb`: when it has more levels than `oxOverflowMax`, or does not
 * fit its width, the middle levels become a *...* item that opens them as a list of links. The first
 * and the last level always show; the last is the current page (no link, `aria-current="page"`).
 * Give the whole trail to `oxOverflow` instead of `model`; the directive sets `model` to what shows.
 *
 * ```html
 * <p-breadcrumb [oxOverflow]="trail" [oxOverflowMax]="4" />
 * ```
 */
@Directive({
  selector: 'p-breadcrumb[oxOverflow]',
  exportAs: 'oxBreadcrumbOverflow',
  providers: [BreadcrumbOverflowStyle, { provide: BREADCRUMB_OVERFLOW_INSTANCE, useExisting: OxBreadcrumbOverflow }, { provide: PARENT_INSTANCE, useExisting: OxBreadcrumbOverflow }],
  host: { '[class]': "cx('root')" },
})
export class OxBreadcrumbOverflow extends BaseComponent {
  componentName = 'OxBreadcrumbOverflow';
  _componentStyle = inject(BreadcrumbOverflowStyle);
  /** The Optimus breadcrumb this decorates; only its `model` is set. */
  readonly breadcrumb = inject(Breadcrumb, { self: true });

  /** The whole trail, first level to current page. */
  readonly oxOverflow = input<readonly MenuItem[]>([]);
  /** At most this many levels before the middle folds (the *...* counts as one). */
  readonly oxOverflowMax = input(4);
  /** The name of the *...* button with `{count}`, already translated; `null` takes Optimus's `translation.aria`. */
  readonly oxOverflowMoreLabel = input<string | null>(null);
  /** The name of the list it opens, already translated; `null` takes Optimus's `translation.aria`. */
  readonly oxOverflowHiddenLabel = input<string | null>(null);

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly container = inject(ViewContainerRef);
  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), { initialValue: this.ariaTexts() });

  /** How many levels fit the width, lowered while the trail overflows. */
  private readonly fit = signal(Number.POSITIVE_INFINITY);
  private readonly budget = computed(() => Math.max(2, Math.min(this.oxOverflowMax(), this.fit())));
  private readonly expanded = signal(false);
  private readonly menu = signal<ComponentRef<Menu> | null>(null);
  private readonly frame = signal(0);

  /** The folded middle levels (empty when everything fits). */
  readonly hidden = computed<readonly MenuItem[]>(() => {
    const items = this.oxOverflow();
    const budget = this.budget();
    if (items.length <= budget) return [];
    // first + the folded item + the last (budget - 2) levels
    return items.slice(1, items.length - Math.max(1, budget - 2));
  });

  private readonly moreLabel = computed(() => fill(this.oxOverflowMoreLabel() ?? this.aria().more, { count: this.hidden().length }));

  /** What the breadcrumb shows. */
  private readonly shown = computed<readonly MenuItem[]>(() => {
    const items = this.current(this.oxOverflow());
    const hidden = this.hidden();
    if (hidden.length === 0) return items;
    const more: MenuItem = {
      label: '…',
      title: this.moreLabel(),
      styleClass: 'ox-breadcrumb-overflow-more',
      command: ({ originalEvent }) => originalEvent && this.toggle(originalEvent),
    };
    return [items[0], more, ...items.slice(1 + hidden.length)];
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const shown = this.shown();
      untracked(() => {
        this.breadcrumb.model = [...shown];
        this.cdr.markForCheck();
        this.breadcrumb.cd.markForCheck();
      });
    });
    // A new trail starts from the full width again.
    effect(() => {
      this.oxOverflow();
      this.oxOverflowMax();
      untracked(() => this.remeasure());
    });
    effect(() => {
      const hidden = this.hidden();
      const label = this.oxOverflowHiddenLabel() ?? this.aria().hidden;
      const menu = this.menu();
      if (!menu) return;
      menu.setInput('model', hidden);
      menu.setInput('ariaLabel', label);
    });
    afterEveryRender(() => this.patchMoreButton());
    if (typeof ResizeObserver !== 'undefined') {
      let width = this.host.clientWidth;
      const observer = new ResizeObserver(() => {
        // Wider: try the full trail again; narrower: fold until it fits.
        if (this.host.clientWidth > width) this.fit.set(Number.POSITIVE_INFINITY);
        width = this.host.clientWidth;
        this.settle();
      });
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    }
    destroyRef.onDestroy(() => {
      if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.frame());
      this.menu()?.destroy();
    });
  }

  /**
   * The last level is the page you are on, so it stops being a link: Breadcrumb marks only a level
   * without a link `aria-current`, and a page does not need a link to itself in the tab order.
   */
  private current(items: readonly MenuItem[]): readonly MenuItem[] {
    if (items.length === 0) return items;
    return [...items.slice(0, -1), { ...items[items.length - 1], routerLink: undefined, url: undefined, tabindex: '-1' }];
  }

  private remeasure(): void {
    this.fit.set(Number.POSITIVE_INFINITY);
    this.settle();
  }

  /** After the next paint, fold one more level while the trail overflows. */
  private settle(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    cancelAnimationFrame(this.frame());
    this.frame.set(requestAnimationFrame(() => {
      const list = this.host.querySelector<HTMLElement>('.p-breadcrumb-list');
      if (list && list.scrollWidth > list.clientWidth + 1 && this.budget() > 2) {
        this.fit.set(this.budget() - 1);
        this.settle();
      }
    }));
  }

  private toggle(event: Event): void {
    let menu = this.menu();
    if (!menu) {
      menu = this.container.createComponent(Menu);
      this.menu.set(menu);
      menu.setInput('popup', true);
      menu.setInput('appendTo', 'body');
      menu.setInput('model', this.hidden());
      menu.setInput('ariaLabel', this.oxOverflowHiddenLabel() ?? this.aria().hidden);
      menu.instance.onShow.subscribe(() => this.setExpanded(true));
      menu.instance.onHide.subscribe(() => this.setExpanded(false));
      menu.changeDetectorRef.detectChanges();
    }
    menu.instance.toggle(event);
  }

  private setExpanded(value: boolean): void {
    this.expanded.set(value);
    this.patchMoreButton();
  }

  /** Optimus's item link has no slot for ARIA attributes, so the button's are set on the element. */
  private patchMoreButton(): void {
    const link = this.host.querySelector<HTMLElement>('.ox-breadcrumb-overflow-more .p-breadcrumb-item-link');
    if (!link) return;
    link.setAttribute('role', 'button');
    link.setAttribute('aria-label', this.moreLabel());
    link.setAttribute('aria-haspopup', 'menu');
    link.setAttribute('aria-expanded', String(this.expanded()));
    link.removeAttribute('title');
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      more: aria[BREADCRUMB_OVERFLOW_TRANSLATION_KEYS.more] ?? DEFAULT_TEXTS.more,
      hidden: aria[BREADCRUMB_OVERFLOW_TRANSLATION_KEYS.hidden] ?? DEFAULT_TEXTS.hidden,
    };
  }
}

/**
 * `Breadcrumb` with `oxOverflow`, for a standalone component's `imports`. Needed only here: it lets a
 * file that must not import Optimus itself (the app kit's rule) use the directive.
 */
export const OX_BREADCRUMB_OVERFLOW_IMPORTS = [Breadcrumb, OxBreadcrumbOverflow] as const;
