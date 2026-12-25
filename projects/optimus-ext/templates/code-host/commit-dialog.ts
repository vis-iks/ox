import { Component, computed, inject, input, linkedSignal, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Code } from './code';
import { LOOK } from './look';
import { ME } from './model';
import { slugOf } from './text-tools';

export interface CommitChoice {
  readonly message: string;
  readonly body?: string;
  readonly branch: string;
  /** Go on to a pull request. */
  readonly pull: boolean;
}

/** Asks what a commit says and where it goes: this branch, or a new one with a pull request. */
@Component({
  selector: 'ox-code-host-commit-dialog',
  imports: [Button, Dialog, FormsModule, InputText, RadioButton, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" header="Commit changes" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="visible()" (visibleChange)="visible.set($event)">
      <form class="stack" (ngSubmit)="send()">
        <div class="field"><label for="commit-message">What changed</label><input pInputText id="commit-message" name="message" autocomplete="off" [ngModel]="message()" (ngModelChange)="message.set($event)" autofocus /></div>
        <div class="field"><label for="commit-body">Why (optional)</label><textarea pTextarea id="commit-body" name="body" rows="3" [ngModel]="body()" (ngModelChange)="body.set($event)"></textarea></div>
        <div class="stack tight" role="radiogroup" aria-label="Where it goes">
          <span class="line"><p-radiobutton name="where" inputId="here" value="here" [ngModel]="where()" (ngModelChange)="where.set($event)" /><label for="here">Straight to <code>{{ branch() }}</code></label></span>
          <span class="line"><p-radiobutton name="where" inputId="new" value="new" [ngModel]="where()" (ngModelChange)="where.set($event)" /><label for="new">To a new branch, and open a pull request</label></span>
          @if (where() === 'new') {
            <div class="field name"><label for="commit-branch">Name of the branch</label><input pInputText id="commit-branch" name="branch" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" />
              @if (problem(); as problem) { <span class="small bad">{{ problem }}</span> }
            </div>
          }
        </div>
        <div class="line end"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="visible.set(false)" /><p-button type="submit" label="Commit" [loading]="busy()" [disabled]="!message().trim() || problem() !== null" /></div>
      </form>
    </p-dialog>
  `,
  styles: [LOOK, `.name { padding-inline-start: 1.75rem; }`],
})
export class CommitDialog {
  private readonly code = inject(Code);
  readonly visible = model(false);
  readonly start = input('');
  readonly branch = input.required<string>();
  readonly busy = input(false);
  readonly chosen = output<CommitChoice>();
  protected readonly message = linkedSignal(() => (this.visible() ? this.start() : ''));
  protected readonly body = linkedSignal(() => (this.visible(), ''));
  protected readonly where = linkedSignal<'here' | 'new'>(() => (this.visible(), 'here'));
  protected readonly name = linkedSignal(() => `${ME}/${slugOf(this.start())}`);
  protected readonly problem = computed(() => (this.where() === 'new' ? this.code.nameProblem(this.name()) : null));

  protected send(): void {
    if (this.busy() || !this.message().trim() || this.problem()) return;
    const pull = this.where() === 'new';
    this.chosen.emit({ message: this.message().trim(), body: this.body().trim() || undefined, branch: pull ? this.name() : this.branch(), pull });
  }
}
