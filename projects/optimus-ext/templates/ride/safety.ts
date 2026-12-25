import { Component, computed, inject, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxCopyField } from 'optimus-ext/copy-field';
import { Account } from './account';
import { CONTACTS } from './data';
import { LOOK } from './look';
import { Notices } from './notice';
import { Rides } from './rides';

/** Checking the car, letting somebody follow you, and help when it is needed. */
@Component({
  selector: 'ox-ride-safety',
  imports: [Button, Checkbox, Dialog, FormsModule, OxCopyField, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" header="Safety" modal dismissableMask [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set($event)" (onHide)="sure.set(false)">
      @if (rides.live(); as ride) {
        <div class="body">
          @if (ride.driver; as driver) {
            <p class="check"><span class="plate">{{ driver.plate }}</span><span class="text"><strong>Check the car before you get in</strong><span class="muted">{{ driver.car }}, {{ driver.name }}</span></span></p>
          }
          <h3>Let somebody follow your ride</h3>
          <ul class="rows">
            @for (own of contacts; track own.name) {
              <li class="row"><p-checkbox binary [inputId]="'with-' + own.phone" [ngModel]="account.shareWith().includes(own.name)" (ngModelChange)="follow(own.name, $event)" /><label class="text" [for]="'with-' + own.phone"><span>{{ own.name }}</span><span class="muted">{{ own.phone }}</span></label></li>
            }
          </ul>
          <ox-copy-field ariaLabel="Link to follow this ride" [value]="link()" />
          <span class="muted">The link stops when you are there.</span>
          <label class="line between record"><span class="text"><span>Record the sound</span><span class="muted">Only you can send it to us. The driver knows it can be on.</span></span><p-toggleswitch [ngModel]="recording()" (ngModelChange)="recording.set($event)" /></label>
          @if (sure()) {
            <div class="sure" role="alert">
              <strong>Call the emergency number?</strong>
              <span class="muted">They see where you are and which car you are in.</span>
              <div class="line end"><p-button size="small" severity="secondary" [text]="true" label="No, go back" (onClick)="sure.set(false)" /><p-button size="small" severity="danger" icon="pi pi-phone" label="Call 112" (onClick)="emergency()" /></div>
            </div>
          } @else {
            <p-button class="wide" severity="danger" [outlined]="true" icon="pi pi-shield" label="Emergency" (onClick)="sure.set(true)" />
          }
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; gap: 0.75rem; }
    .check { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    strong { font-weight: 500; }
    .row label, .record { cursor: pointer; }
    .record { flex-wrap: nowrap; }
    .sure { display: grid; gap: 0.25rem; padding: 0.75rem; border: 1px solid var(--p-red-500); border-radius: var(--p-content-border-radius); }
  `],
})
export class SafetyDialog {
  protected readonly account = inject(Account);
  protected readonly rides = inject(Rides);
  private readonly notices = inject(Notices);
  readonly open = model(false);
  readonly onCall = output<void>();
  protected readonly contacts = CONTACTS;
  protected readonly sure = signal(false);
  protected readonly recording = signal(false);
  protected readonly link = computed(() => `https://ride.example/follow/${this.rides.live()?.id ?? ''}`);

  protected follow(name: string, on: boolean): void {
    this.account.shareWith.update((all) => (on ? [...all, name] : all.filter((own) => own !== name)));
    if (on) this.notices.say(`${name} can follow your ride`);
  }

  protected emergency(): void {
    this.open.set(false);
    this.notices.say('This is an example: nobody was called');
  }
}
