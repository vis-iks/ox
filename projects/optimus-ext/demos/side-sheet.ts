import { Component, signal } from '@angular/core';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Button } from '@openng/optimus-ui/button';
import { OxSideSheet, OxSideSheetHead } from 'optimus-ext/side-sheet';

const FRAME = 'position: relative; display: flex; height: 22rem; overflow: hidden; border: 1px solid var(--p-content-border-color)';

/**
 * Basic
 * A panel beside its content: « folds it away (`[(folded)]` brings it back), and `closable` adds Close for a detail view that goes back.
 */
@Component({
  selector: 'ox-demo-side-sheet-basic',
  imports: [Button, OxSideSheet],
  template: `
    <div style="${FRAME}">
      <ox-side-sheet title="Places" [(folded)]="folded" closable (onClose)="closed.set(closed() + 1)">
        <p>Five places in view.</p>
      </ox-side-sheet>
      <main style="flex: 1; padding: 1rem">
        @if (folded()) {
          <p-button size="small" severity="secondary" label="Open the panel" (onClick)="folded.set(false)" />
        }
        <p>Closed {{ closed() }} times.</p>
      </main>
    </div>
  `,
})
export class SideSheetBasicDemo {
  readonly folded = signal(false);
  readonly closed = signal(0);
}

/**
 * Phone
 * With `phone` the panel is a bottom sheet over its frame: drag the handle, tap it, or use the arrow keys to rest at the title, half or nearly all of the frame.
 */
@Component({
  selector: 'ox-demo-side-sheet-phone',
  imports: [OxSideSheet],
  template: `
    <div style="${FRAME}; max-width: 22rem">
      <main style="padding: 1rem">Map or list under the sheet. The sheet is {{ height() }} px high.</main>
      <ox-side-sheet title="Places" phone [(folded)]="folded" [(open)]="open" (onHeight)="height.set($event)">
        <p>One line each.</p>
        <p>Fewer, more.</p>
      </ox-side-sheet>
    </div>
  `,
})
export class SideSheetPhoneDemo {
  readonly folded = signal(false);
  readonly open = signal<'half' | 'full'>('half');
  readonly height = signal(0);
}

/**
 * Template
 * `oxSideSheetHead` draws what is in the head instead of the title, as a search box that stays on a folded sheet. `side="end"` is the panel on the right.
 */
@Component({
  selector: 'ox-demo-side-sheet-template',
  imports: [InputText, OxSideSheet, OxSideSheetHead],
  template: `
    <div style="${FRAME}">
      <main style="flex: 1; padding: 1rem">Content</main>
      <ox-side-sheet title="Search" side="end" closable>
        <ng-template oxSideSheetHead let-view><input pInputText type="search" [attr.aria-label]="view.title" placeholder="Search places" style="width: 100%" /></ng-template>
        <p>Results.</p>
      </ox-side-sheet>
    </div>
  `,
})
export class SideSheetTemplateDemo {}
