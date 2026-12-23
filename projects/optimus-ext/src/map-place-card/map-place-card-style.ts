import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapPlaceCardTokens } from './map-place-card-tokens';

/** The CSS of `ox-map-place-card`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-place-card {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-width: 0;
    overflow: hidden;
    border: 1px solid dt('oxmapplacecard.root.borderColor');
    border-radius: dt('oxmapplacecard.root.borderRadius');
    background: dt('oxmapplacecard.root.background');
    color: dt('oxmapplacecard.root.color');
    box-shadow: dt('oxmapplacecard.root.shadow');
  }
  /* In a side sheet it is the page of the place: the sheet is its frame, and the photo runs to its edges. */
  .ox-side-sheet-body > .ox-map-place-card, .ox-side-sheet-body > * > .ox-map-place-card { flex: none; margin: -0.75rem -1rem -1rem; border: 0; border-radius: 0; background: none; box-shadow: none; }
  .ox-map-place-card-compact { width: dt('oxmapplacecard.root.compactWidth'); max-width: 100%; }
  .ox-map-place-card-photo { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: dt('oxmapplacecard.meta.background'); }
  .ox-map-place-card-head { display: flex; align-items: center; gap: 0.75rem; padding: dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxmapplacecard.icon.size');
    height: dt('oxmapplacecard.icon.size');
    border-radius: 50%;
    background: var(--ox-place-color, dt('oxmapplacecard.icon.background'));
    color: dt('oxmapplacecard.icon.color');
  }
  .ox-map-place-card-heading { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-map-place-card-title { margin: 0; font-size: dt('oxmapplacecard.title.fontSize'); font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
  .ox-map-place-card-full .ox-map-place-card-title { font-size: dt('oxmapplacecard.title.fullFontSize'); }
  .ox-map-place-card-title a { color: inherit; text-decoration: none; }
  .ox-map-place-card-title a:hover { text-decoration: underline; }
  .ox-map-place-card-subtitle { color: dt('oxmapplacecard.meta.color'); font-size: dt('oxmapplacecard.meta.fontSize'); }
  .ox-map-place-card-tools { display: flex; flex: none; align-items: center; }
  .ox-map-place-card-body { display: flex; flex-direction: column; padding: 0 dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-fact { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; min-width: 0; min-height: dt('oxmapplacecard.fact.minHeight'); padding-block: 0.375rem; font-size: dt('oxmapplacecard.fact.fontSize'); line-height: 1.35; }
  /* A list of facts, as a table has rows; a popup is too small for lines. */
  .ox-map-place-card-full .ox-map-place-card-fact + .ox-map-place-card-fact { border-top: 1px solid dt('oxmapplacecard.root.borderColor'); }
  .ox-map-place-card-compact .ox-map-place-card-fact { min-height: 2rem; padding-block: 0; }
  .ox-map-place-card-fact > .pi { flex: none; width: 1.25rem; color: dt('oxmapplacecard.meta.color'); font-size: 1.125rem; text-align: center; }
  .ox-map-place-card-fact a { color: dt('oxmapplacecard.fact.linkColor'); text-decoration: none; }
  .ox-map-place-card-fact a:hover { text-decoration: underline; }
  .ox-map-place-card-fact p-button { margin-inline-end: -0.375rem; }
  .ox-map-place-card-lines { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
  .ox-map-place-card-note { color: dt('oxmapplacecard.meta.color'); font-size: dt('oxmapplacecard.meta.fontSize'); }
  .ox-map-place-card-coordinates { flex: 1 1 auto; font-variant-numeric: tabular-nums; }
  .ox-map-place-card-skeleton { display: flex; flex-direction: column; gap: 0.5rem; padding: dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-sections { display: flex; flex-direction: column; gap: 0.5rem; padding: dt('oxmapplacecard.section.padding') dt('oxmapplacecard.section.padding') dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding: 0 dt('oxmapplacecard.section.padding') dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-actions a.p-button { text-decoration: none; }
  .ox-map-place-card-compact .ox-map-place-card-body + .ox-map-place-card-actions { padding-top: 0.5rem; }
  .ox-map-place-card-compact .ox-map-place-card-body:not(:has(*)) + .ox-map-place-card-actions { padding-top: 0; }
  .ox-map-place-card-full .ox-map-place-card-actions { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; }
  .ox-map-place-card-full .ox-map-place-card-actions .p-button { gap: 0.25rem; box-sizing: border-box; width: 100%; height: 100%; padding: 0.5rem 0.25rem; font-size: 0.875rem; }
  .ox-map-place-card-full .ox-map-place-card-actions .p-button-icon { font-size: 1.125rem; }
  .ox-map-place-card-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: ({ instance }: { instance: { mode(): string } }) => ['ox-map-place-card p-component', `ox-map-place-card-${instance.mode()}`],
  photo: 'ox-map-place-card-photo',
  head: 'ox-map-place-card-head',
  icon: 'ox-map-place-card-icon',
  heading: 'ox-map-place-card-heading',
  title: 'ox-map-place-card-title',
  subtitle: 'ox-map-place-card-subtitle',
  tools: 'ox-map-place-card-tools',
  body: 'ox-map-place-card-body',
  fact: 'ox-map-place-card-fact',
  lines: 'ox-map-place-card-lines',
  note: 'ox-map-place-card-note',
  coordinates: 'ox-map-place-card-coordinates',
  skeleton: 'ox-map-place-card-skeleton',
  sections: 'ox-map-place-card-sections',
  actions: 'ox-map-place-card-actions',
  hidden: 'ox-map-place-card-hidden',
};

@Injectable()
export class MapPlaceCardStyle extends OxStyle {
  override name = 'oxmapplacecard';
  override tokens = mapPlaceCardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapPlaceCardClasses {
  root = 'ox-map-place-card',
  photo = 'ox-map-place-card-photo',
  head = 'ox-map-place-card-head',
  icon = 'ox-map-place-card-icon',
  heading = 'ox-map-place-card-heading',
  title = 'ox-map-place-card-title',
  subtitle = 'ox-map-place-card-subtitle',
  tools = 'ox-map-place-card-tools',
  body = 'ox-map-place-card-body',
  fact = 'ox-map-place-card-fact',
  lines = 'ox-map-place-card-lines',
  note = 'ox-map-place-card-note',
  coordinates = 'ox-map-place-card-coordinates',
  skeleton = 'ox-map-place-card-skeleton',
  sections = 'ox-map-place-card-sections',
  actions = 'ox-map-place-card-actions',
  hidden = 'ox-map-place-card-hidden',
}
