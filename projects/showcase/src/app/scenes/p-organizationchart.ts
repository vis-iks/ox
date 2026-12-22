import { Component } from '@angular/core';
import type { TreeNode } from '@openng/optimus-ui/api';
import { OrganizationChart } from '@openng/optimus-ui/organizationchart';

@Component({
  selector: 'sc-scene-p-organizationchart',
  imports: [OrganizationChart],
  template: `
    <p-organization-chart [value]="crew" [collapsible]="true" />
  `,
  styles: `
    :host { display: grid; justify-items: center; overflow-x: auto; }
  `,
})
export class OrganizationchartScene {
  readonly crew: TreeNode[] = [{ label: 'Captain', expanded: true, children: [{ label: 'First mate', expanded: true, children: [{ label: 'Deck' }, { label: 'Lookout' }] }, { label: 'Engineer' }] }];
}
