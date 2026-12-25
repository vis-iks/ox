import { Directive, inject, signal } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';

/** What floats over the page, and is gone when a dialog closes. */
const FLOATS = '.p-dialog, .p-popover, .p-overlay, .p-menu, [role=menu], [role=listbox]';

/** A dialog leaves the focus nowhere when it closes. This gives it back to what had it before. */
@Directive({ selector: 'p-dialog', host: { '(document:focusin)': 'note($event.target)' } })
export class FocusBack {
  private readonly before = signal<HTMLElement | null>(null);

  constructor() {
    // One moment later: until then the focus can be on something that is about to go.
    inject(Dialog).onHide.subscribe(() => setTimeout(() => this.giveBack()));
  }
  protected note(target: EventTarget | null): void {
    if (target instanceof HTMLElement && !target.closest(FLOATS)) this.before.set(target);
  }
  private giveBack(): void {
    if (document.activeElement && document.activeElement !== document.body) return;
    (this.before()?.isConnected ? this.before() : document.querySelector<HTMLElement>('ox-monitoring-page .page'))?.focus();
  }
}
/** Every dialog of this app. */
export const DIALOG = [Dialog, FocusBack] as const;
