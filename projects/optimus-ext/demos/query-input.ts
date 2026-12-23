import { Component, computed, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxNameColor } from 'optimus-ext/name-color';
import { EMPTY_QUERY, type Query, type QueryField, formatQuery, parseQuery } from 'optimus-ext/query';
import { OxQueryChip, OxQueryInput, OxQuerySuggestion } from 'optimus-ext/query-input';

const FIELDS: readonly QueryField<never>[] = [
  { key: 'status', label: 'Status', type: 'enum', options: ['open', 'review', 'done'], value: () => '' },
  { key: 'priority', label: 'Priority', type: 'enum', options: ['low', 'medium', 'high'], value: () => '' },
  { key: 'assignee', label: 'Assignee', type: 'text', values: ['robin', 'sam', 'Ana Popescu'], value: () => '' },
  { key: 'label', label: 'Label', type: 'text', value: () => '' },
];

/**
 * Basic
 * Type `status:open priority:high "free text"`: a finished `field:value` and a space make a chip, Enter adds free text, Backspace takes the last chip back. Field names and values are suggested.
 */
@Component({
  selector: 'ox-demo-query-input-basic',
  imports: [OxQueryInput],
  template: `
    <ox-query-input [(query)]="query" [fields]="fields" />
    <p><code>{{ text() }}</code></p>
  `,
})
export class QueryInputBasicDemo {
  readonly fields = FIELDS;
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly text = computed(() => formatQuery(this.query()) || '(empty)');
}

/**
 * Negation, groups and unknown fields
 * `-label:wontfix` excludes, `OR` and parentheses make a group, and a chip that names a field the input does not know is orange and says so.
 */
@Component({
  selector: 'ox-demo-query-input-groups',
  imports: [OxQueryInput],
  template: `<ox-query-input [(query)]="query" [fields]="fields" />`,
})
export class QueryInputGroupsDemo {
  readonly fields = FIELDS;
  readonly query = signal<Query>(parseQuery('status:open -label:wontfix (assignee:robin OR assignee:sam) sprint:4'));
}

const PRIORITY_COLORS: Readonly<Record<string, string>> = { low: 'var(--p-green-500)', medium: 'var(--p-orange-500)', high: 'var(--p-red-500)' };

/**
 * Slots
 * `oxQueryChip` and `oxQuerySuggestion` draw what is inside a chip and a suggestion, where a picture says more than the text: here a person's avatar and the colour of a priority. The chip keeps its edit and remove buttons, the option its role and click.
 */
@Component({
  selector: 'ox-demo-query-input-slots',
  imports: [Avatar, OxNameColor, OxQueryInput, OxQueryChip, OxQuerySuggestion],
  template: `
    <ox-query-input [(query)]="query" [fields]="fields">
      <ng-template oxQueryChip let-chip>
        @let filter = read(chip.text);
        <span class="chip">
          @if (filter.field === 'assignee') {
            <p-avatar shape="circle" [label]="filter.value.charAt(0).toUpperCase()" [oxNameColor]="filter.value" aria-hidden="true" />{{ filter.value }}
          } @else if (filter.field === 'priority') {
            <span class="dot" [style.background]="colors[filter.value]"></span>{{ filter.value }}
          } @else {
            {{ chip.text }}
          }
        </span>
      </ng-template>
      <ng-template oxQuerySuggestion let-suggestion>
        <span class="chip">
          @if (suggestion.complete && suggestion.detail === 'Assignee') {
            <p-avatar shape="circle" [label]="suggestion.label.charAt(0).toUpperCase()" [oxNameColor]="suggestion.label" aria-hidden="true" />
          } @else if (suggestion.complete && colors[suggestion.label]; as color) {
            <span class="dot" [style.background]="color"></span>
          }
          {{ suggestion.label }}
        </span>
      </ng-template>
    </ox-query-input>
  `,
  styles: `
    .chip { display: inline-flex; align-items: center; gap: 0.375rem; vertical-align: top; }
    .chip p-avatar { width: 1.125rem; height: 1.125rem; font-size: 0.75rem; }
    .dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
  `,
})
export class QueryInputSlotsDemo {
  readonly fields = FIELDS;
  readonly colors = PRIORITY_COLORS;
  readonly query = signal<Query>(parseQuery('status:review priority:high assignee:robin'));

  /** `assignee:"Ana Popescu"` in its field and its value. */
  read(text: string): { readonly field: string; readonly value: string } {
    const at = text.indexOf(':');
    return { field: text.slice(0, at), value: text.slice(at + 1).replace(/"/g, '') };
  }
}
