import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';

@Component({
  selector: 'sc-scene-p-selectbutton',
  imports: [FormsModule, SelectButton],
  template: `
    <p-selectbutton [options]="views" [(ngModel)]="view" [allowEmpty]="false" />
  `,
})
export class SelectbuttonScene {
  readonly views = ['Day', 'Week', 'Month'];
  readonly view = signal('Week');
}
