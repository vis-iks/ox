import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Acts } from './acts';
import { Clip } from './clip';
import { Letters } from './letters';
import { LOOK } from './look';
import type { Item } from './model';
import { Act } from './parts';
import { Safe } from './safe';
import { Sharing } from './sharing';

/** The passwords it had before: for the site that never took the new one. */
@Component({
  selector: 'ox-passwords-old',
  imports: [Act, Button, Letters, OxTimeAgo],
  template: `
    <header><h3 class="grow">Earlier passwords</h3>@if (may()) { <p-button size="small" severity="secondary" [text]="true" label="Forget them" (onClick)="safe.forgetOld(item().id)" /> }<p-button size="small" severity="secondary" [text]="true" [label]="shown() ? 'Hide' : 'Show'" [ariaLabel]="shown() ? 'Hide the earlier passwords' : 'Show the earlier passwords'" (onClick)="toggle()" /></header>
    <ul class="rows">
      @for (own of item().old; track $index) {
        <li>
          <span class="two-lines">@if (shown()) { <ox-passwords-letters [text]="own.password" /> } @else { <span aria-hidden="true">••••••••••••</span> }<span class="muted small">Until <ox-time-ago [at]="own.until" /></span></span>
          <span class="line none">
            @if (may()) { <ox-passwords-act icon="pi pi-replay" label="Use this one again" (press)="again(own.password)" /> }
            <ox-passwords-act icon="pi pi-copy" label="Copy this earlier password" (press)="copy(own.password)" />
          </span>
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `:host { display: block; } header { gap: 0; } header p-button:last-child { margin-inline-end: -0.5rem; } .none { gap: 0; }`],
  host: { class: 'box', role: 'region', 'aria-label': 'Earlier passwords' },
})
export class ItemOld {
  private readonly acts = inject(Acts);
  private readonly clip = inject(Clip);
  protected readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  readonly item = input.required<Item>();
  private readonly id = computed(() => this.item().id);
  protected readonly shown = linkedSignal<string, boolean>({ source: this.id, computation: () => false });
  protected readonly may = computed(() => !this.item().removed && this.sharing.may(this.item(), 'change'));

  protected toggle(): void {
    if (this.shown()) this.shown.set(false);
    else this.acts.secretly(this.item(), () => this.shown.set(true));
  }
  protected copy(password: string): void {
    this.acts.secretly(this.item(), () => void this.clip.copy(password, 'Earlier password', true));
  }
  protected again(password: string): void {
    this.acts.secretly(this.item(), () => this.safe.setPassword(this.item().id, password));
  }
}
