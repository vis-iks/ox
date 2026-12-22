import { Component } from '@angular/core';
import { Breadcrumb } from '@openng/optimus-ui/breadcrumb';

@Component({
  selector: 'sc-scene-p-breadcrumb',
  imports: [Breadcrumb],
  template: `
    <p-breadcrumb [home]="{ icon: 'pi pi-home' }" [model]="[{ label: 'Fleet' }, { label: 'Eider' }, { label: 'Safety plan' }]" />
  `,
})
export class BreadcrumbScene {}
