import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Checks } from './checks';
import { Clip } from './clip';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { Letters } from './letters';
import { LOOK } from './look';
import { Maker } from './maker';
import { shortAddress } from './matching';
import { PasswordField } from './password-field';
import { Act } from './parts';
import { Safe } from './safe';

/** A new password for a login, in the order that works: open the site, change it there, and only then save it here. */
@Component({
  selector: 'ox-passwords-fix',
  imports: [Act, Button, DIALOG, Letters, PasswordField],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'A new password for ' + (item()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!item()" (visibleChange)="frame.fixing.set(null)">
      @if (item(); as own) {
        <ol class="stack">
          <li><strong>Open the site and go to its settings</strong>
            @if (own.sites[0]; as site) { <a class="link line" target="_blank" rel="noopener noreferrer" [href]="site.address"><i class="pi pi-external-link small" aria-hidden="true"></i>{{ short(site.address) }}</a> }
            <div class="line"><span class="grow two-lines"><span class="muted small">The password it has now</span>@if (shown()) { <ox-passwords-letters [text]="own.facts.password ?? ''" /> } @else { <span aria-hidden="true">••••••••••••</span> }</span><ox-passwords-act [icon]="shown() ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="shown() ? 'Hide the password it has now' : 'Show the password it has now'" (press)="shown.set(!shown())" /><ox-passwords-act icon="pi pi-copy" label="Copy the password it has now" (press)="clip.copy(own.facts.password ?? '', 'Password', true)" /></div>
          </li>
          <li><label for="passwords-fix"><strong>Give it this new one</strong></label>
            <ox-passwords-field key="passwords-fix" [own]="own.id" [(value)]="password" />
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-copy" label="Copy the new password" [disabled]="!password()" (onClick)="copy()" />
          </li>
          <li><strong>Did the site take it? Then save it here</strong>
            @if (twins().length) { <p class="small">{{ twins() }} still {{ checks.twins(own).length > 1 ? 'have' : 'has' }} the old one. Give {{ checks.twins(own).length > 1 ? 'each of them' : 'it' }} a password of its own too.</p> }
            <p class="muted small">The old one stays with the earlier passwords.</p>
          </li>
        </ol>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Not now" (onClick)="frame.fixing.set(null)" /><p-button label="Save it" [disabled]="!password() || password() === item()?.facts?.password" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    ol { gap: 1.25rem; counter-reset: step; }
    li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: 0.5rem; padding-inline-start: 2.5rem; counter-increment: step; }
    li::before { content: counter(step); position: absolute; inset-inline-start: 0; display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: var(--p-highlight-background); color: var(--p-highlight-color); font-size: 0.875rem; font-weight: 600; }
    li > :is(.line:not(a), ox-passwords-field) { width: 100%; }
    strong { font-weight: 600; line-height: 1.75rem; }
  `],
})
export class FixDialog {
  protected readonly checks = inject(Checks);
  protected readonly clip = inject(Clip);
  protected readonly frame = inject(Frame);
  private readonly maker = inject(Maker);
  private readonly safe = inject(Safe);
  protected readonly short = shortAddress;
  protected readonly item = computed(() => this.safe.item(this.frame.fixing()));
  protected readonly password = linkedSignal<string | null, string>({ source: this.frame.fixing, computation: (id) => (id ? this.maker.make('password') : '') });
  protected readonly shown = linkedSignal<string | null, boolean>({ source: this.frame.fixing, computation: () => false });
  protected readonly twins = computed(() => (this.item() ? this.checks.twins(this.item()!).map(({ name }) => name).join(', ') : ''));

  protected copy(): void {
    this.maker.remember(this.password());
    void this.clip.copy(this.password(), 'New password', true);
  }
  protected save(): void {
    this.maker.remember(this.password());
    this.safe.setPassword(this.item()!.id, this.password());
    this.frame.fixing.set(null);
  }
}
