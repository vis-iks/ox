import { Component } from '@angular/core';
import { OxJsonTree } from 'optimus-ext/json-tree';

@Component({
  selector: 'sc-scene-json-tree',
  imports: [OxJsonTree],
  template: `<ox-json-tree [value]="report" ariaLabel="Position report" [initialDepth]="2" />`,
})
export class JsonTreeScene {
  readonly report = {
    ship: 'Eider',
    underWay: true,
    position: { lat: 53.2281, lon: 5.1934 },
    speed: 11.8,
    next: { port: 'Vlieland', eta: '10:45', berth: null },
    alarms: [],
  };
}
