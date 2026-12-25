import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';

/**
 * Basic
 * Open it with the keyboard and press Escape, or pick somebody: the button has the focus again, so Tab goes on from there.
 */
@Component({
  selector: 'ox-demo-focus-back-basic',
  imports: [ButtonModule, OxFocusBack, Popover],
  template: `
    <button pButton type="button" severity="secondary" outlined aria-haspopup="dialog" (click)="people.toggle($event)"><i class="pi pi-user" pButtonIcon></i><span pButtonLabel>{{ who() }}</span></button>
    <p-popover #people appendTo="body" ariaLabel="Who does it">
      <div class="list">
        @for (name of names; track name) {
          <p-button severity="secondary" [text]="true" [label]="name" (onClick)="who.set(name); people.hide()" />
        }
      </div>
    </p-popover>
  `,
  styles: `.list { display: grid; justify-items: start; }`,
})
export class FocusBackBasicDemo {
  readonly names = ['Ada Blom', 'Ben Osei', 'Cas Rivera'];
  readonly who = signal('Nobody yet');
}
