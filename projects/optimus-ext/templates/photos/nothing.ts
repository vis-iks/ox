import { Component, input } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';

/** Nothing here yet, and what to do about it. */
@Component({
  selector: 'ox-photos-nothing',
  imports: [OxEmptyState],
  template: `<ox-empty-state [icon]="icon()" [title]="title()" [text]="text()"><ng-content /></ox-empty-state>`,
  styles: `:host { display: grid; min-height: 18rem; place-content: center; }`,
})
export class Nothing {
  readonly icon = input('pi pi-images');
  readonly title = input.required<string>();
  readonly text = input('');
}
