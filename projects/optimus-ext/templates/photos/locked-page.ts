import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputOtp } from '@openng/optimus-ui/inputotp';
import { PhotoGrid } from './grid';
import { GivesBack } from './keyboard';
import { Library } from './library';
import { FILLED, LOOK } from './look';
import { Nothing } from './nothing';
import { Vault } from './vault';

/** The locked folder: a code first, and then photos that show nowhere else. */
@Component({
  selector: 'ox-photos-locked',
  imports: [Button, Dialog, FormsModule, GivesBack, InputOtp, Nothing, PhotoGrid],
  template: `
    @if (vault.open()) {
      <div class="head"><p class="muted grow">These show nowhere else: not in the timeline, in albums, in searches or to Jonas.</p><p-button size="small" severity="secondary" [text]="true" icon="pi pi-key" label="New code" (onClick)="code.set(''); changing.set(true)" /><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-lock" label="Lock now" (onClick)="lock()" /></div>
      <ox-photos-grid groupBy="none" name="Locked photos" [photos]="library.locked()"><ox-photos-nothing empty icon="pi pi-lock" title="Nothing is locked away" text="Pick photos and choose Move to the locked folder." /></ox-photos-grid>
    } @else {
      <form class="gate" (ngSubmit)="try()">
        <i class="pi pi-lock" aria-hidden="true"></i><h2>Locked folder</h2><p class="muted">In this example the code is 2580.</p>
        <p-inputotp [pt]="named" [integerOnly]="true" [mask]="true" [autofocus]="true" name="code" ariaLabel="Code" [length]="4" [ngModel]="code()" (ngModelChange)="type($event)" />
        <p class="bad" role="alert">{{ wrong() ? (vault.tries() > 2 ? 'Wrong again. ' + vault.tries() + ' times now.' : 'That is not the code.') : '' }}</p>
      </form>
    }
    <p-dialog closeAriaLabel="Close" header="New code" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [(visible)]="changing">
      @if (changing()) { <form class="stack" (ngSubmit)="change()"><p class="muted">Four numbers you remember.</p><p-inputotp [pt]="named" [integerOnly]="true" [autofocus]="true" name="fresh" ariaLabel="New code" [length]="4" [ngModel]="code()" (ngModelChange)="code.set($event ?? '')" /><button type="submit" hidden></button></form> }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="changing.set(false)" /><p-button label="Save" [disabled]="code().length < 4" (onClick)="change()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, FILLED, `
    .gate { display: grid; flex: 1; justify-items: center; align-content: center; gap: 0.75rem; padding: 1rem; text-align: center; }
    .gate > i { display: grid; place-content: center; width: 4rem; height: 4rem; border-radius: 50%; background: var(--p-content-hover-background); font-size: 1.5rem; }
    .bad { min-height: 1.5rem; color: light-dark(var(--p-red-600), var(--p-red-400)); }
  `],
})
export class LockedPage {
  protected readonly vault = inject(Vault);
  protected readonly library = inject(Library);
  protected readonly code = signal('');
  protected readonly wrong = signal(false);
  protected readonly changing = signal(false);
  /** A name for each of the four boxes. */
  protected readonly named = { pcInputText: { root: { 'aria-label': 'Number of the code' } } };

  /** The fourth number is enough; no button to press. */
  protected type(code: string | null): void {
    this.code.set(code ?? '');
    if (this.code().length === 4) this.try();
    else if (this.code()) this.wrong.set(false);
  }
  protected try(): void {
    if (this.code().length < 4) return;
    this.wrong.set(!this.vault.try(this.code()));
    setTimeout(() => this.code.set(''));
  }
  protected lock(): void {
    this.code.set('');
    this.vault.open.set(false);
  }
  protected change(): void {
    if (this.code().length < 4) return;
    this.vault.change(this.code());
    this.changing.set(false);
  }
}
