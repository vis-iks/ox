import { Component, computed, input, linkedSignal, output, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { toBuild } from './builder';
import { LOOK } from './look';
import type { Query, Trouble } from './model';
import { QueryBuilder } from './query-builder';
import { QueryText } from './query-text';

/** One question to the numbers, as a form or as text, with the names that its lines get. */
@Component({
  selector: 'ox-monitoring-query-editor',
  imports: [Button, FormsModule, InputText, QueryBuilder, QueryText, SelectButton],
  template: `
    @let own = query();
    <header>
      @if (!single()) { <span class="letter" [class.off]="own.hidden">{{ own.id }}</span> }
      <p-selectbutton size="small" [options]="ways" optionLabel="name" optionValue="id" [allowEmpty]="false" [ariaLabel]="'How to write query ' + own.id" [ngModel]="way()" (ngModelChange)="way.set($event)" />
      <span class="grow"></span>
      @if (!single()) {
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="own.hidden ? 'pi pi-eye-slash' : 'pi pi-eye'" [ariaLabel]="(own.hidden ? 'Show ' : 'Hide ') + own.id" [title]="own.hidden ? 'Show' : 'Hide'" (onClick)="set({ hidden: !own.hidden })" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-copy" [ariaLabel]="'Copy ' + own.id" title="Copy" (onClick)="copied.emit()" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Remove ' + own.id" title="Remove" [disabled]="only()" (onClick)="removed.emit()" />
      }
    </header>
    @if (way() === 'form') { <ox-monitoring-query-builder [text]="own.text" [variables]="variables()" (textChange)="set({ text: $event })" /><p class="code said">{{ own.text }}</p> }
    @else { <ox-monitoring-query-text [label]="'Query ' + own.id" placeholder="sum by (service) (rate(http_requests_total[5m]))" [text]="own.text" [variables]="variables()" [trouble]="trouble()" (textChange)="set({ text: $event })" /> }
    @if (way() === 'form' && trouble(); as wrong) { <p class="small bad" role="status">{{ wrong.text }}</p> }
    @if (named()) { <label class="name"><span class="small">Name of its lines</span><input pInputText pSize="small" autocomplete="off" [placeholder]="'{' + '{service}' + '}'" [ngModel]="own.name" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="set({ name: $event })" (keydown.enter)="$any($event.target).blur()" /></label> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    :host(.bare) { padding: 0; border: 0; }
    header { display: flex; align-items: center; gap: 0.25rem; }
    .letter { display: grid; place-items: center; width: 1.75rem; height: 1.75rem; margin-inline-end: 0.5rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-weight: 600; }
    .off { opacity: 0.5; text-decoration: line-through; }
    .said { color: var(--p-text-muted-color); overflow-wrap: anywhere; }
    .name { display: flex; align-items: center; gap: 0.75rem; }
    .name span { flex: none; color: var(--p-text-muted-color); }
    .name input { flex: 1; min-width: 0; max-width: 24rem; }
  `],
  host: { '[class.bare]': 'single()' },
})
export class QueryEditor {
  readonly query = input.required<Query>();
  readonly variables = input<readonly string[]>([]);
  readonly trouble = input<Trouble | null>(null);
  /** There can be no others: without a letter and what you do with several. */
  readonly single = input(false);
  /** It is the last one that is left. */
  readonly only = input(false);
  readonly named = input(true);
  readonly queryChange = output<Query>();
  readonly copied = output<void>();
  readonly removed = output<void>();
  protected readonly ways = [{ id: 'form', name: 'Form' }, { id: 'text', name: 'Text' }];
  private readonly key = computed(() => this.query().id);
  /** It opens as a form when the form can show all of it. */
  protected readonly way = linkedSignal<string, 'form' | 'text'>({ source: this.key, computation: () => (untracked(() => toBuild(this.query().text)) ? 'form' : 'text') });

  protected set(patch: Partial<Query>): void {
    this.queryChange.emit({ ...this.query(), ...patch });
  }
}
