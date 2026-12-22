import { Directive, inject, input } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import { FloatingToolbarStyle } from './floating-toolbar-style';

/**
 * Where a floating toolbar sits inside its container: the edge (`top`, `bottom`) and, for a corner,
 * the end of that edge it is near (`-start`, `-end`, which follow the writing direction). `none` keeps
 * the toolbar's look and leaves placing it to the page.
 */
export type ToolbarFloatingPosition = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end' | 'none';

/**
 * Makes a `p-toolbar` float over a surface: a card with the overlay shadow, placed by `position`
 * inside the nearest positioned ancestor, and clear of it, so the surface stays clickable around the
 * toolbar. A `<span class="ox-floating-toolbar-separator"></span>` divides groups of controls.
 *
 * ```html
 * <p-toolbar oxFloating oxFloatingPosition="bottom" ariaLabelledBy="stage-title">…</p-toolbar>
 * ```
 */
@Directive({
  selector: 'p-toolbar[oxFloating]',
  providers: [FloatingToolbarStyle],
  host: { '[class]': "cx('root')" },
})
export class OxFloatingToolbar extends BaseComponent {
  componentName = 'OxFloatingToolbar';
  _componentStyle = inject(FloatingToolbarStyle);

  /** Where the toolbar sits in the nearest positioned ancestor. */
  readonly oxFloatingPosition = input<ToolbarFloatingPosition>('top');
}

/**
 * `Toolbar` with `oxFloating`, for a standalone component's `imports`. Needed only here: it lets a
 * file that must not import Optimus itself (the app kit's rule) use the directive. Optimus's own
 * option on `Toolbar` would need no such list.
 */
export const OX_FLOATING_TOOLBAR = [Toolbar, OxFloatingToolbar] as const;
