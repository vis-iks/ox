import { Component } from '@angular/core';
import { PickList } from '@openng/optimus-ui/picklist';

@Component({
  selector: 'sc-scene-p-picklist',
  imports: [PickList],
  template: `
    <p-picklist [source]="ashore" [target]="aboard" [dragdrop]="true" [responsive]="true" breakpoint="600px" sourceHeader="Ashore" targetHeader="Aboard">
      <ng-template #item let-person>{{ person }}</ng-template>
    </p-picklist>
  `,
})
export class PicklistScene {
  readonly ashore = ['Femke Jansen', 'Ruben Smit', 'Sanne Visser'];
  readonly aboard = ['Ines Carvalho', 'Tom de Vries'];
}
