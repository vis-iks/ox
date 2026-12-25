import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Book } from './book';
import { Desk } from './desk';
import { LOOK } from './look';
import { PlanForm } from './plan-form';

/** Asks what comes next when nothing is planned for a deal any more, so none is forgotten. */
@Component({
  selector: 'ox-crm-next-step',
  imports: [Dialog, PlanForm],
  template: `
    <p-dialog closeAriaLabel="Close" header="What comes next?" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!desk.next()" (visibleChange)="desk.next.set(null)" [focusOnShow]="false" (onShow)="start()">
      @if (desk.next(); as ref) {
        <div class="stack"><p class="muted">Nothing is planned any more for <span class="name">{{ book.nameOf(ref) }}</span>.</p><ox-crm-plan #plan closable leave="Not now" [about]="ref" (saved)="desk.next.set(null)" (left)="desk.next.set(null)" /></div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `.name { color: var(--p-text-color); font-weight: 500; }`],
})
export class NextDialog {
  protected readonly desk = inject(Desk);
  protected readonly book = inject(Book);
  private readonly plan = viewChild('plan', { read: ElementRef });

  /** Begins at what has to be done. */
  protected start(): void {
    this.plan()?.nativeElement.querySelector('input[name=title]')?.focus();
  }
}
