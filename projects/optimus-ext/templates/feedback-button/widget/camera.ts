import { Injectable, computed, inject, signal } from '@angular/core';
import { pictureOfFile, pictureOfPage, readFile } from './capture';
import { Draft } from './draft';
import type { Attached } from './model';
import { newId, sizeOf } from './words';

const MOST = 10 * 1024 * 1024;

/** Gets pictures and files into the draft: from the page, a file, a paste or a drop. */
@Injectable()
export class Camera {
  private readonly draft = inject(Draft);
  readonly busy = signal(false);
  /** Why a picture or a file did not come. */
  readonly problem = signal<string | null>(null);
  /** The widget is out of the way, for a picture or to point at something. */
  readonly away = computed(() => this.busy() || this.draft.pointing());

  /** A picture of the page as it is now, and straight on to drawing on it. */
  async take(): Promise<void> {
    if (this.busy()) return;
    this.problem.set(null);
    this.busy.set(true);
    try {
      // The panel has to be gone from the page first.
      await new Promise((resolve) => setTimeout(resolve, 60));
      const picture = await pictureOfPage(`Picture ${this.draft.pictures().length + 1}`);
      this.draft.pictures.update((all) => [...all, picture]);
      this.draft.drawing.set(picture.id);
    } catch {
      this.problem.set('Your browser cannot make a picture of the page. Make one yourself and paste it here.');
    } finally {
      this.busy.set(false);
    }
  }
  async add(files: Iterable<File>): Promise<void> {
    this.problem.set(null);
    for (const file of files) {
      if (file.size > MOST) {
        this.problem.set(`${file.name} is ${sizeOf(file.size)}. It can be 10 MB at most.`);
        continue;
      }
      try {
        // An SVG can hold a script, and nobody draws on a video.
        if (/^image\/(?!svg)/.test(file.type)) {
          const picture = await pictureOfFile(file);
          this.draft.pictures.update((all) => [...all, picture]);
        } else {
          const added: Attached = { id: newId('file'), name: file.name, size: file.size, src: await readFile(file) };
          this.draft.files.update((all) => [...all, added]);
        }
      } catch {
        this.problem.set(`${file.name} cannot be read.`);
      }
    }
  }
  drop(id: string): void {
    this.draft.pictures.update((all) => all.filter((own) => own.id !== id));
    this.draft.files.update((all) => all.filter((own) => own.id !== id));
  }
}
