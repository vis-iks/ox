import { Component, type Signal, signal } from '@angular/core';
import { OxImageCropper } from 'optimus-ext/image-cropper';

const SRC = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#2a9d8f"/><circle cx="560" cy="200" r="140" fill="#e9c46a"/><rect x="60" y="300" width="400" height="160" fill="#264653"/></svg>',
)}`;

/** The picture once it is decoded, as the cropper wants it; `null` until then. */
function decoded(src: string): Signal<HTMLImageElement | null> {
  const ready = signal<HTMLImageElement | null>(null);
  const image = new Image();
  image.src = src;
  void image.decode().then(() => ready.set(image));
  return ready.asReadonly();
}

/**
 * Basic
 * A round window over a picture: drag, wheel or the slider to choose. `rect()` is what to draw on a canvas.
 */
@Component({
  selector: 'ox-demo-image-cropper-basic',
  imports: [OxImageCropper],
  template: `
    <ox-image-cropper #crop [src]="src" [image]="image()" />
    <p>{{ crop.rect().width }} px wide</p>
  `,
})
export class ImageCropperBasicDemo {
  readonly src = SRC;
  readonly image = decoded(SRC);
}

/**
 * Rectangle and zoom
 * A wide window for a banner, with `zoom` two-way and `onChange` reporting each new crop.
 */
@Component({
  selector: 'ox-demo-image-cropper-rect',
  imports: [OxImageCropper],
  template: `
    <ox-image-cropper [src]="src" [image]="image()" shape="rect" [aspect]="3" [viewSize]="360" [(zoom)]="zoom" (onChange)="width.set($event.width)" />
    <p>Zoom {{ zoom() }}, crop {{ width() }} px wide</p>
  `,
})
export class ImageCropperRectDemo {
  readonly src = SRC;
  readonly image = decoded(SRC);
  readonly zoom = signal(1.5);
  readonly width = signal(0);
}
