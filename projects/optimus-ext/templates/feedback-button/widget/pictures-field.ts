import { Component, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { Camera } from './camera';
import { Draft } from './draft';
import { LOOK } from './look';
import { PictureView } from './picture-view';
import { sizeOf } from './words';

/** Pictures and files with a report: one of the page to draw on, or what you drop, paste or choose. */
@Component({
  selector: 'ox-feedback-pictures',
  imports: [Button, OxFileTarget, PictureView],
  template: `
    <div class="all" oxFileTarget #drop="oxFileTarget" multiple pasteAnywhere dropLabel="Drop to add it" [disabled]="!!draft.drawing()" (onFiles)="camera.add($event)">
      @if (draft.pictures().length) {
        <ul class="pictures">
          @for (picture of draft.pictures(); track picture.id) {
            <li>
              <button type="button" class="open" [attr.aria-label]="'Draw on ' + picture.name" (click)="draft.drawing.set(picture.id)"><ox-feedback-picture [picture]="picture" /><span class="hint"><i class="pi pi-pencil" aria-hidden="true"></i>Draw</span></button>
              <p-button class="drop" size="small" severity="secondary" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + picture.name + ' away'" title="Take away" (onClick)="camera.drop(picture.id)" />
            </li>
          }
        </ul>
      }
      @for (file of draft.files(); track file.id) {
        <div class="line file"><i class="pi pi-file" aria-hidden="true"></i><span class="grow cut">{{ file.name }}</span><span class="muted small">{{ size(file.size) }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Take ' + file.name + ' away'" title="Take away" (onClick)="camera.drop(file.id)" /></div>
      }
      <div class="zone">
        @if (page()) { <p-button size="small" severity="secondary" icon="pi pi-camera" label="Picture of this page" (onClick)="camera.take()" /> }
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-paperclip" label="Add a file" (onClick)="drop.choose()" />
        <span class="muted small wide">or drop or paste it here</span>
      </div>
      @if (camera.problem(); as problem) { <p class="bad" role="alert">{{ problem }}</p> }
    </div>
  `,
  styles: [LOOK, `
    .all { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .pictures { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 0.5rem; }
    .pictures li { position: relative; min-width: 0; }
    .open { position: relative; display: grid; place-items: center; box-sizing: border-box; width: 100%; height: 6rem; padding: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); overflow: hidden; cursor: pointer; }
    .open:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .open ox-feedback-picture { width: 100%; max-height: 6rem; }
    .hint { position: absolute; inset: auto 0.375rem 0.375rem auto; display: flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.5rem; border-radius: var(--p-content-border-radius); background: var(--p-content-background); color: var(--p-content-color); font-size: 0.8125rem; }
    .hint i { font-size: 0.75rem; }
    .drop { position: absolute; inset: 0.25rem 0.25rem auto auto; }
    .drop ::ng-deep button { width: 1.5rem; height: 1.5rem; padding: 0; }
    .file { padding-inline-start: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .zone { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; padding: 0.75rem; border: 1px dashed var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    @media (pointer: coarse) { .wide { display: none; } }
  `],
})
export class PicturesField {
  /** Whether a picture of the page can be made. */
  readonly page = input(true);
  protected readonly draft = inject(Draft);
  protected readonly camera = inject(Camera);
  protected readonly size = sizeOf;
}
