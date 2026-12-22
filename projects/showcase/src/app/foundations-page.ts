import { Component, computed, inject } from '@angular/core';
import { AccordionModule } from '@openng/optimus-ui/accordion';
import { Docs } from './data/docs';
import { Details } from './details';
import { Rich } from './rich';

/** The entry points with no component of their own: models, maths and the theme's base. */
@Component({
  selector: 'sc-foundations',
  imports: [AccordionModule, Details, Rich],
  template: `
    <p-accordion [multiple]="true">
      @for (entry of entries(); track entry.name) {
        <p-accordion-panel [value]="entry.name">
          <p-accordion-header><span>{{ entry.name }} <code class="nx-code">{{ entry.import }}</code></span></p-accordion-header>
          <p-accordion-content>
            @if (entry.description) { <p><sc-rich [text]="entry.description" /></p> }
            <sc-details [entry]="entry" />
          </p-accordion-content>
        </p-accordion-panel>
      }
    </p-accordion>
  `,
  styles: 'code { margin-left: 0.75rem; color: var(--p-text-muted-color); font-weight: 400; } p { margin: 0 0 1.5rem; max-width: 46rem; }',
})
export class FoundationsPage {
  private readonly docs = inject(Docs);
  protected readonly entries = computed(() => {
    const components = new Set(this.docs.components().map((component) => component.name));
    return this.docs.entryPoints().filter((entry) => !components.has(entry.name));
  });
}
