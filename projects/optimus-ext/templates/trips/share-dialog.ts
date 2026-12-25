import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { InviteList } from './invite-list';
import { LOOK } from './look';
import type { Right } from './model';
import { Trips } from './trips';

/** Who is in the trip, who else to ask, and a link for everybody who only wants to look. */
@Component({
  selector: 'ox-trips-share-dialog',
  imports: [DIALOG, FormsModule, InviteList, OxCopyField, OxQrCode, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Share ' + (trip()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!trip()" (visibleChange)="desk.sharing.set(null)">
      @if (trip(); as own) {
        <div class="stack">
          <ox-trips-invite-list [members]="own.members" [editable]="owns()" (onInvite)="invite($event.email, $event.right)" (onChange)="trips.setRight(own, $event.person, $event.right)" (onRemove)="trips.leave(own, $event)" />
          <section class="stack tight">
            <label class="line"><p-toggleswitch [disabled]="!owns()" [ngModel]="own.open" (ngModelChange)="trips.update(own.id, { open: $event })" /><span class="strong">Everybody with the link can look</span></label>
            @if (own.open) {
              <div class="link-row"><div class="stack tight grow"><ox-copy-field ariaLabel="Link to the trip" [value]="link()" /><p class="small muted">They see the plan and the map. Bookings, costs and lists stay with you.</p></div><ox-qr-code size="7rem" [label]="'Code with the link to ' + own.name" [value]="link()" /></div>
            } @else { <p class="small muted">Only the people above can open it.</p> }
          </section>
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `
    section { padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }
    .link-row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
    .grow { flex-basis: 14rem; }
  `],
})
export class ShareDialog {
  protected readonly desk = inject(Desk);
  protected readonly trips = inject(Trips);
  protected readonly trip = computed(() => this.trips.get(this.desk.sharing()));
  protected readonly owns = computed(() => !!this.trip() && this.trips.may('owner', this.trip()!));
  protected readonly link = computed(() => `https://omweg.example/t/${this.trip()?.id}`);

  protected invite(email: string, right: Right): void {
    this.desk.say(`${this.trips.invite(this.trip()!, email, right)} is in ${this.trip()!.name}`);
  }
}
