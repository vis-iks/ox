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
  .ox-map-place-card-compact { width: dt('oxmapplacecard.root.compactWidth'); max-width: 100%; }
  .ox-map-place-card-photo { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: dt('oxmapplacecard.meta.background'); }
  .ox-map-place-card-head { display: flex; align-items: flex-start; gap: 0.625rem; padding: dt('oxmapplacecard.section.padding'); }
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
  .ox-map-place-card-title { margin: 0; font-size: dt('oxmapplacecard.title.fontSize'); font-weight: 600; overflow-wrap: anywhere; }
  .ox-map-place-card-full .ox-map-place-card-title { font-size: dt('oxmapplacecard.title.fullFontSize'); }
  .ox-map-place-card-title a { color: inherit; text-decoration: none; }
  .ox-map-place-card-title a:hover { text-decoration: underline; }
  .ox-map-place-card-subtitle { color: dt('oxmapplacecard.meta.color'); font-size: dt('oxmapplacecard.meta.fontSize'); }
  .ox-map-place-card-tools { display: flex; flex: none; align-items: center; }
  .ox-map-place-card-body { display: flex; flex-direction: column; gap: 0.375rem; padding: 0 dt('oxmapplacecard.section.padding') dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-fact { display: flex; align-items: flex-start; gap: 0.625rem; min-width: 0; font-size: dt('oxmapplacecard.fact.fontSize'); line-height: 1.35; }
  .ox-map-place-card-fact > .pi { flex: none; padding-top: 0.125rem; color: dt('oxmapplacecard.meta.color'); }
  .ox-map-place-card-fact a { color: inherit; }
  .ox-map-place-card-lines { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
  .ox-map-place-card-note { color: dt('oxmapplacecard.meta.color'); font-size: dt('oxmapplacecard.meta.fontSize'); }
  .ox-map-place-card-coordinates { flex: 1 1 auto; font-variant-numeric: tabular-nums; }
  .ox-map-place-card-skeleton { display: flex; flex-direction: column; gap: 0.5rem; padding: dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-sections { display: flex; flex-direction: column; gap: 0.5rem; padding: 0 dt('oxmapplacecard.section.padding') dt('oxmapplacecard.section.padding'); }
  .ox-map-place-card-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.125rem;
    padding: dt('oxmapplacecard.actions.padding');
    border-top: 1px solid dt('oxmapplacecard.root.borderColor');
  }
  .ox-map-place-card-actions a.p-button { text-decoration: none; }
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
