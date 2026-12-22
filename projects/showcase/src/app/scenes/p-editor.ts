import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Editor } from '@openng/optimus-ui/editor';

@Component({
  selector: 'sc-scene-p-editor',
  imports: [Editor, FormsModule],
  template: `
    <p-editor [(ngModel)]="text" [style]="{ height: '10rem' }" />
  `,
})
export class EditorScene {
  readonly text = signal('<h2>Quay 2 closed</h2><p>On <strong>Friday</strong> all sailings leave from quay 4.</p>');
}
