import { Component, inject, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Draft } from './draft';
import { LOOK } from './look';

/** It arrived: the number it has, and where to follow it. */
@Component({
  selector: 'ox-feedback-done',
  imports: [Button],
  template: `
    <i class="pi pi-check-circle" aria-hidden="true"></i>
    <h3>Thank you</h3>
    <p class="muted">It is number {{ draft.sent()?.number }}. You see here what we do with it.</p>
    <p-button label="Follow it" (onClick)="follow()" />
    <p-button severity="secondary" [text]="true" label="Something else" (onClick)="draft.view.set('start')" />
    <p-button severity="secondary" [text]="true" label="Close" (onClick)="closed.emit()" />
  `,
  styles: [LOOK, `:host { justify-items: center; gap: 0.5rem; padding-block: 1rem; text-align: center; } i { color: var(--p-green-500); font-size: 2.5rem; } p { margin-bottom: 0.75rem; }`],
})
export class DoneView {
  readonly closed = output();
  protected readonly draft = inject(Draft);
  protected follow(): void {
    this.draft.looking.set(this.draft.sent()?.id ?? null);
    this.draft.view.set('one');
  }
}
