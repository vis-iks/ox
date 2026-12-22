import { Component } from '@angular/core';
import { OxSparkline } from 'optimus-ext/sparkline';

@Component({
  selector: 'sc-scene-sparkline',
  imports: [OxSparkline],
  template: `
    <table>
      <thead>
        <tr><th>Line</th><th>Last 10 days</th><th class="number">Today</th></tr>
      </thead>
      <tbody>
        @for (line of lines; track line.name) {
          <tr>
            <td>{{ line.name }}</td>
            <td><ox-sparkline [values]="line.days" [label]="'Passengers to ' + line.name" [severity]="line.severity" /></td>
            <td class="number">{{ line.today }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; }
    th { padding: 0 0 0.5rem; text-align: left; font-weight: 400; color: var(--p-text-muted-color); }
    td { padding: 0.375rem 0; border-top: 1px solid var(--p-content-border-color); }
    .number { text-align: right; font-variant-numeric: tabular-nums; }
  `,
})
export class SparklineScene {
  readonly lines = [
    { name: 'Vlieland', days: [620, 710, 690, 840, 910, 1180, 1240, 890, 940, 1012], today: '1,012', severity: 'primary' },
    { name: 'Terschelling', days: [1490, 1520, 1610, 1580, 1700, 2210, 2340, 1820, 1790, 1864], today: '1,864', severity: 'primary' },
    { name: 'Ameland', days: [1310, 1290, 1240, 1180, 1100, 1220, 1050, 930, 880, 796], today: '796', severity: 'danger' },
  ] as const;
}
