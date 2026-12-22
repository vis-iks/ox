import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxSignaturePad } from 'optimus-ext/signature-pad';

/**
 * Basic
 * Draw with a mouse, finger or pen. The value is a PNG data URL trimmed to the ink, or `null` while the pad is empty.
 */
@Component({
  selector: 'ox-demo-signature-pad-basic',
  imports: [OxSignaturePad, FormsModule],
  template: `
    <ox-signature-pad [(ngModel)]="signature" label="Signature" />
    @if (signature(); as png) {
      <img [src]="png" alt="Your signature" height="48" />
    }
  `,
})
export class SignaturePadBasicDemo {
  readonly signature = signal<string | null>(null);
}

/**
 * Compact
 * A shorter surface for initials, with its own ink colour and a thicker pen.
 */
@Component({
  selector: 'ox-demo-signature-pad-compact',
  imports: [OxSignaturePad, FormsModule],
  template: `<ox-signature-pad [(ngModel)]="initials" compact label="Initials" ink="#1d4ed8" [penWidth]="3" />`,
})
export class SignaturePadCompactDemo {
  readonly initials = signal<string | null>(null);
}
