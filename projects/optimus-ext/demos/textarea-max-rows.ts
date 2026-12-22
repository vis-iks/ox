import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxMaxRows } from 'optimus-ext/textarea-max-rows';

/**
 * Basic
 * A comment field that grows with its text to five lines, then scrolls. Without `oxMaxRows` it would grow without a limit.
 */
@Component({
  selector: 'ox-demo-textarea-max-rows-basic',
  imports: [Textarea, OxMaxRows, FormsModule],
  template: `<textarea pTextarea autoResize [oxMaxRows]="5" [rows]="1" [(ngModel)]="text" aria-label="Comment" placeholder="Write a comment"></textarea>`,
})
export class TextareaMaxRowsBasicDemo {
  readonly text = signal('One line.\nTwo lines.\nThree lines.');
}
