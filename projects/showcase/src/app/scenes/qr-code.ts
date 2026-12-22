import { Component } from '@angular/core';
import { OxQrCode } from 'optimus-ext/qr-code';

@Component({
  selector: 'sc-scene-qr-code',
  imports: [OxQrCode],
  template: `
    <ox-qr-code value="https://example.com/t/7QK2-M9XD" label="Boarding pass for Vlieland, 09:15" size="8rem" [quietZone]="2" />
    <div>
      <strong>Harlingen – Vlieland</strong>
      <span>Fri 16 Oct, 09:15</span>
      <span>2 adults, 1 bicycle</span>
    </div>
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 1.25rem; }
    ox-qr-code { flex: none; }
    strong, span { display: block; }
    strong { font-weight: 600; margin-bottom: 0.25rem; }
    span { color: var(--p-text-muted-color); }
  `,
})
export class QrCodeScene {}
