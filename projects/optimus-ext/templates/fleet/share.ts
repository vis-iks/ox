import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { Fleet } from './fleet-store';
import { LOOK } from './look';

/** A link for a customer who waits: where the vehicle is, until the link runs out. */
@Component({
  selector: 'ox-fleet-share',
  imports: [Button, DatePipe, Dialog, FormsModule, OxCopyField, OxQrCode, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Share where ' + name() + ' is'" modal dismissableMask [draggable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!fleet.sharing()" (visibleChange)="fleet.sharing.set(null)">
      <div class="body">
        <p class="muted">Whoever has the link sees the position, not the driver or the history.</p>
        <span class="label">The link works for</span>
        <p-selectbutton class="all" size="small" ariaLabel="How long" [options]="spans" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="hours()" (ngModelChange)="hours.set($event)" />
        <p-button class="wide" icon="pi pi-link" label="Make a link" (onClick)="fleet.share(fleet.sharing()!, hours())" />
        @for (own of shares(); track own.id; let first = $first) {
          <div class="share">
            @if (first) { <ox-qr-code size="8rem" [value]="link(own.id)" [label]="'QR code for ' + name()" /> }
            <ox-copy-field [ariaLabel]="'Link until ' + (own.until | date: 'EEE HH:mm')" [value]="link(own.id)" />
            <div class="line between"><span class="muted">Until {{ own.until | date: 'EEEE HH:mm' }}</span><p-button size="small" severity="danger" [text]="true" label="Stop sharing" (onClick)="fleet.unshare(own.id)" /></div>
          </div>
        }
      </div>
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; gap: 0.75rem; }
    .share { display: grid; gap: 0.5rem; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    ox-qr-code { justify-self: center; }
  `],
})
export class ShareDialog {
  protected readonly fleet = inject(Fleet);
  protected readonly hours = signal(4);
  protected readonly spans = [{ value: 1, label: '1 hour' }, { value: 4, label: '4 hours' }, { value: 24, label: 'A day' }, { value: 168, label: 'A week' }];
  protected readonly name = computed(() => this.fleet.nameOf(this.fleet.sharing() ?? ''));
  protected readonly shares = computed(() => this.fleet.shares().filter((own) => own.vehicle === this.fleet.sharing()));
  protected readonly link = (id: string): string => `https://fleet.example/live/${id}`;
}
