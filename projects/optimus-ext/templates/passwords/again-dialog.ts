import { Component, ElementRef, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DIALOG } from './dialog';
import { EXAMPLE_PASSWORD, Lock } from './lock';
import { LOOK } from './look';

/** The main password once more, before something you marked as extra careful. */
@Component({
  selector: 'ox-passwords-again',
  imports: [Button, DIALOG, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" header="Your main password" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!lock.asking()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="lock.asking.set(null)">
      @if (lock.asking(); as own) {
        <form class="stack tight" (ngSubmit)="answer()">
          <label for="passwords-again">{{ own.name }} asks for it once more.</label>
          <input #field pInputText fluid id="passwords-again" type="password" name="again" autocomplete="off" [invalid]="wrong()" [attr.aria-describedby]="wrong() ? 'passwords-again-wrong' : null" [ngModel]="typed()" (ngModelChange)="typed.set($event); wrong.set(false)" />
          @if (wrong()) { <p class="bad small" id="passwords-again-wrong" role="alert">That is not your main password.</p> }
          <p class="muted small">In this example it is <button type="button" class="link code" (click)="typed.set(example)">{{ example }}</button>.</p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="lock.asking.set(null)" /><p-button label="Go on" [disabled]="!typed()" (onClick)="answer()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class AgainDialog {
  protected readonly lock = inject(Lock);
  protected readonly example = EXAMPLE_PASSWORD;
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly typed = linkedSignal<unknown, string>({ source: this.lock.asking, computation: () => '' });
  protected readonly wrong = linkedSignal<unknown, boolean>({ source: this.lock.asking, computation: () => false });

  protected answer(): void {
    if (this.typed()) this.wrong.set(!this.lock.answer(this.typed()));
  }
}
