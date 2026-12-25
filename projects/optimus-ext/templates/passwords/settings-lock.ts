import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OX_SETTINGS_LAYOUT_IMPORTS } from 'optimus-ext/settings-layout';
import { Clip } from './clip';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { Lock } from './lock';
import { LOOK } from './look';

/** When it locks, the PIN that opens it again, and how long a password stays on the clipboard. */
@Component({
  selector: 'ox-passwords-settings-lock',
  imports: [Button, DIALOG, FormsModule, InputText, OX_SETTINGS_LAYOUT_IMPORTS, Select],
  template: `
    <ox-setting-row heading="Lock by itself" description="After so long without a key or the pointer."><p-select fluid size="small" appendTo="body" ariaLabel="Lock by itself" optionLabel="name" optionValue="after" [options]="$any(times)" [ngModel]="lock.after()" (ngModelChange)="lock.after.set($event)" /></ox-setting-row>
    <ox-setting-row heading="PIN" [description]="lock.pin() ? 'Unlocks on this device. After five wrong ones it takes the main password.' : 'Shorter than the main password, for this device only.'"><span class="line wrap end">@if (lock.pin()) { <p-button size="small" severity="secondary" [text]="true" label="Turn off" ariaLabel="Turn the PIN off" (onClick)="off()" /> }<p-button size="small" severity="secondary" [outlined]="true" [label]="lock.pin() ? 'Another PIN' : 'Set a PIN'" (onClick)="lock.askFor('A PIN', begin)" /></span></ox-setting-row>
    <ox-setting-row heading="Empty the clipboard" description="After you copied a password or a code."><p-select fluid size="small" appendTo="body" ariaLabel="Empty the clipboard" optionLabel="name" optionValue="after" [options]="$any(clears)" [ngModel]="clip.after()" (ngModelChange)="clip.after.set($event)" /></ox-setting-row>
    <ox-setting-row heading="Lock now" description="Or press Shift and L, wherever you are."><p-button size="small" icon="pi pi-lock" label="Lock" ariaLabel="Lock now" (onClick)="lock.lock()" /></ox-setting-row>
    <p-dialog closeAriaLabel="Close" header="Your PIN" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(22rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set(false)">
      @if (open()) {
        <form class="field" (ngSubmit)="save()">
          <label for="passwords-pin">New PIN</label>
          <input pInputText fluid id="passwords-pin" name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" [ngModel]="pin()" (ngModelChange)="pin.set($event)" />
          <span class="small" role="status" [class.muted]="!pin()" [class.bad]="pin() && problem()">{{ problem() || 'This one will do' }}</span>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Save" [disabled]="!!problem()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class SettingsLock {
  protected readonly clip = inject(Clip);
  private readonly frame = inject(Frame);
  protected readonly lock = inject(Lock);
  protected readonly times = [{ after: 1, name: 'After a minute' }, { after: 5, name: 'After 5 minutes' }, { after: 15, name: 'After 15 minutes' }, { after: 60, name: 'After an hour' }, { after: 240, name: 'After 4 hours' }, { after: null, name: 'Never' }];
  protected readonly clears = [{ after: 10, name: 'After 10 seconds' }, { after: 30, name: 'After 30 seconds' }, { after: 60, name: 'After a minute' }, { after: 300, name: 'After 5 minutes' }, { after: 0, name: 'Never' }];
  protected readonly open = signal(false);
  protected readonly pin = signal('');
  protected readonly problem = computed(() => {
    const pin = this.pin();
    if (!/^\d{4,8}$/.test(pin)) return 'Use four to eight digits';
    return /^(\d)\1+$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin) ? 'Anybody would try this one first' : '';
  });

  protected readonly begin = (): void => {
    this.pin.set('');
    this.open.set(true);
  };
  protected save(): void {
    if (this.problem()) return;
    this.lock.pin.set(this.pin());
    this.open.set(false);
    this.frame.say('Your PIN is set');
  }
  protected off(): void {
    const pin = this.lock.pin();
    this.lock.pin.set(null);
    this.frame.undoable('The PIN is off', () => this.lock.pin.set(pin));
  }
}
