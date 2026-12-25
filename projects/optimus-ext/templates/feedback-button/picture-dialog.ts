import { Component, model } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FormsModule } from '@angular/forms';
import { OxPanZoom } from 'optimus-ext/pan-zoom';
import type { Picture } from './widget/model';
import { PictureView } from './widget/picture-view';

/** A picture up close, with or without what is drawn on it. */
@Component({
  selector: 'ox-feedback-picture-dialog',
  imports: [Dialog, FormsModule, OxPanZoom, PictureView, SelectButton],
  template: `
    <p-dialog modal [header]="picture()?.name ?? ''" closeAriaLabel="Close" [draggable]="false" [dismissableMask]="true" [visible]="!!picture()" (visibleChange)="$event || picture.set(null)" [style]="{ width: 'min(80rem, 96vw)', height: 'min(60rem, 94dvh)' }" [contentStyle]="{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: '1', minHeight: '0' }">
      @if (picture(); as own) {
        <ox-pan-zoom focusable [ariaLabel]="own.name + ', drag to move and turn the wheel to zoom'"><ox-feedback-picture [picture]="own" [marks]="marks()" [style.width.px]="own.cut?.width ?? own.width" /></ox-pan-zoom>
        @if (own.marks.length) { <p-selectbutton size="small" ariaLabel="What to show" [allowEmpty]="false" [options]="ways" optionLabel="name" optionValue="id" [ngModel]="marks()" (ngModelChange)="marks.set($event)" /> }
      }
    </p-dialog>
  `,
  styles: `p-dialog { display: contents; } ox-pan-zoom { flex: 1; min-height: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }`,
})
export class PictureDialog {
  readonly picture = model<Picture | null>(null);
  protected readonly marks = model(true);
  protected readonly ways = [{ id: true, name: 'With what is drawn' }, { id: false, name: 'The page alone' }];
}
