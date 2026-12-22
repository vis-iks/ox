import { Component } from '@angular/core';
import { OxSparkline } from 'optimus-ext/sparkline';

const REQUESTS = [120, 132, 101, 134, 190, 230, 210, 180, 240, 260];

/**
 * Basic
 * A word-sized line trend with a spoken summary built from the values; `label` names the series.
 */
@Component({
  selector: 'ox-demo-sparkline-basic',
  imports: [OxSparkline],
  template: `<ox-sparkline [values]="values" label="Requests, last hour" />`,
})
export class SparklineBasicDemo {
  readonly values = REQUESTS;
}

/**
 * Area and bars
 * `kind` draws a filled area or one bar per value, `markers` flags the lowest and highest point and `severity` sets the colour.
 */
@Component({
  selector: 'ox-demo-sparkline-kinds',
  imports: [OxSparkline],
  template: `
    <ox-sparkline [values]="values" label="Requests, last hour" kind="area" markers />
    <ox-sparkline [values]="values" label="Errors, last hour" kind="bar" severity="danger" />
  `,
})
export class SparklineKindsDemo {
  readonly values = REQUESTS;
}

/**
 * Fixed range
 * `domain` fixes the vertical range (here a percentage), so two sparklines can be compared; a `null` value is a gap.
 */
@Component({
  selector: 'ox-demo-sparkline-domain',
  imports: [OxSparkline],
  template: `<ox-sparkline [values]="values" label="Disk usage" [domain]="[0, 100]" severity="warn" />`,
})
export class SparklineDomainDemo {
  readonly values = [62, 64, 63, null, null, 71, 74, 78, 80];
}
