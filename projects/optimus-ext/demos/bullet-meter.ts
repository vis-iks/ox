import { Component } from '@angular/core';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';

/**
 * Basic
 * A value against a target on a scale to `max`: the fill is green up to the target, amber up to the limit and red past it.
 */
@Component({
  selector: 'ox-demo-bullet-meter-basic',
  imports: [OxBulletMeter],
  template: `
    <ox-bullet-meter [value]="62" [target]="80" label="Storage used" />
    <ox-bullet-meter [value]="91" [target]="80" label="Storage used" />
    <ox-bullet-meter [value]="104" [target]="80" label="Storage used" />
  `,
})
export class BulletMeterBasicDemo {}

/**
 * Own scale and text
 * `max` sets the end of the bar, `severity` overrides the band, and `valueText` or `formatter` change what a screen reader hears.
 */
@Component({
  selector: 'ox-demo-bullet-meter-text',
  imports: [OxBulletMeter],
  template: `
    <ox-bullet-meter [value]="8400" [target]="10000" [max]="12000" severity="primary" label="Steps today" [formatter]="steps" />
    <ox-bullet-meter [value]="111" [target]="100" [max]="150" label="Price" valueText="111 % of face value" />
  `,
})
export class BulletMeterTextDemo {
  readonly steps = (value: number): string => `${value} steps`;
}
