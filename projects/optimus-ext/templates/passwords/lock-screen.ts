import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputOtp } from '@openng/optimus-ui/inputotp';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Account } from './account';
import { CodeView } from './code-view';
import { EXAMPLE_PASSWORD, EXAMPLE_PIN, Lock } from './lock';
import { LOOK } from './look';
import { Act, Face } from './parts';
import { count } from './words';

/** The closed door: a PIN or the main password when it is locked, and also a code when you were signed out and use two steps. */
@Component({
  selector: 'ox-passwords-door',
  imports: [Act, Button, CodeView, Face, FormsModule, InputOtp, InputText],
  template: `
    <div class="card" [class.no]="shaking()" (animationend)="shaking.set(false)">
      <span class="mark"><i class="pi pi-lock" aria-hidden="true"></i></span>
      <h1>{{ lock.door() === 'locked' ? 'Latchkey is locked' : step() === 'code' ? 'One more step' : 'Sign in to Latchkey' }}</h1>
      @if (lock.door() === 'locked') { <p class="line who"><ox-passwords-face size="1.75rem" [name]="account.name()" /><span class="cut">{{ account.email() }}</span></p> }

      @if (step() === 'pin') {
        <form class="stack" (ngSubmit)="pin()">
          <p id="passwords-pin-label">Your PIN</p>
          <p-inputotp class="pin" name="pin" [mask]="true" [integerOnly]="true" [length]="length()" [ngModel]="typed()" (ngModelChange)="typed.set($event ?? ''); pin()" />
          @if (wrong(); as text) { <p class="bad small" role="alert">{{ text }}</p> }
          <p class="muted small">In this example the PIN is <strong class="number">{{ examplePin }}</strong>.</p>
          <p-button fluid severity="secondary" [text]="true" label="Use the main password" (onClick)="turn('main')" />
        </form>
      } @else if (step() === 'main') {
        <form class="stack" (ngSubmit)="main()">
          @if (lock.door() === 'out') { <div class="field"><label for="passwords-email">Email</label><input pInputText fluid id="passwords-email" name="email" type="email" autocomplete="off" [ngModel]="email()" (ngModelChange)="email.set($event)" /></div> }
          <div class="field">
            <label for="passwords-main">Main password</label>
            <span class="with"><input #field pInputText fluid id="passwords-main" name="main" autocomplete="off" [type]="seen() ? 'text' : 'password'" [invalid]="!!wrong()" [ngModel]="typed()" (ngModelChange)="typed.set($event); wrong.set('')" /><ox-passwords-act [icon]="seen() ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="seen() ? 'Hide the main password' : 'Show the main password'" (press)="seen.set(!seen())" /></span>
            @if (wrong(); as text) { <p class="bad small" role="alert">{{ text }}</p> }
          </div>
          <p-button fluid type="submit" [label]="lock.door() === 'locked' ? 'Unlock' : 'Sign in'" [disabled]="!typed()" />
          <p class="muted small">In this example it is <button type="button" class="link code" (click)="typed.set(example); wrong.set('')">{{ example }}</button>.</p>
          <p class="line wrap end links">
            @if (lock.pinWorks()) { <p-button size="small" severity="secondary" [text]="true" label="Use the PIN" (onClick)="turn('pin')" /> }
            @if (lock.door() === 'locked') { <p-button size="small" severity="secondary" [text]="true" label="Sign out" (onClick)="lock.lock('out'); turn('main')" /> }
            @if (lock.door() === 'out') { <p-button size="small" severity="secondary" [text]="true" label="I forgot it" (onClick)="hinting.set(!hinting())" /> }
          </p>
          @if (hinting()) { <p class="small" role="status">Your hint: {{ lock.hint() }}. Nobody can open the vault without the main password, and neither can we. Somebody you trust can, when you let them help in an emergency.</p> }
        </form>
      } @else {
        <form class="stack" (ngSubmit)="code()">
          <div class="field"><label for="passwords-step">The code in your authenticator app</label><input #field pInputText fluid class="code" id="passwords-step" name="code" inputmode="numeric" autocomplete="off" maxlength="7" [invalid]="!!wrong()" [ngModel]="typed()" (ngModelChange)="typed.set($event); wrong.set('')" />@if (wrong(); as text) { <p class="bad small" role="alert">{{ text }}</p> }</div>
          <p-button fluid type="submit" label="Go on" [disabled]="!typed()" />
          <p class="muted small line wrap">In this example your phone shows <ox-passwords-code [secret]="lock.steps()!" /></p>
          <p-button fluid severity="secondary" [text]="true" label="Back" (onClick)="turn('main')" />
        </form>
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; place-items: center; box-sizing: border-box; min-height: 100%; padding: 1.5rem 1rem; background: var(--p-content-hover-background); }
    .card { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 0.75rem; box-sizing: border-box; width: min(23rem, 100%); padding: 2rem 1.75rem 1.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-xl, 0.75rem); background: var(--p-content-background); box-shadow: var(--p-overlay-modal-shadow); }
    .mark { display: grid; place-items: center; width: 3.25rem; height: 3.25rem; border-radius: 50%; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .mark i { font-size: 1.375rem; }
    h1 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    form { width: 100%; margin-top: 0.5rem; }
    .who { max-width: 100%; }
    form > p { text-align: center; }
    .links { justify-content: center; gap: 0; }
    .pin { display: flex; justify-content: center; }
    .with { position: relative; display: block; }
    .with input { padding-inline-end: 2.75rem; }
    .with ox-passwords-act { position: absolute; inset-inline-end: 0.25rem; top: 50%; translate: 0 -50%; }
    .no { animation: ox-passwords-no 0.3s; }
    @keyframes ox-passwords-no { 25%, 75% { translate: -0.375rem; } 50% { translate: 0.375rem; } }
    @media (prefers-reduced-motion: reduce) { .no { animation-duration: 1ms; } }
  `],
})
export class LockScreen {
  protected readonly lock = inject(Lock);
  protected readonly account = inject(Account);
  protected readonly example = EXAMPLE_PASSWORD;
  protected readonly examplePin = EXAMPLE_PIN;
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly typed = signal('');
  protected readonly email = signal(this.account.email());
  protected readonly wrong = signal('');
  protected readonly seen = signal(false);
  protected readonly shaking = signal(false);
  protected readonly hinting = signal(false);
  /** The main password you gave, until the code is right too. */
  private readonly given = signal('');
  private readonly chosen = signal<'pin' | 'main' | 'code'>('pin');
  /** The PIN first, as long as it works. */
  protected readonly step = computed(() => (this.chosen() === 'pin' && !this.lock.pinWorks() ? 'main' : this.chosen()));
  protected readonly length = computed(() => this.lock.pin()?.length ?? 4);

