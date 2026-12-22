import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { inspectorTokens } from './inspector-tokens';

/** The CSS of `ox-inspector`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-inspector {
    display: flex;
    flex: 0 0 var(--ox-inspector-width, dt('oxinspector.root.width'));
    flex-direction: column;
    box-sizing: border-box;
    width: var(--ox-inspector-width, dt('oxinspector.root.width'));
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-left: 1px solid dt('oxinspector.root.borderColor');
    background: dt('oxinspector.root.background');
    color: dt('oxinspector.root.color');
  }
  .ox-inspector-header {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: dt('oxinspector.header.gap');
    padding: dt('oxinspector.header.padding');
  }
  .ox-inspector-heading { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0.125rem; min-width: 0; }
  .ox-inspector-title {
    margin: 0;
    font-size: dt('oxinspector.title.fontSize');
    font-weight: dt('oxinspector.title.fontWeight');
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .ox-inspector-subtitle {
    color: dt('oxinspector.subtitle.color');
    font-size: dt('oxinspector.subtitle.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-inspector-status:not(:empty) { display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.25rem; }
  .ox-inspector-nav { display: flex; flex: none; gap: 0.25rem; }
  .ox-inspector-actions:not(:empty) {
    display: flex;
    flex-wrap: wrap;
    gap: dt('oxinspector.actions.gap');
    padding: dt('oxinspector.actions.padding');
  }
  .ox-inspector-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .ox-inspector-foot { display: block; }

  /* Narrower than the wide layout: over the content's right edge (the parent is positioned), not beside it. */
  .ox-inspector-overlay {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 5;
    width: min(var(--ox-inspector-width, dt('oxinspector.root.width')), 92%);
    box-shadow: dt('oxinspector.root.shadow');
  }

  /* Phone: a bottom sheet over the window. */
  .ox-inspector-phone {
    position: fixed;
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 30;
    width: auto;
    height: var(--ox-inspector-sheet-height, 45dvh);
    max-height: 88dvh;
    border-top: 1px solid dt('oxinspector.root.borderColor');
    border-left: 0;
    border-radius: dt('oxinspector.sheet.borderRadius') dt('oxinspector.sheet.borderRadius') 0 0;
    transition: height 0.2s ease;
  }
  .ox-inspector-dragging { transition: none; user-select: none; }
  .ox-inspector-phone .ox-inspector-header { padding-top: 1.25rem; cursor: grab; touch-action: none; user-select: none; }
  .ox-inspector-grabber {
    position: absolute;
    top: 0;
    left: 50%;
    width: 3rem;
    height: 1.25rem;
    margin-left: -1.5rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .ox-inspector-grabber::before {
    position: absolute;
    top: 0.5rem;
    right: 0.25rem;
    left: 0.25rem;
    height: 0.25rem;
    border-radius: 2px;
    background: dt('oxinspector.grabber.color');
    content: '';
  }
  .ox-inspector-grabber:focus-visible {
    outline: 2px solid dt('oxinspector.root.focusRingColor');
    outline-offset: -2px;
    border-radius: dt('oxinspector.root.focusRingRadius');
  }
  /* Peeking: the header alone, what is under it out of the way. */
  .ox-inspector-peek .ox-inspector-actions,
  .ox-inspector-peek .ox-inspector-body { visibility: hidden; }
  @media (prefers-reduced-motion: reduce) {
    .ox-inspector-phone { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { phone(): boolean; overlay(): boolean; dragging(): boolean; size(): string } }) => [
    'ox-inspector p-component',
    {
      'ox-inspector-overlay': instance.overlay() || instance.phone(),
      'ox-inspector-phone': instance.phone(),
      'ox-inspector-dragging': instance.dragging(),
      'ox-inspector-peek': instance.phone() && instance.size() === 'peek',
    },
  ],
  header: 'ox-inspector-header',
  grabber: 'ox-inspector-grabber',
  heading: 'ox-inspector-heading',
  title: 'ox-inspector-title',
  subtitle: 'ox-inspector-subtitle',
  status: 'ox-inspector-status',
  nav: 'ox-inspector-nav',
  button: 'ox-inspector-button',
  actions: 'ox-inspector-actions',
  body: 'ox-inspector-body',
  foot: 'ox-inspector-foot',
};

@Injectable()
export class InspectorStyle extends OxStyle {
  override name = 'oxinspector';
  override tokens = inspectorTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum InspectorClasses {
  root = 'ox-inspector',
  header = 'ox-inspector-header',
  grabber = 'ox-inspector-grabber',
  heading = 'ox-inspector-heading',
  title = 'ox-inspector-title',
  subtitle = 'ox-inspector-subtitle',
  status = 'ox-inspector-status',
  nav = 'ox-inspector-nav',
  button = 'ox-inspector-button',
  actions = 'ox-inspector-actions',
  body = 'ox-inspector-body',
  foot = 'ox-inspector-foot',
}
