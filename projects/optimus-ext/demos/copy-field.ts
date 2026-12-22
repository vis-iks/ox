import { Component, signal } from '@angular/core';
import { OxCopyField } from 'optimus-ext/copy-field';

/**
 * Basic
 * A read-only value that selects itself on focus, with Copy inside the field. Copy confirms in place and reports `onCopy`.
 */
@Component({
  selector: 'ox-demo-copy-field-basic',
  imports: [OxCopyField],
  template: `
    <ox-copy-field value="https://example.com/share/8f3a-77c1" ariaLabel="Share link" (onCopy)="result.set($event ? 'Copied' : 'Blocked')" />
    <p>{{ result() }}</p>
  `,
})
export class CopyFieldBasicDemo {
  readonly result = signal('');
}

/**
 * Link
 * With `href` an Open button joins Copy and opens the address in a new tab.
 */
@Component({
  selector: 'ox-demo-copy-field-link',
  imports: [OxCopyField],
  template: `<ox-copy-field value="https://example.com/share/8f3a-77c1" href="https://example.com/share/8f3a-77c1" ariaLabel="Share link" />`,
})
export class CopyFieldLinkDemo {}

/**
 * Secret
 * `secret` masks the value until Show and empties the clipboard `clearAfter` seconds after a copy. `[(revealed)]` shows or hides it from outside.
 */
@Component({
  selector: 'ox-demo-copy-field-secret',
  imports: [OxCopyField],
  template: `
    <ox-copy-field value="correct-horse-battery-staple" secret [clearAfter]="20" [(revealed)]="revealed" ariaLabel="Password" />
    <p>Revealed: {{ revealed() }}</p>
  `,
})
export class CopyFieldSecretDemo {
  readonly revealed = signal(false);
}
