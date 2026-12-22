import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { bulletMeterTokens } from './bullet-meter-tokens';

/** The CSS of `ox-bullet-meter`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-bullet-meter {
    display: block;
    position: relative;
    height: dt('oxbulletmeter.root.height');
    border-radius: dt('oxbulletmeter.track.border.radius');
    background: dt('oxbulletmeter.track.background');
  }
  .ox-bullet-meter-meter {
    position: absolute;
    inset: 0;
  }
  .ox-bullet-meter-fill {
    position: absolute;
    inset: 0 auto 0 0;
    max-width: 100%;
    border-radius: dt('oxbulletmeter.fill.border.radius');
    transition: width dt('oxbulletmeter.root.transition.duration');
  }
  .ox-bullet-meter-fill-primary {
    background: dt('oxbulletmeter.primary.color');
  }
  .ox-bullet-meter-fill-secondary {
    background: dt('oxbulletmeter.secondary.color');
  }
  .ox-bullet-meter-fill-success {
    background: dt('oxbulletmeter.success.color');
  }
  .ox-bullet-meter-fill-warn {
    background: dt('oxbulletmeter.warn.color');
  }
  .ox-bullet-meter-fill-danger {
    background: dt('oxbulletmeter.danger.color');
  }
  .ox-bullet-meter-mark {
    position: absolute;
    top: calc(-1 * dt('oxbulletmeter.mark.overhang'));
    bottom: calc(-1 * dt('oxbulletmeter.mark.overhang'));
    width: dt('oxbulletmeter.mark.width');
    background: dt('oxbulletmeter.mark.background');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-bullet-meter-fill {
      transition: none;
    }
  }
`;

const classes = {
  root: 'ox-bullet-meter p-component',
  meter: 'ox-bullet-meter-meter',
  fill: ({ severity }: { severity: string }) => ['ox-bullet-meter-fill', `ox-bullet-meter-fill-${severity}`],
  mark: 'ox-bullet-meter-mark',
};

@Injectable()
export class BulletMeterStyle extends OxStyle {
  override name = 'oxbulletmeter';
  override tokens = bulletMeterTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum BulletMeterClasses {
  root = 'ox-bullet-meter',
  meter = 'ox-bullet-meter-meter',
  fill = 'ox-bullet-meter-fill',
  mark = 'ox-bullet-meter-mark',
}
