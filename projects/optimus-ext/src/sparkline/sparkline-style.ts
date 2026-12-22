import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { sparklineTokens } from './sparkline-tokens';

/** The CSS of `ox-sparkline`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-sparkline {
    display: inline-block;
    width: dt('oxsparkline.root.width');
    height: dt('oxsparkline.root.height');
    vertical-align: middle;
    flex: none;
    color: dt('oxsparkline.primary.color');
  }
  .ox-sparkline-secondary { color: dt('oxsparkline.secondary.color'); }
  .ox-sparkline-success { color: dt('oxsparkline.success.color'); }
  .ox-sparkline-warn { color: dt('oxsparkline.warn.color'); }
  .ox-sparkline-danger { color: dt('oxsparkline.danger.color'); }
  .ox-sparkline-svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ox-sparkline-line {
    fill: none;
    stroke: currentColor;
    stroke-width: dt('oxsparkline.line.width');
    stroke-linejoin: round;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .ox-sparkline-area {
    fill: currentColor;
    fill-opacity: dt('oxsparkline.area.opacity');
    stroke: none;
  }
  .ox-sparkline-bar { fill: currentColor; }
  /* Zero-length round-capped paths: dots that stay round however the SVG is stretched. */
  .ox-sparkline-ring,
  .ox-sparkline-marker {
    fill: none;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .ox-sparkline-ring {
    stroke: dt('oxsparkline.marker.ring.color');
    stroke-width: dt('oxsparkline.marker.ring.size');
  }
  .ox-sparkline-marker {
    stroke: currentColor;
    stroke-width: dt('oxsparkline.marker.size');
  }
  .ox-sparkline-marker-min { stroke: dt('oxsparkline.marker.min.color'); }
`;

const classes = {
  root: ({ instance }: { instance: { severity(): string } }) => [
    'ox-sparkline p-component',
    { [`ox-sparkline-${instance.severity()}`]: instance.severity() !== 'primary' },
  ],
  svg: 'ox-sparkline-svg',
  line: 'ox-sparkline-line',
  area: 'ox-sparkline-area',
  bar: 'ox-sparkline-bar',
  ring: 'ox-sparkline-ring',
  marker: 'ox-sparkline-marker',
  markerMin: 'ox-sparkline-marker ox-sparkline-marker-min',
};

@Injectable()
export class SparklineStyle extends OxStyle {
  override name = 'oxsparkline';
  override tokens = sparklineTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SparklineClasses {
  root = 'ox-sparkline',
  svg = 'ox-sparkline-svg',
  line = 'ox-sparkline-line',
  area = 'ox-sparkline-area',
  bar = 'ox-sparkline-bar',
  ring = 'ox-sparkline-ring',
  marker = 'ox-sparkline-marker',
}
