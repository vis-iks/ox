import type { Photo } from './model';
import { pictureOf } from './pictures';

/** Saves photos as files, one after the other. Your server would send the originals, or one zip. */
export async function download(photos: readonly Photo[]): Promise<void> {
  for (const own of photos) {
    const picture = new Image();
    picture.src = pictureOf(own);
    await picture.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: picture.naturalWidth * 2, height: picture.naturalHeight * 2 });
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const link = Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/jpeg', 0.92), download: own.name.replace(/\.\w+$/, '.jpg') });
    link.click();
    await new Promise((done) => setTimeout(done, 150));
  }
}
