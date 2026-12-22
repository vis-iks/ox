import { Component } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { COLORS, RADIAL } from '../chart-options';

@Component({
  selector: 'sc-scene-p-chart-radar',
  imports: [UIChart],
  template: `
    <p-chart type="radar" height="17rem" [data]="data" [options]="options" />
  `,
})
export class ChartRadarScene {
  readonly options = RADIAL;
  readonly data = { labels: ['Speed', 'Comfort', 'Range', 'Cars', 'Quiet'], datasets: [{ label: 'Eider', data: [65, 59, 90, 81, 56], borderColor: COLORS[0], backgroundColor: COLORS[0] + '33' }, { label: 'Grutto', data: [28, 48, 40, 69, 96], borderColor: COLORS[1], backgroundColor: COLORS[1] + '33' }] };
}
