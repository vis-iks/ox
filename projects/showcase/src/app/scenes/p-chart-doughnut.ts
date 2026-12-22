import { Component } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { COLORS, ROUND } from '../chart-options';

@Component({
  selector: 'sc-scene-p-chart-doughnut',
  imports: [UIChart],
  template: `
    <p-chart type="doughnut" height="17rem" [data]="data" [options]="options" />
  `,
})
export class ChartDoughnutScene {
  readonly options = { ...ROUND, cutout: '65%' };
  readonly data = { labels: ['On foot', 'Bicycle', 'Car'], datasets: [{ data: [540, 325, 210], backgroundColor: COLORS, borderWidth: 0 }] };
}
