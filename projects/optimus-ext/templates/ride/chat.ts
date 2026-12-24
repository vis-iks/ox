import { DatePipe } from '@angular/common';
import { Component, ElementRef, effect, inject, output, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { OxMessageComposer } from 'optimus-ext/message-composer';
import { LOOK } from './look';
import { Rides } from './rides';

const QUICK = ['I am at the door', 'I will be right there', 'Where are you?'];

/** Writing with the driver, with a few answers ready for when you are on your way out. */
@Component({
  selector: 'ox-ride-chat',
  imports: [Button, DatePipe, OxMessageBubble, OxMessageComposer],
  host: { '(keydown.escape)': 'onClose.emit()' },
  template: `
    <div class="line between">
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" [label]="rides.live()?.driver?.name ?? 'Back'" (onClick)="onClose.emit()" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-phone" ariaLabel="Call the driver" (onClick)="onCall.emit()" />
    </div>
    <div #list class="list" role="log" aria-label="Messages" tabindex="0">
      <p class="muted note">The driver sees your first name, not your number.</p>
      @for (line of rides.lines(); track line.id; let index = $index) {
        <ox-message-bubble [text]="line.text" [mine]="line.mine" [first]="rides.lines()[index - 1]?.mine !== line.mine" [last]="rides.lines()[index + 1]?.mine !== line.mine" [meta]="(line.at | date: 'HH:mm') ?? ''" />
      }
      @if (rides.typing()) { <span class="muted">{{ rides.live()?.driver?.name }} is writing…</span> }
    </div>
    <div class="write">
      <div class="quick">@for (text of quick; track text) { <p-button size="small" severity="secondary" [outlined]="true" [rounded]="true" [label]="text" (onClick)="rides.send(text)" /> }</div>
      <ox-message-composer [attachments]="false" placeholder="Write to the driver" (onSend)="rides.send($event.text)" />
    </div>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; min-height: 0; }
    .list { display: flex; flex: 1 1 0; flex-direction: column; gap: 0.25rem; overflow-y: auto; min-height: 12rem; }
    .write { margin: 0 -1rem -1rem; }
    .note { padding: 0.5rem 1rem 1rem; text-align: center; }
    .quick { display: flex; gap: 0.375rem; overflow-x: auto; padding: 0.5rem 1rem; scrollbar-width: none; }
    .quick p-button { flex: none; }
  `],
})
export class Chat {
  protected readonly rides = inject(Rides);
  protected readonly quick = QUICK;
  readonly onClose = output<void>();
  readonly onCall = output<void>();
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    // What you see is read, and the last line stays in view.
    effect(() => {
      this.rides.lines();
      this.rides.unread.set(0);
      queueMicrotask(() => this.list().nativeElement.scrollTo({ top: 1e6 }));
    });
  }
}
