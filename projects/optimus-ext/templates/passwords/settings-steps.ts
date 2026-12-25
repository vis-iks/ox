import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { OX_SETTINGS_LAYOUT_IMPORTS } from 'optimus-ext/settings-layout';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Account } from './account';
import { CodeView } from './code-view';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { Lock } from './lock';
import { LOOK } from './look';
import { Act } from './parts';

/** The second step when you sign in: a code from your phone, a key you plug in, and the way back when both are gone. */
@Component({
  selector: 'ox-passwords-settings-steps',
  imports: [Act, Button, CodeView, DIALOG, FormsModule, InputText, Message, OxCopyField, OxQrCode, OX_SETTINGS_LAYOUT_IMPORTS, OxTimeAgo],
  template: `
    <ox-setting-row heading="Authenticator app" [description]="lock.steps() ? 'On. Signing in on another device asks for a code.' : 'A code from your phone, after the main password.'">
      @if (lock.steps()) { <p-button size="small" severity="secondary" [outlined]="true" label="Turn off" ariaLabel="Turn the authenticator app off" (onClick)="lock.askFor('Signing in without a code', off)" /> }
      @else { <p-button size="small" label="Set it up" ariaLabel="Set up an authenticator app" (onClick)="lock.askFor('A second step', begin)" /> }
    </ox-setting-row>
    <ox-setting-row heading="Security keys" description="Something you plug in or hold against your phone.">
      <ul class="keys">@for (key of account.keys(); track key.id) { <li class="line"><i class="pi pi-key muted" aria-hidden="true"></i><span class="two-lines"><span class="cut">{{ key.name }}</span><span class="muted small">Added <ox-time-ago [at]="key.made" /></span></span><ox-passwords-act icon="pi pi-times" [label]="'Remove ' + key.name" (press)="account.removeKey(key)" /></li> }</ul>
      <form class="line" (ngSubmit)="add()"><input pInputText fluid pSize="small" class="grow" name="key" autocomplete="off" placeholder="Name of a new key" aria-label="Name of a new key" [ngModel]="key()" (ngModelChange)="key.set($event)" /><p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" ariaLabel="Add the key" [disabled]="!key().trim()" /></form>
    </ox-setting-row>
    <ox-setting-row heading="Recovery code" description="Opens the account when you lost your phone and your keys. Print it, and keep it with your passport.">
      @if (shown()) { <ox-copy-field ariaLabel="Recovery code" [monospace]="true" [value]="account.recovery()" /> }
      @else { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-eye" label="Show" ariaLabel="Show the recovery code" (onClick)="lock.askFor('Your recovery code', reveal)" /> }
    </ox-setting-row>
    <p-message severity="secondary" icon="pi pi-info-circle">To try it: set up the app, then sign out in the menu at the top right. The code is asked after the main password.</p-message>
    <p-dialog closeAriaLabel="Close" header="Your authenticator app" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!secret()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="secret.set(null)">
      @if (secret(); as own) {
        <form class="stack" (ngSubmit)="turnOn()">
          <p>Scan this with the app on your phone. It is a real code, so a real app understands it.</p>
          <ox-qr-code class="qr" size="12rem" label="QR code for your authenticator app" [value]="address()" />
          <ox-copy-field ariaLabel="The key, to type over" [monospace]="true" [value]="own" />
          <div class="field"><label for="passwords-steps">The code your app shows now</label><input #field pInputText fluid id="passwords-steps" class="code" name="code" inputmode="numeric" maxlength="7" autocomplete="off" [ngModel]="code()" (ngModelChange)="code.set($event); wrong.set(false)" />@if (wrong()) { <p class="bad small" role="alert">That is not the code of this moment.</p> }</div>
          <p class="muted small line wrap">No app at hand? It would show <ox-passwords-code [secret]="own" /></p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="secret.set(null)" /><p-button label="Turn it on" [disabled]="!code()" (onClick)="turnOn()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.qr { justify-self: center; } .keys { display: grid; gap: 0.25rem; margin-bottom: 0.5rem; } p-message { display: block; margin-top: 1rem; }`],
})
export class SettingsSteps {
  protected readonly account = inject(Account);
  private readonly frame = inject(Frame);
  protected readonly lock = inject(Lock);
  /** The new secret, while it is set up. */
  protected readonly secret = signal<string | null>(null);
  protected readonly code = signal('');
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly wrong = signal(false);
  protected readonly key = signal('');
  protected readonly shown = signal(false);
  protected readonly address = computed(() => `otpauth://totp/Latchkey:${encodeURIComponent(this.account.email())}?secret=${this.secret()}&issuer=Latchkey`);

  protected readonly begin = (): void => {
    this.code.set('');
    this.wrong.set(false);
    this.secret.set(this.account.newSecret());
  };
  protected readonly off = (): void => this.account.appOff();
  protected readonly reveal = (): void => this.shown.set(true);
  protected async turnOn(): Promise<void> {
    const secret = this.secret();
    if (!secret || !this.code()) return;
    if (!(await this.lock.isCode(this.code(), secret))) return this.wrong.set(true);
    this.lock.steps.set(secret);
    this.secret.set(null);
    this.frame.say('Signing in takes two steps now');
  }
  protected add(): void {
    if (this.key().trim()) this.account.addKey(this.key().trim());
    this.key.set('');
  }
}
