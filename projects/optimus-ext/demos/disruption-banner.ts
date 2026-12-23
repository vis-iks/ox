import { Component } from '@angular/core';
import { type Disruption, OxDisruptionBanner, OxDisruptionBannerItem } from 'optimus-ext/disruption-banner';

const DISRUPTIONS: readonly Disruption[] = [
  { id: 'lift', title: 'Amsterdam Zuid', detail: 'The lift to platform 1 is out of order', severity: 'info' },
  { id: 'signal', title: 'Utrecht Centraal – Amersfoort Centraal', detail: 'No trains until 10:30 because of a signal failure', severity: 'danger' },
  { id: 'works', title: 'Leiden Centraal – Den Haag Centraal', detail: 'Buses instead of trains, 20 minutes longer', severity: 'warn' },
  { id: 'crowd', title: 'Rotterdam Blaak', detail: 'Very busy because of the market', severity: 'info' },
];

/**
 * Basic
 * The worst first, two of them, and the rest behind a button.
 */
@Component({
  selector: 'ox-demo-disruption-banner-basic',
  imports: [OxDisruptionBanner],
  template: `<ox-disruption-banner [items]="items" />`,
})
export class DisruptionBannerBasicDemo {
  readonly items = DISRUPTIONS;
}

/**
 * Severities
 * The box has the colour of the worst disruption in it.
 */
@Component({
  selector: 'ox-demo-disruption-banner-severities',
  imports: [OxDisruptionBanner],
  styles: `:host { display: grid; gap: 0.75rem; }`,
  template: `
    @for (item of items; track item.id) {
      <ox-disruption-banner [items]="[item]" />
    }
  `,
})
export class DisruptionBannerSeveritiesDemo {
  readonly items = DISRUPTIONS.slice(0, 3);
}

/**
 * Links and own content
 * `href` makes the title a link, and the template draws a disruption yourself.
 */
@Component({
  selector: 'ox-demo-disruption-banner-own',
  imports: [OxDisruptionBanner, OxDisruptionBannerItem],
  styles: `:host { display: grid; gap: 0.75rem; }`,
  template: `
    <ox-disruption-banner [items]="linked" (onSelect)="$event.originalEvent.preventDefault()" />
    <ox-disruption-banner [items]="items">
      <ng-template oxDisruptionBannerItem let-item><strong>{{ item.title }}</strong> until 18:00</ng-template>
    </ox-disruption-banner>
  `,
})
export class DisruptionBannerOwnDemo {
  readonly linked: readonly Disruption[] = [{ ...DISRUPTIONS[2], href: '#works' }];
  readonly items = [DISRUPTIONS[2]];
}
