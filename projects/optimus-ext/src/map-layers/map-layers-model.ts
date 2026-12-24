import type { FeatureCollection, GeoJSON } from 'geojson';
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl';

/** GeoJSON, or the URL it is fetched from. */
export type MapData = GeoJSON | string;

/** Nothing to draw yet. */
export const NO_FEATURES: FeatureCollection = { type: 'FeatureCollection', features: [] };

/** How `ox-map-geojson` draws what has no style of its own. */
export interface ShapeStyle {
  /** Any CSS colour, tokens too (`var(--p-primary-color)`). */
  readonly color: string;
  readonly fillOpacity: number;
  /** Line width in pixels. */
  readonly width: number;
  /** Lines only: `[2, 1]` is dashes of two line widths and gaps of one. */
  readonly dash: readonly number[] | null;
  /** Radius of a point, pixels. */
  readonly radius: number;
  /** Of everything together, 0 to 1; 1 when left out. */
  readonly opacity?: number;
}

/** A feature's own property when it has one, else the layer's value: `color`, `width`, `radius`, `fillOpacity`. */
function own<T extends string | number>(name: string, fallback: T): ExpressionSpecification {
  return ['coalesce', ['get', name], fallback] as unknown as ExpressionSpecification;
}

/** The layers that draw any GeoJSON: areas, their outlines, lines and points. A selected feature (`selected`, feature state) is stronger. */
export function shapeLayers(id: string, style: ShapeStyle): readonly LayerSpecification[] {
  const on = (yes: ExpressionSpecification | number, no: ExpressionSpecification | number): ExpressionSpecification =>
    ['case', ['boolean', ['feature-state', 'selected'], false], yes, no] as unknown as ExpressionSpecification;
  const color = own('color', style.color);
  const width = own('width', style.width);
  const opacity = style.opacity ?? 1;
  const fill = ['*', own('fillOpacity', style.fillOpacity), opacity] as unknown as ExpressionSpecification;
  return [
    { id: `${id}-fill`, type: 'fill', source: id, filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': color, 'fill-opacity': on(Math.min(1, style.fillOpacity * 2) * opacity, fill) } },
    {
      id: `${id}-line`,
      type: 'line',
      source: id,
      filter: ['!=', ['geometry-type'], 'Point'],
      layout: { 'line-cap': style.dash ? 'butt' : 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-opacity': opacity, 'line-width': on(['+', width, 2] as unknown as ExpressionSpecification, width), ...(style.dash ? { 'line-dasharray': [...style.dash] } : {}) },
    },
    {
      id: `${id}-point`,
      type: 'circle',
      source: id,
      filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-color': color, 'circle-opacity': opacity, 'circle-stroke-opacity': opacity, 'circle-radius': on(['+', own('radius', style.radius), 2] as unknown as ExpressionSpecification, own('radius', style.radius)), 'circle-stroke-width': 2, 'circle-stroke-color': 'var(--p-content-background)' },
    },
  ];
}

/** A heatmap's colour ramp from no density to the most: the first colour fades in from nothing. */
export function heatRamp(colors: readonly string[]): ExpressionSpecification {
  const stops = colors.flatMap((color, i) => [(i + 1) / colors.length, color]);
  return ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0, 0, 0, 0)', ...stops] as unknown as ExpressionSpecification;
}

/** Features whose own `color` is a token (`var(--p-red-500)`) with the colour itself in its place: MapLibre reads no CSS. Other data comes back as it is. */
export function tokenColors(data: MapData, resolve: (color: string) => string): MapData {
  if (typeof data === 'string' || data.type !== 'FeatureCollection') return data;
  const known = new Map<string, string>();
  const isToken = (color: unknown): color is string => typeof color === 'string' && color.includes('var(');
  if (!data.features.some((feature) => isToken(feature.properties?.['color']))) return data;
  return {
    ...data,
    features: data.features.map((feature) => {
      const color: unknown = feature.properties?.['color'];
      if (!isToken(color)) return feature;
      if (!known.has(color)) known.set(color, resolve(color));
      return { ...feature, properties: { ...feature.properties, color: known.get(color) } };
    }),
  };
}
