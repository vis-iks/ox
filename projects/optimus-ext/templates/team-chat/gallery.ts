import { Injectable, signal } from '@angular/core';
import type { LightboxItem } from 'optimus-ext/lightbox';
import type { ChatFile } from './model';

/** The pictures that are open large. */
@Injectable()
export class Gallery {
  readonly items = signal<readonly LightboxItem[]>([]);
  readonly index = signal(0);
  readonly open = signal(false);

  show(files: readonly ChatFile[], index: number): void {
    this.items.set(files.map((file) => ({ id: file.url, title: file.name, src: file.url, width: file.width ?? 1200, height: file.height ?? 800 })));
    this.index.set(index);
    this.open.set(true);
  }
}
