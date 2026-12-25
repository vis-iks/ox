import { Component, computed, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxCopyField } from 'optimus-ext/copy-field';
import { LabelList } from './parts';
import type { Line } from './model';
import { HERE, moment } from './words';

/** Everything about one line of the log, with the way to the request it belongs to. */
@Component({
  selector: 'ox-monitoring-line',
  imports: [Button, LabelList, OxCopyField],
  template: `
    @let own = line();
    <header><span>{{ time() }}</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close the line" (onClick)="closed.emit()" /></header>
    <p>{{ own.message }}</p>
    <div class="foot">
      <ox-monitoring-labels [labels]="{ service: own.service, machine: own.machine, level: own.level }" />
      @if (own.trace; as id) { <ox-copy-field class="trace" [value]="id" ariaLabel="Request number" /><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-share-alt" label="Show the request" (onClick)="trace.emit(id)" /> }
    </div>
  `,
  styles: `
    :host { display: grid; gap: 0.375rem; padding: 0.25rem 0.75rem 0.625rem; border-top: 1px solid var(--p-content-border-color); font-size: 0.875rem; }
    header { display: flex; align-items: center; justify-content: space-between; color: var(--p-text-muted-color); font-size: 0.8125rem; }
    p { margin: 0; overflow-wrap: anywhere; }
    .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .trace { width: 13rem; max-width: 100%; }
  `,
})
export class LineDetails {
  readonly line = input.required<Line>();
  readonly zone = input(HERE);
  readonly closed = output<void>();
  readonly trace = output<string>();
  protected readonly time = computed(() => moment(Date.parse(this.line().time), this.zone()));
}
