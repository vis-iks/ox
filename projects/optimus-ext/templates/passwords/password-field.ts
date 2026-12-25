import { Component, ElementRef, afterRenderEffect, computed, inject, input, model, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { Way } from './maker';
import { MakerView } from './maker-view';
import { Act } from './parts';
import { StrengthBar } from './strength-bar';
import { Safe } from './safe';

/** A field for a password or a user name with the generator inside it, and for a password how good it is. */
@Component({
  selector: 'ox-passwords-field',
  imports: [Act, FormsModule, InputText, MakerView, StrengthBar],
  template: `
    <span class="with">
      <input pInputText fluid autocomplete="off" spellcheck="false" [class.code]="secret()" [id]="key()" [type]="secret() && !seen() ? 'password' : 'text'" [attr.aria-describedby]="twins() ? key() + '-twins' : null" [ngModel]="value()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="value.set($event)" />
      <span class="acts">
        @if (secret()) { <ox-passwords-act [icon]="seen() ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="seen() ? 'Hide the password' : 'Show the password'" (press)="seen.set(!seen())" /> }
        <ox-passwords-act icon="pi pi-sparkles" [label]="making() ? 'Close the generator' : secret() ? 'Make a password' : 'Make a user name'" (press)="making.set(!making())" />
      </span>
    </span>
    @if (secret() && value()) { <ox-passwords-strength [password]="value()" /> }
    @if (twins(); as text) { <span class="twins" [id]="key() + '-twins'">{{ text }}</span> }
    @if (making()) { <section #maker class="making" [attr.aria-label]="secret() ? 'Make a password' : 'Make a user name'"><ox-passwords-maker use="Use this one" [ways]="ways()" (used)="take($event)" /></section> }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .with { position: relative; display: block; }
    input { padding-inline-end: 5.25rem; }
    .code { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; }
    .acts { position: absolute; inset-inline-end: 0.25rem; top: 50%; display: flex; translate: 0 -50%; }
    .twins { color: color-mix(in srgb, var(--p-orange-500) 75%, var(--p-text-color)); font-size: 0.875rem; }
    .making { padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
  `,
})
export class PasswordField {
  private readonly safe = inject(Safe);
  readonly value = model.required<string>();
  /** The id of the input, for its label. */
  readonly key = input.required<string>();
  readonly secret = input(true);
  /** The login it belongs to, so it is not compared with itself. */
  readonly own = input<string | null>(null);
  protected readonly seen = signal(false);
  protected readonly making = signal(false);
  private readonly maker = viewChild<ElementRef<HTMLElement>>('maker');
  protected readonly ways = computed<readonly Way[]>(() => (this.secret() ? ['password', 'phrase'] : ['name']));
  /** The others that have it already. */
  protected readonly twins = computed(() => {
    const names = this.secret() && this.value() ? this.safe.live().filter(({ id, facts }) => id !== this.own() && facts.password === this.value()).map(({ name }) => name) : [];
    return names.length ? `You use this one for ${names.join(', ')} too.` : '';
  });

  constructor() {
    // It opens below the field, which in a dialog may be out of sight.
    afterRenderEffect(() => this.maker()?.nativeElement.scrollIntoView({ block: 'nearest' }));
  }

  protected take(text: string): void {
    this.value.set(text);
    this.seen.set(true);
    this.making.set(false);
  }
}
