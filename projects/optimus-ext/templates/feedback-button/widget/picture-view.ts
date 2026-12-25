import { Component, computed, input } from '@angular/core';
import { MarkView } from './mark-view';
import type { Picture } from './model';

/** A picture with what is drawn on it, cut as somebody cut it. It takes the width it gets. */
@Component({
  selector: 'ox-feedback-picture',
  imports: [MarkView],
  template: `
    <svg role="img" [attr.aria-label]="label()" [attr.viewBox]="view()" preserveAspectRatio="xMidYMid meet">
      <image [attr.href]="picture().src" [attr.width]="picture().width" [attr.height]="picture().height" />
      @if (marks()) { <g [oxFeedbackMarks]="picture().marks" [width]="picture().width" /> }
    </svg>
  `,
  styles: `:host { display: block; min-width: 0; } svg { display: block; width: 100%; height: auto; max-height: inherit; }`,
})
export class PictureView {
  readonly picture = input.required<Picture>();
  readonly marks = input(true);
  protected readonly view = computed(() => {
    const { cut, width, height } = this.picture();
    return cut ? `${cut.x} ${cut.y} ${cut.width} ${cut.height}` : `0 0 ${width} ${height}`;
  });
  protected readonly label = computed(() => `${this.picture().name}${this.picture().marks.length ? `, with ${this.picture().marks.length} marks` : ''}`);
}
