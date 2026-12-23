import { Directive, inject, input } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { PageBarStyle } from './page-bar-style';

/**
 * The bar over a pane (a list, an open item, a card): its title, what goes with it and its small
 * controls, on an element of your own. It wraps when it does not fit. Nothing in it is required.
 *
 * ```html
 * <header oxPaneBar>
 *   <i oxBarIcon class="pi pi-truck" aria-hidden="true"></i>
 *   <h2 oxBarTitle>Suppliers</h2> <span oxBarCount>12</span>
 *   <div oxBarActions><p-button label="Add" size="small" /></div>
 * </header>
 * ```
 */
@Directive({ selector: '[oxPaneBar]', providers: [PageBarStyle], host: { '[class]': "cx('pane')" } })
export class OxPaneBar extends BaseComponent {
  componentName = 'OxPaneBar';
  _componentStyle = inject(PageBarStyle);
}

/** When the controls do not fit: one row that scrolls sideways (`scroll`), or as many rows as the controls need (`wrap`). */
export type PageToolbarNarrow = 'scroll' | 'wrap';

/**
 * The bar over a page's body: the search, filters and view switches of what is under it. One height
 * on every page. Where it does not fit it stays one row and scrolls sideways, the far edge fading while more
 * is hidden; `narrow="wrap"` shows every control at once instead.
 *
 * ```html
 * <div oxPageToolbar>
 *   <input oxBarSearch pInputText type="search" aria-label="Search" />
 *   <p-selectbutton [options]="periods" size="small" />
 *   <span oxBarSpacer></span>
 *   <p-select [options]="sorts" size="small" />
 * </div>
 * ```
 */
@Directive({ selector: '[oxPageToolbar]', providers: [PageBarStyle], host: { '[class]': "cx('toolbar')" } })
export class OxPageToolbar extends BaseComponent {
  componentName = 'OxPageToolbar';
  _componentStyle = inject(PageBarStyle);

  /** What it does when the controls do not fit. */
  readonly narrow = input<PageToolbarNarrow>('scroll');
}

/** The bar's title, on a heading of your own: one size whatever its level, one line. */
@Directive({ selector: '[oxBarTitle]', host: { class: 'ox-page-bar-title' } })
export class OxBarTitle {}

/** A quiet icon before the title. */
@Directive({ selector: '[oxBarIcon]', host: { class: 'ox-page-bar-icon' } })
export class OxBarIcon {}

/** How many there are, after the title. */
@Directive({ selector: '[oxBarCount]', host: { class: 'ox-page-bar-count' } })
export class OxBarCount {}

/** A few quiet words: a country, "live", when it was saved. */
@Directive({ selector: '[oxBarNote]', host: { class: 'ox-page-bar-note' } })
export class OxBarNote {}

/** Takes the room that is left, so what follows goes to the end. */
@Directive({ selector: '[oxBarSpacer]', host: { class: 'ox-page-bar-spacer' } })
export class OxBarSpacer {}

/** A group of buttons at the end of the bar, which stay together; it needs no spacer before it. */
@Directive({ selector: '[oxBarActions]', host: { class: 'ox-page-bar-actions' } })
export class OxBarActions {}

/** The search, first in the bar: one width on every page, and on a phone the room the row leaves it. */
@Directive({ selector: '[oxBarSearch]', host: { class: 'ox-page-bar-search' } })
export class OxBarSearch {}

/** A place something else fills (a table that puts its own controls in the page's bar); gone while empty. */
@Directive({ selector: '[oxBarSlot]', host: { class: 'ox-page-bar-slot' } })
export class OxBarSlot {}

/** Everything of `oxPaneBar` and `oxPageToolbar`, for a standalone component's `imports`. */
export const OX_PAGE_BAR_IMPORTS = [OxPaneBar, OxPageToolbar, OxBarTitle, OxBarIcon, OxBarCount, OxBarNote, OxBarSpacer, OxBarActions, OxBarSearch, OxBarSlot] as const;
