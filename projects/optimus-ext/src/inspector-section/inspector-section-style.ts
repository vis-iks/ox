import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { inspectorSectionTokens } from './inspector-section-tokens';

/** The CSS of `ox-inspector-section`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-inspector-section { display: block; border-top: 1px solid dt('oxinspectorsection.root.borderColor'); }
  .ox-inspector-section-heading { margin: 0; font-size: inherit; font-weight: inherit; }
  .ox-inspector-section-toggle {
    display: flex;
    align-items: center;
    gap: dt('oxinspectorsection.heading.gap');
    box-sizing: border-box;
    width: 100%;
    padding: dt('oxinspectorsection.heading.paddingY') dt('oxinspectorsection.heading.paddingX');
    border: 0;
    background: none;
    color: dt('oxinspectorsection.heading.color');
    font: inherit;
    font-size: dt('oxinspectorsection.heading.fontSize');
    font-weight: dt('oxinspectorsection.heading.fontWeight');
    letter-spacing: 0.04em;
    text-align: left;
    text-transform: uppercase;
    cursor: pointer;
  }
  .ox-inspector-section-toggle:hover { color: dt('oxinspectorsection.heading.hoverColor'); }
  .ox-inspector-section-toggle:focus-visible { outline: 2px solid dt('oxinspectorsection.root.focusRingColor'); outline-offset: -2px; }
  .ox-inspector-section-icon { font-size: 0.6875rem; }
  .ox-inspector-section-count { margin-left: auto; font-variant-numeric: tabular-nums; font-weight: dt('oxinspectorsection.count.fontWeight'); }
  .ox-inspector-section-body { padding: dt('oxinspectorsection.body.padding'); }
  .ox-inspector-section-body[hidden] { display: none; }
`;

const classes = {
  root: 'ox-inspector-section p-component',
  heading: 'ox-inspector-section-heading',
  toggle: 'ox-inspector-section-toggle',
  icon: 'ox-inspector-section-icon',
  label: 'ox-inspector-section-label',
  count: 'ox-inspector-section-count',
  body: 'ox-inspector-section-body',
};

@Injectable()
export class InspectorSectionStyle extends OxStyle {
  override name = 'oxinspectorsection';
  override tokens = inspectorSectionTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum InspectorSectionClasses {
  root = 'ox-inspector-section',
  heading = 'ox-inspector-section-heading',
  toggle = 'ox-inspector-section-toggle',
  icon = 'ox-inspector-section-icon',
  label = 'ox-inspector-section-label',
  count = 'ox-inspector-section-count',
  body = 'ox-inspector-section-body',
}
