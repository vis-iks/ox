import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Sending } from './sending';
import { moment } from './words';

/** The link that was just made: to copy, or to scan with a phone. */
@Component({
  selector: 'ox-passwords-send-ready',
  imports: [Button, DIALOG, OxCopyField, OxQrCode],
  template: `
    <p-dialog closeAriaLabel="Close" header="The link is ready" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!sent()" (onShow)="field()?.nativeElement?.querySelector('button')?.focus()" (visibleChange)="sending.ready.set(null)">
      @if (sent(); as own) {
        <div class="stack">
          <ox-copy-field ariaLabel="The link" [value]="sending.link(own)" />
          <ox-qr-code class="qr" size="11rem" [label]="'QR code of the link to ' + own.name" [value]="sending.link(own)" />
          <p class="muted small">Whoever has this link can open {{ own.name }} until {{ until() }}{{ own.password ? ', with the password' : '' }}. It is made up, so it leads nowhere.</p>
        </div>
      }
      <ng-template #footer><p-button label="Done" (onClick)="sending.ready.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.qr { justify-self: center; }`],
})
export class SendReady {
  protected readonly sending = inject(Sending);
  protected readonly sent = computed(() => this.sending.get(this.sending.ready()));
  protected readonly field = viewChild<unknown, ElementRef<HTMLElement>>(OxCopyField, { read: ElementRef });
  protected readonly until = computed(() => moment(this.sent()!.ends));
}
