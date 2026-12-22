import { Component } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { COLORS, FROM_ZERO } from '../chart-options';

@Component({
  selector: 'sc-scene-p-chart-bar',
  imports: [UIChart],
  template: `
    <p-chart type="bar" height="17rem" [data]="data" [options]="options" />
  `,
})
export class ChartBarScene {
  readonly options = FROM_ZERO;
  readonly data = { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], datasets: [{ label: 'Outbound', data: [620, 710, 690, 840, 1180], backgroundColor: COLORS[0] }, { label: 'Return', data: [580, 640, 720, 790, 910], backgroundColor: COLORS[1] }] };
}
