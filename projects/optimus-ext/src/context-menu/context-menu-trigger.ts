import { Directive, ElementRef, inject, model } from '@angular/core';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';

/** Anything that can open at a pointer position: Optimus's `ContextMenu`, or a function of the app's own that creates one. */
export interface OxContextMenuTarget {
  /** Opens the menu at the event's `pageX` and `pageY`. Return `false` to say it did not open (nothing to show): the browser's own menu stays. */
  show(event: MouseEvent): boolean | void;
}

/** Where, from the element's top-left corner, a menu opened by key appears. */
const KEY_OFFSET_X = 8;
const KEY_OFFSET_Y = 24;

/**
 * Gives any element a context menu: right click, or from the keyboard `Shift+F10` or the Menu key
 * while the element (or something inside it) has focus. From the keyboard the menu opens at the
 * element's top-left corner and focus moves into it (arrows move, Enter runs, Escape closes).
 * `ContextMenu` itself opens only from a pointer event on its `target` or the whole document.
 *
 * ```html
 * <p-contextmenu #menu [model]="items" appendTo="body" />
 * <div tabindex="0" [oxContextMenuTrigger]="menu">…</div>
 * ```
 */
@Directive({
  selector: '[oxContextMenuTrigger]',
  exportAs: 'oxContextMenuTrigger',
  host: {
    '(contextmenu)': 'onContextMenu($event)',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-haspopup]': "oxContextMenuTrigger() && !oxContextMenuTriggerDisabled() ? 'menu' : null",
  },
})
export class OxContextMenuTrigger {
  /** The menu to open (a `p-contextmenu` reference). A `model`, so a wrapper that creates its menu later can set it. */
  readonly oxContextMenuTrigger = model<OxContextMenuTarget | null>(null);
  /** Leaves the browser's own menu alone and hides `aria-haspopup`. */
  readonly oxContextMenuTriggerDisabled = model(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected onContextMenu(event: MouseEvent): void {
    const target = this.oxContextMenuTrigger();
    if (!target || this.oxContextMenuTriggerDisabled()) return;
    target.show(event);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const menuKey = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
    const target = this.oxContextMenuTrigger();
    if (!menuKey || !target || this.oxContextMenuTriggerDisabled()) return;
    const rect = this.host.getBoundingClientRect();
    const x = rect.left + KEY_OFFSET_X;
    const y = rect.top + Math.min(rect.height, KEY_OFFSET_Y);
    const synthetic = new MouseEvent('contextmenu', { bubbles: false, cancelable: true, clientX: x, clientY: y });
    // Optimus positions by `pageX` and `pageY`; a synthetic event leaves them at the client values.
    Object.defineProperty(synthetic, 'pageX', { value: x + window.scrollX });
    Object.defineProperty(synthetic, 'pageY', { value: y + window.scrollY });
    if (target.show(synthetic) === false) return;
    event.preventDefault();
    // Optimus focuses its list on show; the first item is where arrow keys should start.
    setTimeout(() => {
      const list = document.querySelector<HTMLElement>('.p-contextmenu [role="menu"]');
      list?.focus();
      list?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true }));
    });
  }
}

/**
 * `ContextMenu` with `oxContextMenuTrigger`, for a standalone component's `imports`. Needed only here:
 * it lets a file that must not import Optimus itself (the app kit's rule) use the directive.
 */
export const OX_CONTEXT_MENU_IMPORTS = [ContextMenu, OxContextMenuTrigger] as const;
