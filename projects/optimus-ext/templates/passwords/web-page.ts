import { Component, computed, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { SITE_LOOKS } from './data-sites';
import { LOOK } from './look';
import { Act } from './parts';
import { Visiting } from './visiting';

/** The page of the made-up site: a form to sign in or to make an account, and what comes after it. */
@Component({
  selector: 'ox-passwords-web-page',
  imports: [Act, Button, FormsModule, InputText, Message],
  template: `
    @let page = visiting.page();
    <div class="top"><i [class]="look().icon" aria-hidden="true"></i><strong>{{ page.name.replace('?', '') }}</strong></div>
    <div class="paper">
      @switch (visiting.step()) {
        @case ('in') {
          <span class="mark"><i class="pi pi-check" aria-hidden="true"></i></span>
          <h2>{{ page.kind === 'new' ? 'Your account is there' : 'You are signed in' }}</h2>
          <p-button size="small" severity="secondary" [outlined]="true" label="Sign out and try again" (onClick)="visiting.again()" />
        }
        @case ('code') {
          <h2>One more step</h2>
          <form class="stack" (ngSubmit)="visiting.submit()">
            <div class="field"><label for="passwords-web-code">Code of six digits</label><span class="with"><input pInputText fluid id="passwords-web-code" name="code" inputmode="numeric" autocomplete="off" [ngModel]="visiting.typed().code" (ngModelChange)="visiting.type({ code: $event })" /><ox-passwords-act icon="pi pi-key" label="Fill in with Latchkey" (press)="help()" /></span></div>
            @if (visiting.wrong(); as text) { <p class="bad small" role="alert">{{ text }}</p> }
            <p-button fluid type="submit" label="Go on" [disabled]="!visiting.typed().code" />
          </form>
        }
        @default {
          <h2>{{ page.text }}</h2>
          <form class="stack" (ngSubmit)="visiting.submit()">
            <div class="field"><label for="passwords-web-user">{{ page.kind === 'new' ? 'Email' : 'User name or email' }}</label><span class="with"><input pInputText fluid id="passwords-web-user" name="user" autocomplete="off" [ngModel]="visiting.typed().user" (ngModelChange)="visiting.type({ user: $event })" /><ox-passwords-act icon="pi pi-key" label="Fill in with Latchkey" (press)="help()" /></span></div>
            <div class="field"><label for="passwords-web-password">{{ page.kind === 'new' ? 'Choose a password' : 'Password' }}</label><input pInputText fluid id="passwords-web-password" name="password" type="password" autocomplete="off" [ngModel]="visiting.typed().password" (ngModelChange)="visiting.type({ password: $event })" /></div>
            @if (visiting.wrong() === 'fake') { <p-message severity="error" icon="pi pi-exclamation-triangle">On a real page like this, somebody else has your password now.</p-message> }
            @else if (visiting.wrong(); as text) { <p class="bad small" role="alert">{{ text }}</p> }
            <p-button fluid type="submit" [label]="page.kind === 'new' ? 'Make the account' : 'Sign in'" [disabled]="!visiting.typed().user || !visiting.typed().password" />
            @if (page.passkey) { <p-button fluid severity="secondary" [outlined]="true" icon="pi pi-verified" label="Sign in with a passkey" [disabled]="!visiting.passkeys().length" (onClick)="visiting.usePasskey(visiting.passkeys()[0])" /> }
          </form>
        }
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 30rem; }
    .top { display: flex; align-items: center; gap: 0.625rem; padding: 0.875rem 1.25rem; background: color-mix(in srgb, var(--hue) 16%, var(--p-content-background)); color: color-mix(in srgb, var(--hue) 60%, var(--p-text-color)); }
    .top i { font-size: 1.25rem; }
    .paper { display: grid; grid-template-columns: minmax(0, 20rem); align-content: start; justify-content: center; justify-items: center; gap: 1.25rem; padding: 2.5rem calc(1.5rem + var(--beside, 0rem)) 2.5rem 1.5rem; }
    form { width: 100%; }
    .mark { display: grid; place-items: center; width: 3.25rem; height: 3.25rem; border-radius: 50%; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .with { position: relative; display: block; }
    .with input { padding-inline-end: 2.75rem; }
    .with ox-passwords-act { position: absolute; inset-inline-end: 0.25rem; top: 50%; translate: 0 -50%; }
  `],
  host: { '[style.--hue]': "'var(--p-' + look().hue + '-500)'" },
})
export class WebPageView {
  protected readonly visiting = inject(Visiting);
  /** Somebody wants to choose from the vault. */
  readonly choose = output<void>();
  protected readonly look = computed(() => SITE_LOOKS[this.visiting.page().look]);

  /** One login is filled in at once; with none or more you choose in the window of the extension. */
  protected help(): void {
    if (this.visiting.fitting().length === 1) this.visiting.fill(this.visiting.fitting()[0]);
    else this.choose.emit();
  }
}
