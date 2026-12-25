import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxRichText, OxRichTextToolbar } from 'optimus-ext/rich-text';

/** What a text panel says. It is on the dashboard as you type. */
@Component({
  selector: 'ox-monitoring-text-field',
  imports: [FormsModule, OxRichText, OxRichTextToolbar],
  template: `<ox-rich-text ariaLabel="What the panel says" placeholder="What should people know here?" [ngModel]="html()" (ngModelChange)="htmlChange.emit($event ?? '')"><ox-rich-text-toolbar /></ox-rich-text>`,
  styles: `:host { display: block; min-width: 0; --p-oxrichtext-field-min-height: 12rem; }`,
})
export class TextField {
  readonly html = input.required<string>();
  readonly htmlChange = output<string>();
}
