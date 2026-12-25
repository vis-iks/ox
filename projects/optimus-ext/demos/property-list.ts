import { Component, signal } from '@angular/core';
import { OxPropertyList, OxPropertyValue, type PropertySection } from 'optimus-ext/property-list';

const SECTIONS: readonly PropertySection[] = [
  {
    items: [
      { label: 'Owner', icon: 'pi pi-user', value: 'Ada Lovelace' },
      { label: 'Contact', icon: 'pi pi-envelope', value: 'ada@example.com', href: 'mailto:ada@example.com' },
      { id: 'status', label: 'Status', value: 'Open' },
      { label: 'Labels', chips: [{ label: 'billing' }, { label: 'urgent', severity: 'danger' }, { label: 'eu' }, { label: 'vip' }] },
      { label: 'Priority', value: undefined },
    ],
  },
  {
    heading: 'Technical',
    items: [
      { label: 'Request id', value: '9f2c41e8-7a5b-4c3d', kind: 'mono' },
      { label: 'Size', value: 42, note: 'MB' },
      { label: 'Region', value: 'eu-west-1', more: true },
    ],
  },
];

/**
 * Basic
 * Rows of label and value in sections: icon, link, chips with a *+N*, a monospace value with a copy button, and a toggle for rows marked `more`.
 */
@Component({
  selector: 'ox-demo-property-list-basic',
  imports: [OxPropertyList],
  template: `<ox-property-list [sections]="sections" labelWidth="7rem" (onCopy)="copied.set($event.text)" />`,
})
export class PropertyListBasicDemo {
  readonly sections = SECTIONS;
  readonly copied = signal('');
}

/**
 * Template
 * `oxPropertyValue` replaces the value of the row with that `id`, for a property that is edited in place.
 */
@Component({
  selector: 'ox-demo-property-list-template',
  imports: [OxPropertyList, OxPropertyValue],
  template: `
    <ox-property-list [sections]="sections">
      <ng-template oxPropertyValue="status"><select aria-label="Status"><option>Open</option><option>Closed</option></select></ng-template>
    </ox-property-list>
  `,
})
export class PropertyListTemplateDemo {
  readonly sections = SECTIONS.slice(0, 1);
}
