import { Component } from '@angular/core';
import { MeterGroup } from '@openng/optimus-ui/metergroup';

@Component({
  selector: 'sc-scene-p-metergroup',
  imports: [MeterGroup],
  template: `
    <p-metergroup [value]="deck" />
  `,
})
export class MetergroupScene {
  readonly deck = [{ label: 'Cars', value: 45, color: '#10b981' }, { label: 'Lorries', value: 20, color: '#0ea5e9' }, { label: 'Bicycles', value: 10, color: '#f59e0b' }];
}
