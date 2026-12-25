import { Component, computed, input } from '@angular/core';
import { type FoundLine, pieces } from './search';

/** A line of a note with the found words marked. */
@Component({
  selector: 'ox-notes-found',
  template: `@for (piece of parts(); track $index) { @if (piece.found) { <mark>{{ piece.text }}</mark> } @else { <span>{{ piece.text }}</span> } }`,
  styles: `
    :host { display: block; overflow-wrap: anywhere; }
    mark { border-radius: var(--p-border-radius-xs, 2px); background: color-mix(in srgb, var(--p-yellow-400), transparent 55%); color: inherit; }
  `,
})
export class FoundText {
  readonly line = input.required<FoundLine>();
  readonly room = input(160);
  /** Without the signs at the start of a line that say what it is. */
  protected readonly parts = computed(() => {
    const { line, text, ranges } = this.line();
    const cut = /^\s*(?:>\s*)*(?:[-*+]\s+(?:\[[ xX]\]\s*)?|\d+\.\s+|#{1,6}\s+)?/.exec(text)?.[0].length ?? 0;
    const from = ranges.length ? Math.min(cut, ranges[0][0]) : cut;
    return pieces({ line, text: text.slice(from), ranges: ranges.map(([a, b]) => [a - from, b - from] as const) }, this.room());
  });
}
