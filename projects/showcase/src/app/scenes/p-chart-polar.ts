import { Component } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { COLORS, RADIAL } from '../chart-options';

@Component({
  selector: 'sc-scene-p-chart-polar',
  imports: [UIChart],
  template: `
    <p-chart type="polarArea" height="17rem" [data]="data" [options]="options" />
  `,
})
export class ChartPolarScene {
  readonly options = RADIAL;
  readonly data = { labels: ['Eider', 'Grutto', 'Scholekster', 'Wulp'], datasets: [{ data: [11, 16, 7, 13], backgroundColor: COLORS, borderWidth: 0 }] };
}
