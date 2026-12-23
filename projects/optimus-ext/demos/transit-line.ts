import { Component } from '@angular/core';
import { OxTransitLine, OxTransitPlatform, OxTransitTime, TRANSIT_MODES } from 'optimus-ext/transit-line';

/**
 * Basic
 * The vehicle picks the icon and the colour; without a line it is named itself.
 */
@Component({
  selector: 'ox-demo-transit-line-basic',
  imports: [OxTransitLine],
  styles: `div { display: flex; flex-wrap: wrap; gap: 0.5rem; }`,
  template: `
    <div>
      <ox-transit-line mode="train" line="Intercity" />
      <ox-transit-line mode="metro" line="51" />
      <ox-transit-line mode="tram" line="2" />
      <ox-transit-line mode="bus" line="N44" />
      <ox-transit-line mode="ferry" line="F3" />
      <ox-transit-line mode="plane" line="KL 1009" />
      <ox-transit-line mode="walk" line="6 min" />
    </div>
  `,
})
export class TransitLineBasicDemo {}

/**
 * All vehicles
 * Named, small, and as an icon alone.
 */
@Component({
  selector: 'ox-demo-transit-line-modes',
  imports: [OxTransitLine],
  styles: `:host { display: grid; gap: 0.75rem; } div { display: flex; flex-wrap: wrap; gap: 0.5rem; }`,
  template: `
    <div>
      @for (mode of modes; track mode) {
        <ox-transit-line [mode]="mode" />
      }
    </div>
    <div>
      @for (mode of modes; track mode) {
        <ox-transit-line [mode]="mode" size="small" />
      }
    </div>
    <div>
      @for (mode of modes; track mode) {
        <ox-transit-line [mode]="mode" iconOnly />
      }
    </div>
  `,
})
export class TransitLineModesDemo {
  readonly modes = TRANSIT_MODES;
}

/**
 * Colours of the lines
 * `color` is the line's own, as timetable feeds give it; the text on it is black or white, whichever reads best. A cancelled one loses its colour.
 */
@Component({
  selector: 'ox-demo-transit-line-colours',
  imports: [OxTransitLine],
  styles: `div { display: flex; flex-wrap: wrap; gap: 0.5rem; }`,
  template: `
    <div>
      <ox-transit-line mode="metro" line="A" color="#009a44" />
      <ox-transit-line mode="metro" line="B" color="FFD400" />
      <ox-transit-line mode="metro" line="C" color="#e30613" />
      <ox-transit-line mode="metro" line="D" color="#4cb8e8" />
      <ox-transit-line mode="metro" line="E" color="#003a78" />
      <ox-transit-line mode="train" line="Sprinter" cancelled />
    </div>
  `,
})
export class TransitLineColoursDemo {}

/**
 * Times and platforms
 * `ox-transit-time` is a time with its delay, `ox-transit-platform` a platform with the planned one struck through when it changed.
 */
@Component({
  selector: 'ox-demo-transit-line-times',
  imports: [OxTransitPlatform, OxTransitTime],
  styles: `div { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; margin-block: 0.75rem; }`,
  template: `
    <div>
      <ox-transit-time [time]="{ planned: '08:12' }" />
      <ox-transit-time [time]="{ planned: '08:18', delay: 4 }" />
      <ox-transit-time [time]="{ planned: '08:27', delay: -1 }" />
      <ox-transit-time [time]="{ planned: '08:42' }" cancelled />
    </div>
    <div>
      <ox-transit-platform platform="4" />
      <ox-transit-platform platform="13a" showLabel />
      <ox-transit-platform platform="12" planned="11" />
      <ox-transit-platform platform="12" planned="11" showLabel />
    </div>
  `,
})
export class TransitLineTimesDemo {}
