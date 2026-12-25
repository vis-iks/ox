import { Component, computed, input } from '@angular/core';
import { colourOf, headPath, lineWidth, numberOf, penPath } from './marks';
import type { Mark } from './model';

/** Draws the marks on a picture, inside an `svg` with the size of the picture. The same for who draws and who reads. */
@Component({
  selector: 'g[oxFeedbackMarks]',
  template: `
    @for (mark of marks(); track mark.id) {
      @let colour = colourOf(mark.tone);
      <svg:g [attr.data-mark]="mark.id" [class.chosen]="mark.id === chosen()">
        @switch (mark.type) {
          @case ('box') { <svg:rect [attr.x]="mark.x" [attr.y]="mark.y" [attr.width]="mark.width" [attr.height]="mark.height" [attr.rx]="line()" fill="transparent" [style.stroke]="colour" [attr.stroke-width]="line()" /> }
          @case ('hide') { <svg:rect class="hide" [attr.x]="mark.x" [attr.y]="mark.y" [attr.width]="mark.width" [attr.height]="mark.height" /> }
          @case ('arrow') {
            <svg:path [attr.d]="'M' + mark.from.x + ' ' + mark.from.y + 'L' + mark.to.x + ' ' + mark.to.y + headPath(mark.from, mark.to, line())" fill="none" [style.stroke]="colour" [attr.stroke-width]="line() * 1.25" stroke-linecap="round" stroke-linejoin="round" />
            <svg:line class="reach" [attr.x1]="mark.from.x" [attr.y1]="mark.from.y" [attr.x2]="mark.to.x" [attr.y2]="mark.to.y" [attr.stroke-width]="line() * 6" />
          }
          @case ('pen') { <svg:path [attr.d]="penPath(mark.points)" fill="none" [style.stroke]="colour" [attr.stroke-width]="line() * 1.25" stroke-linecap="round" stroke-linejoin="round" /> }
          @case ('text') { <svg:text class="words" [attr.x]="mark.at.x" [attr.y]="mark.at.y" [style.fill]="colour" [attr.font-size]="line() * 8" [attr.stroke-width]="line() * 1.75">{{ mark.text }}</svg:text> }
          @case ('number') {
            <svg:circle [attr.cx]="mark.at.x" [attr.cy]="mark.at.y" [attr.r]="line() * 6" [style.fill]="colour" class="disc" [attr.stroke-width]="line() * 0.75" />
            <svg:text class="digit" [attr.x]="mark.at.x" [attr.y]="mark.at.y" [attr.font-size]="line() * 7">{{ numberOf(marks(), mark.id) }}</svg:text>
          }
        }
      </svg:g>
    }
  `,
  styles: `
    .hide { fill: var(--p-surface-800); }
    .reach { stroke: transparent; }
    text { font-family: inherit; font-weight: 700; dominant-baseline: central; user-select: none; }
    .words { paint-order: stroke; stroke: var(--p-surface-0); stroke-linejoin: round; }
    .disc { stroke: var(--p-surface-0); }
    .digit { fill: var(--p-surface-0); text-anchor: middle; }
  `,
})
export class MarkView {
  readonly marks = input.required<readonly Mark[]>({ alias: 'oxFeedbackMarks' });
  /** The width of the picture: lines are as thick on a small one as on a large one. */
  readonly width = input.required<number>();
  readonly chosen = input<string | null>(null);
  protected readonly line = computed(() => lineWidth(this.width()));
  protected readonly colourOf = colourOf;
  protected readonly headPath = headPath;
  protected readonly penPath = penPath;
  protected readonly numberOf = numberOf;
}
