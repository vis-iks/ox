import { Component, inject, output, viewChild } from '@angular/core';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { COVERS } from './covers';
import { Desk } from './desk';
import { LOOK } from './look';
import { dataUrl } from './pictures';

/** Chooses the picture at the top of a page: a drawn one, or your own. */
@Component({
  selector: 'ox-wiki-cover-picker',
  imports: [OxFileDrop, OxFocusBack, Popover],
  template: `
    <p-popover #popover appendTo="body" ariaLabel="Cover">
      <div class="grid">@for (own of covers; track own.id) { <button type="button" [title]="own.name" [attr.aria-label]="own.name" (click)="pick(own.id)"><img [src]="own.src" alt="" /></button> }</div>
      <ox-file-drop size="small" accept="image/*" label="Choose your own" (onFiles)="own($event[0])" />
    </p-popover>
  `,
  styles: [
    LOOK,
    `
      .grid { display: grid; grid-template-columns: repeat(2, 9rem); gap: 0.5rem; margin-bottom: 0.75rem; }
      button { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; cursor: pointer; overflow: clip; }
      button:is(:hover, :focus-visible) { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
      img { display: block; width: 100%; height: 3.5rem; object-fit: cover; }
    `,
  ],
})
export class CoverPicker {
  private readonly desk = inject(Desk);
  readonly picked = output<string>();
  protected readonly covers = COVERS;
  private readonly popover = viewChild.required<Popover>('popover');

  open(event: Event): void {
    this.popover().toggle(event);
  }
  protected pick(cover: string): void {
    this.popover().hide();
    this.picked.emit(cover);
  }
  protected async own(file: File): Promise<void> {
    const src = await dataUrl(file);
    if (src) this.pick(src);
    else this.desk.say('That file is not a picture.');
  }
}
