import { Component, computed, signal } from '@angular/core';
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
 * `-label:wontfix` excludes, `OR` and parentheses make a group, and a chip that names a field the input does not know is dashed and says so.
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

/**
 * Slots
 * `oxQueryChip` and `oxQuerySuggestion` draw what is inside a chip and a suggestion; the chip keeps its edit and remove buttons, the option its role and click.
 */
@Component({
  selector: 'ox-demo-query-input-slots',
  imports: [OxQueryInput, OxQueryChip, OxQuerySuggestion],
  template: `
    <ox-query-input [(query)]="query" [fields]="fields">
      <ng-template oxQueryChip let-chip>
        <i [class]="chip.group ? 'pi pi-sitemap' : 'pi pi-tag'" aria-hidden="true"></i> {{ chip.text }}
      </ng-template>
      <ng-template oxQuerySuggestion let-suggestion let-active="active">
        <span>{{ suggestion.complete ? '→' : '#' }} <strong>{{ suggestion.label }}</strong></span>
        <small>{{ active ? 'Enter to add' : suggestion.detail }}</small>
      </ng-template>
    </ox-query-input>
  `,
})
export class QueryInputSlotsDemo {
  readonly fields = FIELDS;
  readonly query = signal<Query>(parseQuery('status:review priority:high'));
}
