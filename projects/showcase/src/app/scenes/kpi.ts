import { Component } from '@angular/core';
import { OxKpi, type OxKpiDelta } from 'optimus-ext/kpi';

@Component({
  selector: 'sc-scene-kpi',
  imports: [OxKpi],
  template: `
    <ox-kpi label="Passengers today" value="3,672" [delta]="more" comparison="vs last Friday" [trend]="passengers" />
    <ox-kpi label="Average delay" value="7.4" unit="min" [delta]="later" comparison="vs last Friday" [trend]="delays" />
  `,
  styles: ':host { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }',
})
export class KpiScene {
  readonly more: OxKpiDelta = { text: '+6.2 %', direction: 'up', tone: 'good' };
  readonly later: OxKpiDelta = { text: '+2.1 min', direction: 'up', tone: 'bad' };
  readonly passengers = [3120, 3180, 3410, 3290, 3360, 3458, 3672];
  readonly delays = [4.8, 5.1, 4.2, 4.6, 5.3, 6.1, 7.4];
}
