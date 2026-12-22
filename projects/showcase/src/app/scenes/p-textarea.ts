import { Component } from '@angular/core';
import { Textarea } from '@openng/optimus-ui/textarea';

@Component({
  selector: 'sc-scene-p-textarea',
  imports: [Textarea],
  template: `
    <textarea pTextarea aria-label="Remark" rows="4">Quay 2 is closed on Friday. Board at quay 4.</textarea>
  `,
  styles: `
    textarea { width: 100%; box-sizing: border-box; }
  `,
})
export class TextareaScene {}
