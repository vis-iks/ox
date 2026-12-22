import { Component, signal } from '@angular/core';
import { OxPanoramaViewer } from 'optimus-ext/panorama-viewer';

const PANORAMA = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024"><rect width="2048" height="512" fill="#8ecae6"/><rect y="512" width="2048" height="512" fill="#588157"/>' +
    Array.from({ length: 8 }, (_, i) => `<rect x="${i * 256 + 80}" y="${300 + (i % 3) * 40}" width="96" height="${212 - (i % 3) * 40}" fill="#${i % 2 ? '6d597a' : 'b56576'}"/>`).join('') +
    '</svg>',
)}`;

/**
 * Basic
 * A 360° picture to look around in: drag, arrow keys, wheel or + and - to zoom. Give it a height with CSS.
 */
@Component({
  selector: 'ox-demo-panorama-viewer-basic',
  imports: [OxPanoramaViewer],
  template: `<ox-panorama-viewer style="display: block; height: 16rem" [src]="src" alt="Main street" [heading]="90" />`,
})
export class PanoramaViewerBasicDemo {
  readonly src = PANORAMA;
}

/**
 * Heading and flat photo
 * `headingChange` reports where the viewer looks, for a view cone on a map; `azimuth` is the compass direction of the picture's centre, and `panorama` off shows a flat photo whole.
 */
@Component({
  selector: 'ox-demo-panorama-viewer-heading',
  imports: [OxPanoramaViewer],
  template: `
    <ox-panorama-viewer style="display: block; height: 14rem" [src]="src" alt="Main street" [azimuth]="180" [heading]="0" (headingChange)="bearing.set($event)" />
    <p>Looking {{ bearing().toFixed(0) }}° from north</p>
    <ox-panorama-viewer style="display: block; height: 10rem" [src]="src" alt="Main street, flat" [panorama]="false" />
  `,
})
export class PanoramaViewerHeadingDemo {
  readonly src = PANORAMA;
  readonly bearing = signal(0);
}
