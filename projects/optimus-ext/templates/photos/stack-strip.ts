import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxFilmstrip, OxFilmstripThumb } from 'optimus-ext/filmstrip';
import { Albums } from './albums';
import { Library } from './library';
import type { Photo } from './model';
import { Picture } from './parts';
import { clock } from './words';

/** The photos of the same moment, under the one you look at: choose which is on top, or keep only the best. */
@Component({
  selector: 'ox-photos-stack-strip',
  imports: [Button, OxFilmstrip, OxFilmstripThumb, Picture],
  template: `
    @if (all().length > 1) {
      <div class="app-dark box">
        <ox-filmstrip ariaLabel="Photos of the same moment" [items]="items()" [currentId]="photo().id" (currentIdChange)="$event && chosen.emit($event)"><ng-template oxFilmstripThumb let-item><ox-photos-picture [photo]="$any(item).photo" /></ng-template></ox-filmstrip>
        @if (photo().owner === 'me') {
          <div class="does">
            <p-button size="small" severity="secondary" [text]="true" label="On top" [disabled]="library.isTop(photo())" (onClick)="library.top(photo())" />
            <p-button size="small" severity="secondary" [text]="true" label="Keep only this" (onClick)="albums.keepOne([{ keep: photo().id, all: ids() }])" />
            <p-button size="small" severity="secondary" [text]="true" label="Take apart" (onClick)="library.unstack(photo().stack!)" />
          </div>
        }
      </div>
    }
  `,
  styles: `
    .box { position: fixed; inset: auto auto 0.75rem 50%; z-index: 1001; translate: -50% 0; display: grid; justify-items: center; gap: 0.25rem; max-width: calc(100vw - 2rem); padding: 0.5rem; box-sizing: border-box; border-radius: var(--p-border-radius-xl); background: rgb(0 0 0 / 0.66); color: #fff; color-scheme: dark; }
    ox-filmstrip { max-width: 100%; --p-oxfilmstrip-caption-color: rgb(255 255 255 / 0.72); --p-oxfilmstrip-caption-current-color: #fff; }
    .does { display: flex; flex-wrap: wrap; justify-content: center; }
    ox-photos-picture { width: 100%; height: 100%; }
    @media (max-width: 40rem) { .box { bottom: 4rem; } }
  `,
})
export class StackStrip {
  protected readonly library = inject(Library);
  protected readonly albums = inject(Albums);
  readonly photo = input.required<Photo>();
  readonly chosen = output<string>();
  protected readonly all = computed(() => this.library.stacks().get(this.photo().stack ?? '') ?? []);
  protected readonly ids = computed(() => this.all().map(({ id }) => id));
  protected readonly items = computed(() => this.all().map((photo, at) => ({ id: photo.id, label: `Taken at ${clock(photo.at)}`, caption: this.library.isTop(photo) ? 'On top' : String(at + 1), photo })));
}
