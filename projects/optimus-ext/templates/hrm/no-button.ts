import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxFocusBack } from 'optimus-ext/focus-back';

/** A no with a reason: nobody likes a no that says nothing. */
@Component({
  selector: 'ox-hrm-no',
  imports: [Button, FormsModule, OxFocusBack, Popover, Textarea],
  template: `
    <p-button size="small" severity="secondary" [outlined]="true" [label]="label()" [ariaLabel]="label() + ': ' + about()" (onClick)="ask.toggle($event)" />
    <p-popover #ask appendTo="body" [ariaLabel]="label()" (onShow)="why.set('')">
      <form (ngSubmit)="ask.hide(); refused.emit(why())">
        <label [for]="'no-' + key()">{{ question() }}</label>
        <textarea pTextarea [id]="'no-' + key()" name="why" rows="3" [ngModel]="why()" (ngModelChange)="why.set($event)"></textarea>
        <span><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="ask.hide()" /><p-button size="small" type="submit" [label]="confirm()" /></span>
      </form>
    </p-popover>
  `,
  styles: `:host { display: contents; } p-popover { display: contents; } form { display: grid; gap: 0.5rem; width: min(18rem, 80vw); } label { font-size: 0.875rem; font-weight: 500; } textarea { width: 100%; box-sizing: border-box; } span { display: flex; justify-content: flex-end; gap: 0.5rem; }`,
})
export class NoButton {
  readonly key = input.required<string>();
  /** What it is about, for a screen reader. */
  readonly about = input('');
  readonly label = input('Refuse');
  readonly question = input('Why not?');
  readonly confirm = input('Refuse');
  readonly refused = output<string>();
  protected readonly why = signal('');
}
