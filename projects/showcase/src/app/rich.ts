import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';

interface Part {
  readonly text: string;
  readonly as: 'text' | 'code' | 'em';
}

const parts = (text: string): readonly Part[] =>
  text
    .split(/(`[^`]+`|(?<![*\w])\*[^*\s][^*]*\*)/)
    .filter(Boolean)
    .map((part): Part => {
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return { text: part.slice(1, -1), as: 'code' };
      if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return { text: part.slice(1, -1), as: 'em' };
      return { text: part, as: 'text' };
    });

/** Text of the generated docs, with its `code`, *emphasis* and lists drawn instead of printed. */
@Component({
  selector: 'sc-rich',
  template: `
    <ng-template #inline let-line>@for (part of line; track $index) {@switch (part.as) {@case ('code') {<code class="nx-code">{{ part.text }}</code>}@case ('em') {<em>{{ part.text }}</em>}@default {{{ part.text }}}}}</ng-template>
    @if (list()) {
      <ul>
        @for (line of lines(); track $index) { <li><ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: line }" /></li> }
      </ul>
    } @else {
      @for (line of lines(); track $index) { <ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: line }" /> }
    }
  `,
  imports: [NgTemplateOutlet],
  styles: `
    ul { display: grid; gap: 0.625rem; margin: 0; padding-left: 1.125rem; }
    code { padding: 0.0625rem 0.25rem; border-radius: 0.1875rem; background: color-mix(in srgb, var(--p-text-color) 7%, transparent); }
  `,
})
export class Rich {
  readonly text = input.required<string>();
  readonly list = computed(() => /^- /.test(this.text()));
  readonly lines = computed(() => {
    const text = this.text();
    if (!this.list()) return [parts(text)];
    return text.split(/\n(?=- )/).map((line) => parts(line.replace(/^- /, '').replace(/\s*\n\s*/g, ' ')));
  });
}
