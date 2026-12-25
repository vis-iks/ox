import { Directive, inject } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Frame } from './frame';

/** A closed dialog gives the keyboard back to what opened it; `p-dialog` itself leaves it nowhere. */
@Directive({ selector: 'p-dialog' })
export class GiveBack {
  constructor() {
    const frame = inject(Frame);
    inject(Dialog).onHide.subscribe(() => frame.focusBack());
  }
}
export const DIALOG = [Dialog, GiveBack] as const;
