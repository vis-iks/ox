import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { sideSheetTokens } from './side-sheet-tokens';

/** The CSS of `ox-side-sheet`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-side-sheet {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    box-sizing: border-box;
    --ox-side-sheet-default: dt('oxsidesheet.root.width');
    width: var(--ox-side-sheet-width, var(--ox-side-sheet-default));
    min-height: 0;
    border-right: 1px solid dt('oxsidesheet.root.borderColor');
    background: dt('oxsidesheet.root.background');
    overflow: clip;
    color: dt('oxsidesheet.root.color');
    transition: width dt('oxsidesheet.fold.duration') dt('oxsidesheet.fold.easing'), border-width dt('oxsidesheet.fold.duration');
  }
  .ox-side-sheet-end {
    --ox-side-sheet-default: dt('oxsidesheet.root.endWidth');
    border-right: 0;
    border-left: 1px solid dt('oxsidesheet.root.borderColor');
  }
  /* Folding: the edge moves over the content, which keeps its width until the panel is open or gone. */
  .ox-side-sheet > * { min-width: 0; transition: min-width dt('oxsidesheet.fold.duration') step-end; }
  .ox-side-sheet-folded:not(.ox-side-sheet-phone) {
    width: 0 !important;
    min-width: 0 !important;
    border-width: 0;
    overflow: clip;
    visibility: hidden;
    transition: width dt('oxsidesheet.fold.duration') dt('oxsidesheet.fold.easing'), border-width dt('oxsidesheet.fold.duration'), visibility 0s linear dt('oxsidesheet.fold.duration');
  }
  .ox-side-sheet-folded:not(.ox-side-sheet-phone) > * { min-width: var(--ox-side-sheet-width, var(--ox-side-sheet-default)); transition: none; }
  .ox-side-sheet-head {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: dt('oxsidesheet.head.gap');
    min-height: dt('oxsidesheet.head.minHeight');
    padding: dt('oxsidesheet.head.padding');
    border-bottom: 1px solid dt('oxsidesheet.root.borderColor');
  }
  .ox-side-sheet:focus { outline: none; }
  /* A head of your own (a search box) belongs to what is under it: no line between them. */
  .ox-side-sheet-head-own { padding: dt('oxsidesheet.head.ownPadding'); border-bottom: 0; }
  .ox-side-sheet-head > .ox-side-sheet-actions:not(:has(*)) { display: none; }
  .ox-side-sheet-head > :first-child { flex: 1 1 auto; min-width: 0; }
  .ox-side-sheet-actions { display: flex; flex: none; align-items: center; gap: 0.125rem; }
  .ox-side-sheet-title {
    margin: 0;
    overflow: hidden;
    font-size: dt('oxsidesheet.title.fontSize');
    font-weight: dt('oxsidesheet.title.fontWeight');
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-side-sheet-title:focus { outline: none; }
  .ox-side-sheet-title:focus-visible {
    outline: 2px solid dt('oxsidesheet.root.focusRingColor');
    outline-offset: -2px;
    border-radius: dt('oxsidesheet.root.focusRingRadius');
  }
  .ox-side-sheet-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: dt('oxsidesheet.body.gap');
    min-height: 0;
    padding: dt('oxsidesheet.body.padding');
    overflow: auto;
  }
  .ox-side-sheet-phone {
    position: absolute;
    /* Over what comes after it in the page: the map of ox-map-shell. */
    z-index: dt('oxsidesheet.sheet.zIndex');
    right: 0;
    bottom: 0;
    left: 0;
    width: auto;
    max-height: 92%;
    overflow: hidden;
    border-top: 1px solid dt('oxsidesheet.root.borderColor');
    border-right: 0;
    border-left: 0;
    border-radius: dt('oxsidesheet.sheet.borderRadius') dt('oxsidesheet.sheet.borderRadius') 0 0;
    box-shadow: dt('oxsidesheet.sheet.shadow');
    transition: height 0.2s ease;
  }
  .ox-side-sheet-dragging { transition: none; }
  .ox-side-sheet-phone .ox-side-sheet-head { padding-top: 0; border-bottom-color: transparent; }
  .ox-side-sheet-grip {
    display: grid;
    flex: none;
    place-items: center;
    width: 100%;
    height: dt('oxsidesheet.grip.height');
    padding: 0;
    border: 0;
    background: transparent;
    cursor: ns-resize;
    touch-action: none;
  }
  .ox-side-sheet-grip:focus-visible { outline: 2px solid dt('oxsidesheet.root.focusRingColor'); outline-offset: -2px; }
  .ox-side-sheet-grip-bar {
    width: dt('oxsidesheet.grip.barWidth');
    height: 0.25rem;
    border-radius: 0.125rem;
    background: dt('oxsidesheet.grip.barColor');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-side-sheet, .ox-side-sheet > *, .ox-side-sheet-folded:not(.ox-side-sheet-phone) { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { phone(): boolean; folded(): boolean; side(): string; dragging(): boolean } }) => [
    'ox-side-sheet p-component',
    {
      'ox-side-sheet-phone': instance.phone(),
      'ox-side-sheet-folded': instance.folded(),
      'ox-side-sheet-end': instance.side() === 'end',
      'ox-side-sheet-dragging': instance.dragging(),
    },
  ],
  grip: 'ox-side-sheet-grip',
  gripBar: 'ox-side-sheet-grip-bar',
  head: ({ own }: { own?: boolean }) => ['ox-side-sheet-head', { 'ox-side-sheet-head-own': own }],
  title: 'ox-side-sheet-title',
  actions: 'ox-side-sheet-actions',
  button: 'ox-side-sheet-button',
  body: 'ox-side-sheet-body',
};

@Injectable()
export class SideSheetStyle extends OxStyle {
  override name = 'oxsidesheet';
  override tokens = sideSheetTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SideSheetClasses {
  root = 'ox-side-sheet',
  grip = 'ox-side-sheet-grip',
  gripBar = 'ox-side-sheet-grip-bar',
  head = 'ox-side-sheet-head',
  title = 'ox-side-sheet-title',
  actions = 'ox-side-sheet-actions',
  button = 'ox-side-sheet-button',
  body = 'ox-side-sheet-body',
}
