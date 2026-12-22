import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Toolbar } from '@openng/optimus-ui/toolbar';

@Component({
  selector: 'sc-scene-p-toolbar',
  imports: [Button, Toolbar],
  template: `
    <p-toolbar>
      <ng-template #start><p-button icon="pi pi-plus" [text]="true" severity="secondary" ariaLabel="New" /><p-button icon="pi pi-print" [text]="true" severity="secondary" ariaLabel="Print" /></ng-template>
      <ng-template #center><strong>Sailings</strong></ng-template>
      <ng-template #end><p-button label="Publish" size="small" /></ng-template>
    </p-toolbar>
  `,
})
export class ToolbarScene {}
