import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Form } from './model';
import { PageText } from './page-text';
import { Pages } from './pages';
import { firstName, groupBy } from './words';
import { Writing } from './writing';

/** The templates: pages that are half written already. Look at one before you use it. */
@Component({
  selector: 'ox-wiki-forms',
  imports: [Button, Dialog, PageText],
  template: `
    @for (group of groups(); track group.name) {
      <section [attr.aria-label]="group.name">
        <h2 class="sub">{{ group.name }}</h2>
        <ul>
          @for (own of group.forms; track own.id) {
            <li>
              <span class="icon" aria-hidden="true">{{ own.icon }}</span>
              <div class="grow"><h3>{{ own.name }}</h3><p class="muted small">{{ own.text }}@if (own.by) { <span>. By {{ first(own.by) }}</span> }</p></div>
              <div class="line acts">
                @if (own.by === desk.viewer() || (own.by && desk.me().keeper)) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.name" title="Delete" (onClick)="writing.dropForm(own)" /> }
                <p-button size="small" severity="secondary" [text]="true" label="Look" [ariaLabel]="'Look at ' + own.name" (onClick)="shown.set(own); open.set(true)" />
                @if (pages.writable().length) { <p-button size="small" severity="secondary" [outlined]="true" label="Use" [ariaLabel]="'Use ' + own.name" (onClick)="use(own)" /> }
              </div>
            </li>
          }
        </ul>
      </section>
    }
    <p class="muted small">Any page can become a template: choose “Use as a template” in its menu.</p>
    <p-dialog modal closeAriaLabel="Close" [draggable]="false" [dismissableMask]="true" [(visible)]="open" [header]="shown()?.name ?? ''" [style]="{ width: 'min(46rem, 94vw)' }">
      @if (open() && shown(); as own) { <ox-wiki-text [page]="'form-' + own.id" [html]="own.html" /> }
      <ng-template #footer>@if (pages.writable().length) { <p-button label="Use this template" (onClick)="use(shown()!)" /> }</ng-template>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; max-width: 72rem; margin-inline: auto; }
      ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(21rem, 100%), 1fr)); gap: 1rem; margin-top: 0.75rem; }
      li { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0.5rem 0.875rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
      .icon { font-size: 1.75rem; line-height: 1.25; }
      .acts { flex-basis: 100%; justify-content: flex-end; }
    `,
  ],
})
export class FormsPage {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly writing = inject(Writing);
  protected readonly open = signal(false);
  protected readonly shown = signal<Form | null>(null);
  protected readonly groups = computed(() => groupBy(this.writing.forms(), ({ group }) => group).map(([name, forms]) => ({ name, forms })));

  protected first(id: string): string {
    return firstName(this.desk.person(id).name);
  }
  protected use({ id }: Form): void {
    this.open.set(false);
    this.desk.making.set({ form: id });
  }
}
