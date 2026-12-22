import { Component } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';

@Component({
  selector: 'sc-scene-p-tag',
  imports: [Tag],
  template: `
    <p-tag value="New" />
    <p-tag value="On time" severity="success" icon="pi pi-check" />
    <p-tag value="Delayed" severity="warn" />
    <p-tag value="Full" severity="danger" [rounded]="true" />
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  `,
})
export class TagScene {}
