import { Component, computed, input } from '@angular/core';
import { type LngLat, boxOf } from 'optimus-ext/geo';
import { STREETS } from './streets';

const [HEIGHT, EDGE] = [128, 22];

/** A small picture of a way over the streets, for a list or a receipt. It draws no map, so a long list stays quick. */
@Component({
  selector: 'ox-ride-route',
  template: `
    <svg [attr.viewBox]="'0 0 ' + width() + ' 128'" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path class="streets" [attr.d]="drawn().streets" />
      <path class="under" [attr.d]="drawn().way" />
      <path class="way" [attr.d]="drawn().way" />
      <circle class="from" r="5" [attr.cx]="drawn().from[0]" [attr.cy]="drawn().from[1]" />
      <circle class="to" r="5" [attr.cx]="drawn().to[0]" [attr.cy]="drawn().to[1]" />
    </svg>
  `,
  styles: `
    :host { display: block; overflow: hidden; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-text-muted-color) 10%, var(--p-content-background)); }
    svg { display: block; width: 100%; height: 100%; }
    path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .streets { stroke: var(--p-content-background); stroke-width: 3; }
    .under { stroke: var(--p-content-background); stroke-width: 7; }
    .way { stroke: var(--p-primary-color); stroke-width: 4; }
    circle { stroke: var(--p-content-background); stroke-width: 2; }
    .from { fill: var(--p-text-color); }
    .to { fill: var(--p-primary-color); }
  `,
})
export class RoutePicture {
  readonly path = input.required<readonly LngLat[]>();
  /** Its width when it is 128 high: the shape of the place it stands in. */
  readonly width = input(320);
  protected readonly drawn = computed(() => {
    const [path, width] = [this.path(), this.width()];
    const [[west, south], [east, north]] = boxOf(path) ?? [[4.88, 52.36], [4.9, 52.38]];
    const flat = Math.cos((south * Math.PI) / 180);
    const scale = Math.min((width - 2 * EDGE) / Math.max(0.002, (east - west) * flat), (HEIGHT - 2 * EDGE) / Math.max(0.002, north - south));
    const at = ([lng, lat]: LngLat): readonly [number, number] => [Math.round((width / 2 + (lng - (west + east) / 2) * flat * scale) * 10) / 10, Math.round((HEIGHT / 2 - (lat - (south + north) / 2) * scale) * 10) / 10];
    const line = (points: readonly LngLat[]): string => `M${points.map((point) => at(point).join(' ')).join('L')}`;
    const inside = ([x, y]: readonly [number, number]): boolean => x > -40 && x < width + 40 && y > -40 && y < HEIGHT + 40;
    return { way: line(path), streets: STREETS.filter((street) => street.path.some((point) => inside(at(point)))).map((street) => line(street.path)).join(''), from: at(path[0]), to: at(path.at(-1)!) };
  });
}
