import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';

/**
 * Basic
 * A row on your own link, with a name, a quiet line under it and what goes at its end.
 */
@Component({
  selector: 'ox-demo-row-list-basic',
  imports: [OX_ROW_LIST_IMPORTS],
  template: `
    <ul oxRowList style="max-width: 24rem">
      @for (doc of docs; track doc.title) {
        <li><a oxRow href="#" icon="pi pi-file" [name]="doc.title" [meta]="doc.author" [selected]="doc.title === open()" (click)="$event.preventDefault(); open.set(doc.title)">{{ doc.date }}</a></li>
      }
    </ul>
  `,
})
export class RowListBasicDemo {
  readonly docs = [
    { title: 'Opening the new office', author: 'Noor Bakker', date: '12 Dec' },
    { title: 'Budget for next year', author: 'Sam Jansen', date: '9 Dec' },
  ];
  readonly open = signal('Budget for next year');
}

/**
 * Your own parts
 * `oxRowStart` goes before the name; the rest of the content at the end. `dense` rows are a little lower.
 */
@Component({
  selector: 'ox-demo-row-list-parts',
  imports: [OxPersonAvatar, Tag, OX_ROW_LIST_IMPORTS],
  template: `
    <ul oxRowList style="max-width: 24rem">
      <li><button type="button" oxRow name="Noor Bakker" meta="Planning"><ox-person-avatar oxRowStart decorative name="Noor Bakker" /><p-tag value="Away" severity="warn" /></button></li>
      <li><button type="button" oxRow dense name="Everyone in Utrecht"></button></li>
    </ul>
  `,
})
export class RowListPartsDemo {}
