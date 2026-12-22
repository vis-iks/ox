import { Component } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { AXES, COLORS } from '../chart-options';

@Component({
  selector: 'sc-scene-p-chart-line',
  imports: [UIChart],
  template: `
    <p-chart type="line" height="17rem" [data]="data" [options]="options" />
  `,
})
export class ChartLineScene {
  readonly options = AXES;
  readonly data = { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], datasets: [{ label: 'Vlieland', data: [620, 710, 690, 840, 1180], borderColor: COLORS[0], tension: 0.35 }, { label: 'Ameland', data: [910, 880, 790, 720, 640], borderColor: COLORS[2], tension: 0.35 }] };
}
