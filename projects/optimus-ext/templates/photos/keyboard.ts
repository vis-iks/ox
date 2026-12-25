import { DOCUMENT, DestroyRef, Directive, ElementRef, Injectable, inject, signal } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';

/** What lies on top of the page only for a moment. */
const LAYERS = '.p-dialog, .p-menu, .p-overlay, .ox-command-palette';

/** Remembers what had the keyboard before a dialog opened, and gives it back when that closes. */
@Injectable()
export class Keyboard {
  private readonly page = inject(DOCUMENT);
  private readonly last = signal<HTMLElement | null>(null);

  constructor() {
    const note = ({ target }: FocusEvent): void => { if (target instanceof HTMLElement && !target.closest(LAYERS)) this.last.set(target); };
    this.page.addEventListener('focusin', note);
    inject(DestroyRef).onDestroy(() => this.page.removeEventListener('focusin', note));
  }
  /** When what had it is gone, because you deleted it or it moved, the page itself gets it. */
  back(tries = 10): void {
    setTimeout(() => {
      const now = this.page.activeElement;
      // A question says it closed while it still fades away with the keyboard in it.
      if (now?.closest('.p-dialog') && tries) return this.back(tries - 1);
      if (now && now !== this.page.body) return;
      const next = this.last()?.isConnected ? this.last() : this.page.querySelector<HTMLElement>('ox-photos-page .view');
      next?.focus({ preventScroll: true });
    }, 50);
  }
}

/** Every dialog that imports this gives the keyboard back. */
@Directive({ selector: 'p-dialog' })
export class GivesBack {
  constructor() {
    const keyboard = inject(Keyboard);
    inject(Dialog).onHide.subscribe(() => keyboard.back());
  }
}

/** Keeps the keyboard inside what covers the page. Without it a button that just went grey takes the keyboard with it, and Escape does nothing any more. */
@Directive({ selector: '[oxPhotosHold]', host: { tabindex: '-1', '(focusout)': 'hold()', '(click)': 'hold()' } })
export class HoldsKeyboard {
  private readonly page = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected hold(): void {
    setTimeout(() => {
      const now = this.page.activeElement as HTMLButtonElement | null;
      if (this.host.isConnected && (!now || now === this.page.body || now.disabled)) this.host.focus({ preventScroll: true });
    });
  }
}
