import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapBasemapSwitchTokens } from './map-basemap-switch-tokens';

/** The CSS of `ox-map-basemap-switch`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-basemap-switch { display: inline-flex; pointer-events: none; }
  .ox-map-basemap-switch-button {
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    width: dt('oxmapbasemapswitch.button.width');
    gap: dt('oxmapbasemapswitch.button.gap');
    padding: dt('oxmapbasemapswitch.button.padding');
    border: 1px solid dt('oxmapbasemapswitch.button.borderColor');
    border-radius: dt('oxmapbasemapswitch.button.borderRadius');
    background: dt('oxmapbasemapswitch.button.background');
    color: dt('oxmapbasemapswitch.button.color');
    box-shadow: dt('oxmapbasemapswitch.button.shadow');
    font: inherit;
    cursor: pointer;
    pointer-events: auto;
  }
  .ox-map-basemap-switch-button:hover { border-color: dt('oxmapbasemapswitch.button.hoverBorderColor'); }
  .ox-map-basemap-switch-button:focus-visible { outline: 2px solid dt('oxmapbasemapswitch.button.focusRingColor'); outline-offset: 1px; }
  .ox-map-basemap-switch-thumb {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: dt('oxmapbasemapswitch.thumb.borderRadius');
    background: dt('oxmapbasemapswitch.thumb.background') center / cover no-repeat;
    color: dt('oxmapbasemapswitch.thumb.color');
  }
  .ox-map-basemap-switch-thumb-toned { filter: dt('oxmapbasemapswitch.thumb.tonedFilter'); }
  /* A long name ("Satellite 2018") takes two lines rather than an ellipsis. */
  .ox-map-basemap-switch-label {
    display: -webkit-box;
    max-width: 100%;
    overflow: hidden;
    color: dt('oxmapbasemapswitch.label.color');
    font-size: dt('oxmapbasemapswitch.label.fontSize');
    line-height: 1.3;
    text-align: center;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  .ox-map-basemap-switch-panel { display: grid; gap: dt('oxmapbasemapswitch.panel.gap'); margin: 0; padding: 0; list-style: none; }
  .ox-map-basemap-switch-panel-panel { grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr)); width: min(18rem, 80vw); }
  .ox-map-basemap-switch-panel-menu { min-width: 10rem; }
  .ox-map-basemap-switch-option {
    display: flex;
    box-sizing: border-box;
    width: 100%;
    align-items: center;
    gap: 0.5rem;
    padding: dt('oxmapbasemapswitch.option.padding');
    border: 2px solid transparent;
    border-radius: dt('oxmapbasemapswitch.option.borderRadius');
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .ox-map-basemap-switch-panel-panel .ox-map-basemap-switch-option { flex-direction: column; }
  .ox-map-basemap-switch-panel-menu .ox-map-basemap-switch-thumb { width: 2.5rem; flex: none; }
  .ox-map-basemap-switch-panel-menu .ox-map-basemap-switch-label { text-align: start; font-size: 0.875rem; }
  .ox-map-basemap-switch-option:hover { background: dt('oxmapbasemapswitch.option.hoverBackground'); }
  .ox-map-basemap-switch-option:focus-visible { outline: 2px solid dt('oxmapbasemapswitch.button.focusRingColor'); outline-offset: 1px; }
  .ox-map-basemap-switch-option[aria-pressed='true'] { border-color: dt('oxmapbasemapswitch.option.selectedBorderColor'); background: dt('oxmapbasemapswitch.option.selectedBackground'); }
`;

const classes = {
  root: 'ox-map-basemap-switch',
  button: 'ox-map-basemap-switch-button',
  thumb: ({ toned }: { toned?: boolean }) => ['ox-map-basemap-switch-thumb', { 'ox-map-basemap-switch-thumb-toned': !!toned }],
  label: 'ox-map-basemap-switch-label',
  panel: ({ layout }: { layout?: string }) => ['ox-map-basemap-switch-panel', `ox-map-basemap-switch-panel-${layout}`],
  option: 'ox-map-basemap-switch-option',
};

@Injectable()
export class MapBasemapSwitchStyle extends OxStyle {
  override name = 'oxmapbasemapswitch';
  override tokens = mapBasemapSwitchTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapBasemapSwitchClasses {
  root = 'ox-map-basemap-switch',
  button = 'ox-map-basemap-switch-button',
  thumb = 'ox-map-basemap-switch-thumb',
  label = 'ox-map-basemap-switch-label',
  panel = 'ox-map-basemap-switch-panel',
  option = 'ox-map-basemap-switch-option',
}