  constructor() {
    afterRenderEffect(() => {
      this.step();
      // The cells of the PIN have no names of their own.
      this.host.nativeElement.querySelectorAll('.pin input').forEach((cell, at) => cell.setAttribute('aria-label', `Digit ${at + 1} of your PIN`));
      this.ready();
    });
  }
  /** The keyboard is ready at each step, and again after a mistake. */
  private ready(): void {
    setTimeout(() => (this.step() === 'pin' ? this.host.nativeElement.querySelector<HTMLElement>('.pin input') : this.field()?.nativeElement)?.focus());
  }

  protected turn(to: 'pin' | 'main' | 'code'): void {
    this.chosen.set(to);
    this.typed.set('');
    this.wrong.set('');
  }
  private no(text: string): void {
    this.typed.set('');
    this.wrong.set(text);
    this.shaking.set(true);
    this.ready();
  }
  protected pin(): void {
    if (this.typed().length < this.length()) return;
    if (this.lock.openWithPin(this.typed())) return;
    if (this.lock.pinWorks()) this.no(`That is not your PIN. ${count(this.lock.triesLeft(), 'try', 'tries')} left`);
    else {
      this.turn('main');
      this.no('Too many wrong PINs. Use your main password');
    }
  }
  protected main(): void {
    if (!this.typed()) return;
    const right = this.lock.isMain(this.typed()) && (this.lock.door() === 'locked' || this.email().trim().toLowerCase() === this.account.email());
    if (!right) this.no(this.lock.door() === 'locked' ? 'That is not your main password' : 'The email or the main password is not right');
    else if (this.lock.door() === 'out' && this.lock.steps()) {
      this.given.set(this.typed());
      this.turn('code');
    } else this.lock.open(this.typed());
  }
  protected async code(): Promise<void> {
    if (await this.lock.isCode(this.typed())) this.lock.open(this.given());
    else this.no('That is not the code of this moment');
  }
}
