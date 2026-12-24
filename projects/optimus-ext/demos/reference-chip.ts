import { Component } from '@angular/core';
import { OxReferenceChip } from 'optimus-ext/reference-chip';

/**
 * Basic
 * Inside a sentence, on links of your own. The icon's colour is the state, and `status` says it in words.
 */
@Component({
  selector: 'ox-demo-reference-chip-basic',
  imports: [OxReferenceChip],
  template: `
    <p style="margin: 0; line-height: 2">
      The search box jumped, see <a oxReferenceChip href="#42" icon="pi pi-check-circle" severity="success" status="Closed" label="Search box jumps on focus" number="#42" (click)="$event.preventDefault()"></a>.
      What is left is in <a oxReferenceChip href="#57" icon="pi pi-circle" severity="info" status="Open" label="Keep the search at the top" number="#57" (click)="$event.preventDefault()"></a>
      and the <a oxReferenceChip href="#plan" icon="pi pi-file" label="Plan for spring" (click)="$event.preventDefault()"></a>.
    </p>
  `,
})
export class ReferenceChipBasicDemo {}
