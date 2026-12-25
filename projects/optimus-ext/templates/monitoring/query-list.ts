import { Component, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { freeId } from './explorer';
import type { Answer, Query, Trouble } from './model';
import { QueryEditor } from './query-editor';

/** The questions of a panel, A, B, C… */
@Component({
  selector: 'ox-monitoring-query-list',
  imports: [Button, QueryEditor],
  template: `
    @for (own of queries(); track own.id) { <ox-monitoring-query-editor [query]="own" [variables]="variables()" [only]="queries().length === 1" [trouble]="troubleOf(own.id)" (queryChange)="set($index, $event)" (copied)="copy(own)" (removed)="set($index, null)" /> }
    <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add a query" (onClick)="add()" /></div>
  `,
  styles: `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; min-width: 0; }`,
})
export class QueryList {
  readonly queries = input.required<readonly Query[]>();
  readonly answer = input<Answer | null>(null);
  readonly variables = input<readonly string[]>([]);
  readonly queriesChange = output<readonly Query[]>();

  protected troubleOf(id: string): Trouble | null {
    return this.answer()?.troubles.find(({ query }) => query === id) ?? null;
  }
  protected set(at: number, to: Query | null): void {
    this.queriesChange.emit(this.queries().flatMap((own, one) => (one !== at ? [own] : to ? [to] : [])));
  }
  protected add(): void {
    this.queriesChange.emit([...this.queries(), { id: freeId(this.queries()), text: '', name: '' }]);
  }
  protected copy(own: Query): void {
    this.queriesChange.emit([...this.queries(), { ...own, id: freeId(this.queries()) }]);
  }
}
