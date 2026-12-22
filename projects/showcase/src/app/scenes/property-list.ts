import { Component } from '@angular/core';
import { OxPropertyList, type PropertySection } from 'optimus-ext/property-list';

@Component({
  selector: 'sc-scene-property-list',
  imports: [OxPropertyList],
  template: `<ox-property-list [sections]="sections" labelWidth="8rem" />`,
})
export class PropertyListScene {
  readonly sections: readonly PropertySection[] = [
    {
      heading: 'Eider',
      items: [
        { label: 'Captain', icon: 'pi pi-user', value: 'Ines Carvalho' },
        { label: 'Home port', icon: 'pi pi-map-marker', value: 'Harlingen' },
        { label: 'Carries', chips: [{ label: 'cars' }, { label: 'bicycles' }, { label: 'freight' }] },
      ],
    },
    {
      heading: 'Register',
      items: [
        { label: 'Ship number', value: 'NK-0041', kind: 'mono' },
        { label: 'Length', value: 68, note: 'm' },
        { label: 'Built', value: 2019 },
      ],
    },
  ];
}
