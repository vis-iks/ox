import { DOCUMENT, Directive, inject } from '@angular/core';
import { Popover } from '@openng/optimus-ui/popover';

/**
 * A `p-popover` that closes gives the focus back to what opened it. By itself it leaves the focus
 * nowhere, so somebody with a keyboard starts again at the top of the page. A focus that is already
 * somewhere else, after a click beside the popover, stays there.
 *
 * It works by being imported: `imports: [OxFocusBack, Popover]`.
 */
@Directive({ selector: 'p-popover' })
export class OxFocusBack {
  constructor() {
    const document = inject(DOCUMENT);
    const popover = inject(Popover);
    let opener: HTMLElement | null = null;
    // The popover has forgotten what opened it by the time it says that it is hidden.
    popover.onShow.subscribe(() => (opener = popover.target as HTMLElement | null));
    popover.onHide.subscribe(() => {
      const focused = document.activeElement;
      if (!focused || focused === document.body || popover.container?.contains(focused)) opener?.focus();
    });
  }
}
