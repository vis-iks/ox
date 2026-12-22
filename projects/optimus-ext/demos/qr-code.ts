import { Component } from '@angular/core';
import { OxQrCode } from 'optimus-ext/qr-code';

/**
 * Basic
 * A link as a QR code that a phone camera reads; `label` is its accessible name.
 */
@Component({
  selector: 'ox-demo-qr-code-basic',
  imports: [OxQrCode],
  template: `<ox-qr-code [value]="link" label="QR code for the invite link" />`,
})
export class QrCodeBasicDemo {
  readonly link = 'https://example.com/invite/7QK2-M9XD';
}

/**
 * Size and level
 * `size` is any CSS length; level `L` corrects fewer errors and so draws a smaller code, for a short text on a small card.
 */
@Component({
  selector: 'ox-demo-qr-code-level',
  imports: [OxQrCode],
  template: `<ox-qr-code [value]="text" label="Wi-Fi code" level="L" size="7rem" [quietZone]="2" />`,
})
export class QrCodeLevelDemo {
  readonly text = 'WIFI:T:WPA;S:Guests;P:welcome-2026;;';
}
