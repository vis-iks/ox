import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxCopyField } from 'optimus-ext/copy-field';
import { Docs } from './data/docs';
import { Details, Tokens } from './details';
import { BASICS } from './basics';
import { BASIC_DOCS } from './purposes';
import { Rich } from './rich';
import { Stage } from './stage';

@Component({
  selector: 'sc-component',
  imports: [Details, OxCopyField, Rich, Stage, TabsModule, Tokens],
  template: `
    @if (component(); as component) {
      @if (importLine()) {
        <ox-copy-field [value]="importLine()" ariaLabel="Import" [monospace]="true" [style.width.rem]="importLine().length * 0.625 + 3.5" />
      }

      <sc-stage [component]="component" [example]="example()" (exampleChange)="open($event)" />

      @if (basic(); as basic) {
        <a class="nx-link more" [href]="'https://optimus.openng.org/' + basic.entry" target="_blank" rel="noopener">API and more examples <i class="pi pi-external-link" aria-hidden="true"></i></a>
      } @else {
      <section class="details">
        <p-tabs #reference class="nx-tabs" [value]="tab()" (valueChange)="tab.set('' + $event)" [scrollable]="true">
          <p-tablist aria-label="Reference">
            @for (one of tabs(); track one.id) { <p-tab [value]="one.id">{{ one.label }}</p-tab> }
          </p-tablist>
        </p-tabs>
        <div role="tabpanel" [id]="reference.id() + '_tabpanel_' + tab()" [attr.aria-labelledby]="reference.id() + '_tab_' + tab()">
          @switch (tab()) {
            @case ('about') {
              <p class="text"><sc-rich [text]="component.description ?? ''" /></p>
              @for (section of explained(); track section.id) {
                <h3>{{ section.label ?? section.id }}</h3>
                <p class="text"><sc-rich [text]="section.description ?? ''" /></p>
              }
            }
            @case ('api') { @if (entry(); as entry) { <sc-details [entry]="entry" /> } }
            @case ('tokens') { <sc-tokens [tokens]="component.tokens ?? []" /> }
            @case ('accessibility') { <div class="text"><sc-rich [text]="accessibility() ?? ''" /></div> }
          }
        </div>
      </section>
      }
    } @else if (docs.loading()) {
      <p>Loading…</p>
    } @else {
      <p>There is no component with this name.</p>
    }
  `,
  styles: `
    ox-copy-field { max-width: 100%; margin-bottom: 1.25rem; }
    .more { display: inline-block; margin-top: 1.5rem; }
    .details { margin-top: 2.5rem; }
    .details > div { margin-top: 1.5rem; }
    h3 { margin: 1.5rem 0 0.25rem; font-size: 1rem; font-weight: 600; }
    .text { max-width: 46rem; margin: 0; line-height: 1.6; }
  `,
})
export class ComponentPage {
  protected readonly docs = inject(Docs);
  private readonly router = inject(Router);
  readonly name = input.required<string>();
  /** From the address, so an example can be linked to. */
  readonly example = input<string>();

  protected readonly component = computed(() => [...BASIC_DOCS, ...this.docs.components()].find((component) => component.name === this.name()));
  /** Set for one of Optimus UI's own components. */
  protected readonly basic = computed(() => BASICS[this.name()]);
  protected readonly entry = computed(() => this.docs.entryPoints().find((entry) => entry.name === this.name()));
  /** The examples with something to know about them. */
  protected readonly explained = computed(() => this.component()?.sections?.filter((section) => section.examples && section.description) ?? []);
  protected readonly accessibility = computed(() => this.component()?.sections?.find((section) => section.id === 'accessibility')?.description);
  protected readonly importLine = computed(() => {
    const basic = this.basic();
    if (basic) return `import { ${basic.symbol} } from '@openng/optimus-ui/${basic.entry}';`;
    const entry = this.entry();
    return entry ? `import { ${entry.declarations?.[0]?.className ?? entry.functions?.[0]?.name ?? '…'} } from '${entry.import}';` : '';
  });

  protected readonly tabs = computed(() => [
    { id: 'about', label: 'About' },
    ...(this.entry() ? [{ id: 'api', label: 'API' }] : []),
    ...(this.component()?.tokens?.length ? [{ id: 'tokens', label: `Tokens ${this.component()?.tokens?.length}` }] : []),
    ...(this.accessibility() ? [{ id: 'accessibility', label: 'Accessibility' }] : []),
  ]);
  protected readonly tab = linkedSignal<string, string>({ source: this.name, computation: () => 'api' });

  protected open(example: string | undefined): void {
    void this.router.navigate([], { queryParams: { example }, replaceUrl: true, scroll: 'manual' });
  }
}
