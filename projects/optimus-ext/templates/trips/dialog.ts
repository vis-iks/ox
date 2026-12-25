import { Directive, effect, inject, input, signal } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';

/** Gives the keyboard back to the button that opened a dialog when it closes. A `p-dialog` leaves it nowhere. */
@Directive({ selector: 'p-dialog' })
export class FocusBack {
  readonly visible = input(false);
  private readonly opener = signal<HTMLElement | null>(null);

  constructor() {
    effect(() => {
      if (this.visible()) this.opener.set(document.activeElement as HTMLElement | null);
    });
    // Once the dialog is gone, and only when nothing else has it by then: it may have led to another page or dialog.
    inject(Dialog, { self: true }).onHide.subscribe(() => setTimeout(() => {
      if (document.activeElement === document.body) this.opener()?.focus({ preventScroll: true });
    }));
  }
}

/** For `imports`, in place of `Dialog`. */
export const DIALOG = [Dialog, FocusBack] as const;
