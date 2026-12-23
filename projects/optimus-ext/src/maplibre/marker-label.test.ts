import type { Map as MapLibreMap } from 'maplibre-gl';
import { labelFont, labelLook } from './marker-label';

/** A map as `ox-map` builds it: its own ground first, in the theme's colour, then the basemap's background. */
const mapOn = (background?: unknown): MapLibreMap => {
  const ground = { id: 'ox-ground', type: 'background', paint: { 'background-color': '#777' } };
  const own = background === undefined ? [] : [{ id: 'background', type: 'background', paint: { 'background-color': background } }];
  return { getStyle: () => ({ layers: [ground, ...own] }) } as unknown as MapLibreMap;
};

describe('labelFont', () => {
  const layer = (id: string, font: string, source = 'place') => ({ id, type: 'symbol', 'source-layer': source, layout: { 'text-font': [font] } });
  it('takes the font of the places, and not the italics of the water', () => {
    expect(labelFont([layer('sea', 'Noto Sans Italic'), layer('city', 'Noto Sans Bold')])).toEqual(['Noto Sans Bold']);
    expect(labelFont([layer('city', 'Noto Sans Bold'), layer('poi', 'Noto Sans Regular', 'poi')])).toEqual(['Noto Sans Regular']);
    expect(labelFont([layer('sea', 'Noto Sans Italic')])).toEqual(['Noto Sans Italic']);
  });
});

describe('labelLook', () => {
  const page = (text: string, ground: string): HTMLElement => {
    const element = document.createElement('div');
    element.style.setProperty('--p-text-color', text);
    element.style.setProperty('--p-content-background', ground);
    document.body.append(element);
    return element;
  };
  const DARK = 'rgba(24, 24, 27, 1)';
  const LIGHT = 'rgba(255, 255, 255, 1)';

  it('letters a name in the theme on a basemap of the same tone, or one that does not say', () => {
    const dark = page(LIGHT, DARK);
    for (const map of [mapOn('#0c0c0c'), mapOn(), mapOn(['interpolate', ['linear'], ['zoom'], 0, '#fff'])]) {
      expect(labelLook(dark, map)).toMatchObject({ color: LIGHT, halo: DARK });
    }
    dark.remove();
  });

  it('turns the colours round on a basemap of the other tone', () => {
    const dark = page(LIGHT, DARK);
    const light = page(DARK, LIGHT);
    expect(labelLook(dark, mapOn('#f8f4f0'))).toMatchObject({ color: DARK, halo: LIGHT });
    expect(labelLook(light, mapOn('#f8f4f0'))).toMatchObject({ color: DARK, halo: LIGHT });
    expect(labelLook(light, mapOn('hsl(220, 20%, 10%)'))).toMatchObject({ color: LIGHT, halo: DARK });
    dark.remove();
    light.remove();
  });
});
