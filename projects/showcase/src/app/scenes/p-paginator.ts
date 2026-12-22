import { Component, signal } from '@angular/core';
import { Paginator } from '@openng/optimus-ui/paginator';

@Component({
  selector: 'sc-scene-p-paginator',
  imports: [Paginator],
  template: `
    <p-paginator [first]="first()" [rows]="10" [totalRecords]="120" [rowsPerPageOptions]="[10, 20, 50]" (onPageChange)="first.set($event.first ?? 0)" />
  `,
})
export class PaginatorScene {
  readonly first = signal(20);
}
