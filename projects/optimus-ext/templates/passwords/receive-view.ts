import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { BrowserWindow } from './browser-window';
import { Account } from './account';
import { Clip } from './clip';
import { Clock } from './clock';
import { download } from './csv';
import { Frame } from './frame';
import { LOOK, PAGE } from './look';
import type { Sent } from './model';
import { Act } from './parts';
import { Sending } from './sending';
import { firstName, left, weight } from './words';

/** What the receiver of a link sees: a password when it asks for one, then the text or the file, or that it has ended. Opening it here counts, as it does for them. */
@Component({
  selector: 'ox-passwords-receive',
  imports: [Act, BrowserWindow, Button, FormsModule, InputText],
  template: `
    @let own = sent();
    <div class="line"><ox-passwords-act icon="pi pi-arrow-left" label="Back to everything you sent" (press)="frame.show('send')" /><p class="muted small">This is what they see. Opening it here counts as one time.</p></div>
    <ox-passwords-window [address]="sending.link(own)">
      <div class="paper">
        @if (closed()) {
          <span class="mark"><i class="pi pi-clock" aria-hidden="true"></i></span>
          <h2>This is not here any more</h2>
          <p class="muted">It ended, or it was opened as often as it could. Ask whoever sent it for a new link.</p>
        } @else if (!opened()) {
          <span class="mark"><i class="pi pi-send" aria-hidden="true"></i></span>
          <h2>{{ first() }} sent you something</h2>
          @if (own.password) {
            <form class="stack tight" (ngSubmit)="open()">
              <label for="passwords-receive">It needs a password. {{ first() }} will tell you which.</label>
              <input pInputText fluid id="passwords-receive" name="password" type="password" autocomplete="off" [invalid]="wrong()" [ngModel]="typed()" (ngModelChange)="typed.set($event); wrong.set(false)" />
              @if (wrong()) { <p class="bad small" role="alert">That is not the password.</p> }
              <p class="muted small">In this example it is <span class="code">{{ own.password }}</span>.</p>
              <p-button fluid type="submit" label="Open" [disabled]="!typed()" />
            </form>
          } @else { <p-button label="Open" (onClick)="open()" /> }
        } @else {
          <h2>{{ own.name }}</h2>
          @if (own.file; as file) {
            <div class="line file"><i class="pi pi-file" aria-hidden="true"></i><span class="two-lines"><span class="cut">{{ file.name }}</span><span class="muted small">{{ size(file.size) }}</span></span><p-button size="small" icon="pi pi-download" label="Download" (onClick)="save()" /></div>
          } @else {
            <pre [class.covered]="own.covered && !shown()">{{ own.covered && !shown() ? '••••••••••••••••' : own.text }}</pre>
            <div class="line wrap middle">@if (own.covered) { <p-button size="small" severity="secondary" [outlined]="true" [icon]="shown() ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="shown() ? 'Hide' : 'Show'" (onClick)="shown.set(!shown())" /> }<p-button size="small" icon="pi pi-copy" label="Copy" (onClick)="clip.copy(own.text, 'Text', true)" /></div>
          }
          <p class="muted small">{{ rest() }}</p>
        }
      </div>
    </ox-passwords-window>
  `,
  styles: [LOOK, PAGE, `
    .paper { display: grid; grid-template-columns: minmax(0, 24rem); justify-content: center; justify-items: center; gap: 1rem; padding: 3rem 1rem; text-align: center; }
    .paper :is(form, .file, pre) { width: 100%; box-sizing: border-box; }
    .paper form { text-align: start; }
    .mark { display: grid; place-items: center; width: 3.25rem; height: 3.25rem; border-radius: 50%; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .mark i { font-size: 1.375rem; }
    pre { margin: 0; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); font: inherit; line-height: 1.6; text-align: start; white-space: pre-wrap; overflow-wrap: anywhere; }
    .file { padding: 0.75rem 0.75rem 0.75rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); text-align: start; }
    .middle { justify-content: center; }
  `],
})
export class ReceiveView {
  private readonly account = inject(Account);
  protected readonly clip = inject(Clip);
  private readonly clock = inject(Clock);
  protected readonly frame = inject(Frame);
  protected readonly sending = inject(Sending);
  readonly sent = input.required<Sent>();
  protected readonly size = weight;
  protected readonly first = computed(() => firstName(this.account.name()));
  /** Another one begins closed; opening this one changes it, and that is no reason to begin again. */
  private readonly id = computed(() => this.sent().id);
  protected readonly opened = linkedSignal<string, boolean>({ source: this.id, computation: () => false });
  protected readonly shown = linkedSignal<string, boolean>({ source: this.id, computation: () => false });
  protected readonly typed = linkedSignal<string, string>({ source: this.id, computation: () => '' });
  protected readonly wrong = linkedSignal<string, boolean>({ source: this.id, computation: () => false });
  /** Once it is open it stays so until you go away, also when that was the last time. */
  protected readonly closed = computed(() => !this.opened() && this.sending.state(this.sent()) !== 'open');
  protected readonly rest = computed(() => `This page works for another ${left(this.sent().ends, this.clock.now())}.`);

  protected open(): void {
    const own = untracked(this.sent);
    if (own.password && own.password !== this.typed()) return this.wrong.set(true);
    this.opened.set(true);
    this.sending.see(own.id);
  }
  protected save(): void {
    const { name, data } = this.sent().file!;
    download(name, data);
  }
}
