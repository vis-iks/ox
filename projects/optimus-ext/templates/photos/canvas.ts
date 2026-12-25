import { Component, booleanAttribute, computed, input } from '@angular/core';
import type { Edit, Photo } from './model';
import { canvasOf, render } from './pictures';
import { WHOLE, curveOf, matrixOf, placeOf, tonesOf, turned } from './tones';

let made = 0;
/** The photo in the editor: the original under a filter that follows the sliders at once, without drawing the photo again. */
@Component({
  selector: 'ox-photos-canvas',
  template: `
    <svg [attr.viewBox]="box()" [attr.preserveAspectRatio]="fill() ? 'xMidYMid slice' : 'xMidYMid meet'" role="img" aria-label="The photo as it is now">
      <filter [attr.id]="id" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
        <feColorMatrix [attr.values]="matrix()" />
        <feComponentTransfer><feFuncR type="table" [attr.tableValues]="curve()" /><feFuncG type="table" [attr.tableValues]="curve()" /><feFuncB type="table" [attr.tableValues]="curve()" /></feComponentTransfer>
      </filter>
      <radialGradient [attr.id]="id + '-edges'" r="0.75"><stop offset="0.45" [attr.stop-color]="shade()" stop-opacity="0" /><stop offset="1" [attr.stop-color]="shade()" [attr.stop-opacity]="edges()" /></radialGradient>
      <g [attr.filter]="'url(#' + id + ')'"><g [attr.transform]="place()"><image [attr.href]="source()" [attr.width]="size().w" [attr.height]="size().h" preserveAspectRatio="none" /></g></g>
      <rect [attr.x]="view().x" [attr.y]="view().y" [attr.width]="view().w" [attr.height]="view().h" [attr.fill]="'url(#' + id + '-edges)'" />
    </svg>
  `,
  styles: `:host { display: block; } svg { display: block; width: 100%; height: 100%; }`,
})
export class Canvas {
  readonly photo = input.required<Photo>();
  readonly edit = input.required<Edit>();
  /** Shows what is outside the frame too, for the crop. */
  readonly all = input(false);
  /** Fills its box, for a small one. */
  readonly fill = input(false, { transform: booleanAttribute });
  protected readonly id = `ox-photos-canvas-${++made}`;
  protected readonly size = computed(() => canvasOf(this.photo().width, this.photo().height));
  protected readonly source = computed(() => render(this.photo(), 0, null));
  private readonly tones = computed(() => tonesOf(this.edit()));
  protected readonly matrix = computed(() => matrixOf(this.tones()));
  protected readonly curve = computed(() => curveOf(this.tones()));
  protected readonly shade = computed(() => (this.tones().edges < 0 ? '#fff' : '#000'));
  protected readonly edges = computed(() => Math.abs(this.tones().edges) / 130);
  protected readonly place = computed(() => placeOf(this.size().w, this.size().h, this.edit()));
  protected readonly view = computed(() => {
    const { w, h } = turned(this.size().w, this.size().h, this.edit().turns);
    const frame = this.all() ? WHOLE : this.edit().frame;
    return { x: frame.x * w, y: frame.y * h, w: frame.w * w, h: frame.h * h };
  });
  protected readonly box = computed(() => { const { x, y, w, h } = this.view(); return `${x} ${y} ${w} ${h}`; });
}
