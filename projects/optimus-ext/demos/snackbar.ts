import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxSnackbar, type SnackbarMessage } from 'optimus-ext/snackbar';

/**
 * Basic
 * Take something off the list and change your mind. The message goes after seven seconds, and waits while the pointer or the focus is on it.
 */
@Component({
  selector: 'ox-demo-snackbar-basic',
  imports: [ButtonModule, OxSnackbar],
  template: `
    <ul>
      @for (item of items(); track item) {
        <li>{{ item }}<p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Take ' + item + ' off the list'" (onClick)="remove(item)" /></li>
      }
    </ul>
    <ox-snackbar [(message)]="message" />
  `,
  styles: `
    :host { display: block; min-height: 15rem; }
    ul { display: grid; max-width: 20rem; margin: 0 auto; padding: 0; list-style: none; }
    li { display: flex; align-items: center; justify-content: space-between; padding: 0.375rem 0; border-block-end: 1px solid var(--p-content-border-color); }
  `,
})
export class SnackbarBasicDemo {
  readonly items = signal(['Flour', 'Yeast', 'Salt']);
  readonly message = signal<SnackbarMessage | null>(null);

  remove(item: string): void {
    const before = this.items();
    this.items.set(before.filter((own) => own !== item));
    this.message.set({ text: `${item} is off the list`, action: { label: 'Undo', run: () => this.items.set(before) } });
  }
}
