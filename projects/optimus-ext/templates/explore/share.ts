import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { LOOK } from './look';
import { Notices } from './notice';
import { Places } from './places';

/** A link to hand on: to copy, to scan, or to send. */
@Component({
  selector: 'ox-explore-share',
  imports: [Button, Dialog, OxCopyField, OxQrCode],
  template: `
    <p-dialog closeAriaLabel="Close" header="Share" modal dismissableMask [draggable]="false" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [visible]="!!places.sharing()" (visibleChange)="places.sharing.set(null)">
      @if (places.sharing(); as it) {
        <div class="body">
          <span class="text"><strong>{{ it.title }}</strong><span class="muted">{{ it.text }}</span></span>
          <ox-qr-code size="9rem" [value]="link()" [label]="'QR code for ' + it.title" />
          <ox-copy-field ariaLabel="Link" [value]="link()" (onCopy)="copied($event)" />
          <div class="line">
            <a [href]="mail()"><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-envelope" label="Mail" tabindex="-1" /></a>
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-mobile" label="Send to your phone" (onClick)="send()" />
          </div>
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; justify-items: center; gap: 1rem; }
    .body > :is(.text, ox-copy-field) { width: 100%; }
    .text strong { font-weight: 600; }
  `],
})
export class ShareDialog {
  protected readonly places = inject(Places);
  private readonly notices = inject(Notices);
  protected readonly link = computed(() => `https://maps.example/${this.places.sharing()?.path ?? ''}`);
  protected readonly mail = computed(() => `mailto:?subject=${encodeURIComponent(this.places.sharing()?.title ?? '')}&body=${encodeURIComponent(this.link())}`);

  protected copied(done: unknown): void {
    if (done) this.notices.say('Link copied');
  }

  protected send(): void {
    this.places.sharing.set(null);
    this.notices.say('It is on your phone');
  }
}
