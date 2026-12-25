import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OX_SETTINGS_LAYOUT_IMPORTS } from 'optimus-ext/settings-layout';
import { Account } from './account';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { Lock } from './lock';
import { LOOK } from './look';
import { PasswordField } from './password-field';
import { strengthOf } from './strength';

/** Your name, and the one password you have to remember. */
@Component({
  selector: 'ox-passwords-settings-account',
  imports: [Button, DIALOG, FormsModule, InputText, OX_SETTINGS_LAYOUT_IMPORTS, PasswordField],
  template: `
    <ox-setting-row heading="Name" description="Those you share with see it."><input pInputText fluid pSize="small" aria-label="Name" autocomplete="off" [ngModel]="account.name()" (change)="rename($any($event.target).value)" /></ox-setting-row>
    <ox-setting-row heading="Email" description="You sign in with it."><span class="cut">{{ account.email() }}</span></ox-setting-row>
    <ox-setting-row heading="Main password" description="It opens everything, and nobody can give you a new one."><p-button size="small" severity="secondary" [outlined]="true" label="Change it" ariaLabel="Change the main password" (onClick)="lock.askFor('A new main password', begin)" /></ox-setting-row>
    <ox-setting-row heading="Hint" [description]="'Shown to whoever tries to sign in: ' + lock.hint()"><p-button size="small" severity="secondary" [text]="true" label="Take it away" [disabled]="!lock.hint()" (onClick)="lock.hint.set('')" /></ox-setting-row>
    <p-dialog closeAriaLabel="Close" header="A new main password" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set(false)">
      @if (open()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="passwords-main-new">New main password</label><ox-passwords-field key="passwords-main-new" [(value)]="fresh" /><span class="muted small">A few words are easy to remember and hard to guess.</span></div>
          <div class="field"><label for="passwords-main-again">Once more</label><input pInputText fluid id="passwords-main-again" name="again" type="password" autocomplete="off" [ngModel]="again()" (ngModelChange)="again.set($event)" /></div>
          <div class="field"><label for="passwords-main-hint">A hint, if you want one</label><input pInputText fluid id="passwords-main-hint" name="hint" autocomplete="off" [ngModel]="hint()" (ngModelChange)="hint.set($event)" /></div>
          @if (problem(); as text) { <p class="small" [class.muted]="!again()" [class.bad]="again()" role="status">{{ text }}</p> }
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Change it" [disabled]="!!problem()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class SettingsAccount {
  protected readonly account = inject(Account);
  private readonly frame = inject(Frame);
  protected readonly lock = inject(Lock);
  protected readonly open = signal(false);
  protected readonly fresh = signal('');
  protected readonly again = signal('');
  protected readonly hint = signal('');
  protected readonly problem = computed(() => {
    const [fresh, again, hint] = [this.fresh(), this.again(), this.hint()];
    if (fresh.length < 12) return 'It needs at least twelve signs';
    if (strengthOf(fresh).level < 2) return 'This one is easy to guess';
    if (hint && hint.toLowerCase().includes(fresh.toLowerCase())) return 'The hint gives it away';
    return fresh === again ? null : 'The two are not the same yet';
  });

  protected rename(name: string): void {
    if (name.trim()) this.account.name.set(name.trim());
  }
  protected readonly begin = (): void => {
    this.fresh.set('');
    this.again.set('');
    this.hint.set(this.lock.hint());
    this.open.set(true);
  };
  protected save(): void {
    if (this.problem()) return;
    this.lock.setMain(this.fresh(), this.hint().trim());
    this.open.set(false);
    this.frame.say('Your main password is changed. In a real app the other devices ask for it now');
  }
}
