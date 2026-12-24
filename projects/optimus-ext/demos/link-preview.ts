import { Component, signal } from '@angular/core';
import { OxLinkPreview } from 'optimus-ext/link-preview';

/** A drawn picture as an address, so the example needs no file. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 382 200"><rect width="382" height="200" fill="hsl(200 60% 80%)"/><circle cx="290" cy="60" r="24" fill="hsl(45 90% 75%)"/><path d="M0 140Q90 90 190 130T382 110V200H0Z" fill="hsl(160 35% 45%)"/><path d="M0 165Q120 130 220 160T382 150V200H0Z" fill="hsl(165 40% 32%)"/></svg>')}`;

/**
 * Basic
 * Under a message with a link in it. Without a `site` it shows the address.
 */
@Component({
  selector: 'ox-demo-link-preview-basic',
  imports: [OxLinkPreview],
  template: `<ox-link-preview href="https://www.example.com/dunes" title="Three days through the dunes" description="Where to sleep, what to carry and the one hill you should not skip." [image]="picture" />`,
})
export class LinkPreviewBasicDemo {
  readonly picture = PICTURE;
}

/**
 * Wide, and to take away
 * `stack` puts the picture above the text. With `closable` whoever wrote the link can remove its preview.
 */
@Component({
  selector: 'ox-demo-link-preview-stack',
  imports: [OxLinkPreview],
  template: `
    @if (shown()) {
      <ox-link-preview layout="stack" closable style="max-width: 20rem" href="https://www.example.com/dunes" site="Example Travel" title="Three days through the dunes" [image]="picture" (onClose)="shown.set(false)" />
    } @else {
      <span>The preview is gone.</span>
    }
  `,
})
export class LinkPreviewStackDemo {
  readonly picture = PICTURE;
  readonly shown = signal(true);
}
