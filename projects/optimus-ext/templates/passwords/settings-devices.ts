import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Account } from './account';
import { LOOK } from './look';

/** Where you are signed in, and a device that wants in. */
@Component({
  selector: 'ox-passwords-settings-devices',
  imports: [Button, OxTimeAgo],
  template: `
    @if (account.knocking(); as own) {
      <section class="box asks" [attr.aria-label]="own.name + ' wants to sign in'">
        <i [class]="own.icon" aria-hidden="true"></i>
        <div class="grow"><h3>{{ own.name }} wants to sign in</h3><p class="muted small">{{ own.app }}, {{ own.where }}, <ox-time-ago [at]="own.seen" />. Does it show these words?</p><p class="strong">{{ account.words }}</p></div>
        <span class="line"><p-button size="small" severity="danger" [text]="true" label="This is not me" (onClick)="account.answer(false)" /><p-button size="small" label="Let it in" (onClick)="account.answer(true)" /></span>
      </section>
    }
    <section class="box" aria-label="Signed in on">
      <header><h3 class="grow">Signed in on</h3><p-button size="small" severity="secondary" [text]="true" label="Sign out everywhere else" [disabled]="!others().length" (onClick)="account.signOut(others())" /></header>
      <ul class="rows">
        @for (own of account.devices(); track own.id) {
          <li><i [class]="own.icon + ' muted'" aria-hidden="true"></i><span class="two-lines"><span class="cut strong">{{ own.name }}</span><span class="muted small">{{ own.app }}, {{ own.where }}</span></span>
            @if (own.here) { <span class="muted small">You are here</span> } @else { <span class="muted small"><ox-time-ago [at]="own.seen" /></span><p-button size="small" severity="secondary" [text]="true" label="Sign out" [ariaLabel]="'Sign out on ' + own.name" (onClick)="account.signOut([own.id])" /> }</li>
        }
      </ul>
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; padding-top: 0.75rem; }
    .asks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; padding: 1rem; }
    .asks > i { font-size: 1.5rem; }
    .asks .grow { flex-basis: 16rem; }
    .rows > li { flex-wrap: wrap; }
    .rows .two-lines { flex-basis: 10rem; }
  `],
})
export class SettingsDevices {
  protected readonly account = inject(Account);
  protected readonly others = computed(() => this.account.devices().filter(({ here }) => !here).map(({ id }) => id));
}
