import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { checkRichTextTask } from 'optimus-ext/rich-text';
import { Pages, type TodoOf } from './pages';
import { PageRef, PersonName } from './parts';
import { dayWord, today } from './words';

/** A task from a page. Ticking it here ticks it on that page. */
@Component({
  selector: 'ox-wiki-todo',
  imports: [Checkbox, FormsModule, PageRef, PersonName],
  template: `
    @let own = todo();
    <p-checkbox binary [ngModel]="own.done" [disabled]="!mayTick()" [ariaLabel]="own.text" (ngModelChange)="tick($event)" />
    <span class="text" [class.done]="own.done">{{ own.text }}</span>
    @if (paged()) { <ox-wiki-link class="row page" [id]="own.page.id" /> }
    @if (own.due) { <span class="due" [class.late]="late()">{{ due() }}</span> }
    @if (own.who) { <ox-wiki-person small mute [id]="own.who" /> }
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; min-width: 0; min-height: 2.5rem; }
    .text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .done { color: var(--p-text-muted-color); text-decoration: line-through; }
    .page { max-width: 40%; font-size: 0.875rem; }
    .due { color: var(--p-text-muted-color); font-size: 0.875rem; white-space: nowrap; }
    .late { color: var(--p-red-500); }
    @container (max-width: 34rem) { .page { display: none; } }
  `,
})
export class TodoRow {
  private readonly pages = inject(Pages);
  readonly todo = input.required<TodoOf>();
  /** Says which page it is on. */
  readonly paged = input(true);
  protected readonly due = computed(() => dayWord(this.todo().due!));
  protected readonly late = computed(() => !this.todo().done && this.todo().due! < today());
  /** A task that is yours you can tick, also on a page you may only read. */
  protected readonly mayTick = computed(() => this.pages.mayTick(this.todo().page, this.todo().who));

  protected tick(done: boolean): void {
    const { page, at } = this.todo();
    this.pages.change(page.id, { html: checkRichTextTask(page.html, at, done) });
  }
}
