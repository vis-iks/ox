import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Docs } from './data/docs';
import { RECIPES } from './recipes';
import { Source } from './source';
import { Theme } from './theme';

@Component({
  selector: 'sc-recipe',
  imports: [FormsModule, Select, SelectButton, Source],
  template: `
    @if (recipe(); as recipe) {
      <header>
        <p>{{ recipe.description }}</p>
        @if (recipe.source) {
          <div class="how">
            @if (view() === 'code' && files().length > 1) {
              <p-select size="small" ariaLabel="File" [options]="files()" optionLabel="label" optionValue="path" [ngModel]="file()" (ngModelChange)="file.set($event)" />
            }
            <p-selectbutton size="small" [options]="views" optionLabel="label" optionValue="id" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
          </div>
        }
      </header>
      @if (view() === 'code') {
        <sc-source [code]="code()" />
      } @else {
        <iframe [src]="page()" [title]="recipe.title"></iframe>
      }
    } @else {
      <p>There is no recipe with this name.</p>
    }
  `,
  styles: `
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1.5rem; margin-bottom: 1.25rem; }
    p { margin: 0; }
    .how { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    iframe, sc-source { display: block; box-sizing: border-box; width: 100%; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    iframe { height: max(36rem, 100vh - 11rem); }
  `,
})
export class RecipePage {
  private readonly docs = inject(Docs);
  private readonly dark = inject(Theme).dark;
  private readonly sanitizer = inject(DomSanitizer);
  readonly id = input.required<string>();
  protected readonly recipe = computed(() => RECIPES.find((recipe) => recipe.id === this.id()));
  protected readonly views = [{ id: 'page', label: 'Page' }, { id: 'code', label: 'Code' }];
  protected readonly view = linkedSignal<string, string>({ source: this.id, computation: () => 'page' });
  // One of our own addresses: a fixed path and an id from our own list.
  protected readonly page = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(`frame/recipe-${this.recipe()?.id}?dark=${this.dark()}`));

  /** The page itself, and the files in its folder. */
  protected readonly files = computed(() => {
    const source = this.recipe()?.source;
    if (!source || !('template' in source)) return [];
    return [source.template, ...(source.files ?? []).map((file) => `${source.template}/${file}`)].map((path) => ({ path, label: `${path}.ts` }));
  });
  protected readonly file = linkedSignal(() => this.files()[0]?.path);
  private readonly template = httpResource.text(() => (this.view() === 'code' && this.file() ? `templates/${this.file()}.ts` : undefined));
  protected readonly code = computed(() => {
    const source = this.recipe()?.source;
    if (!source) return '';
    if ('template' in source) return this.template.hasValue() ? this.template.value() : this.template.error() ? '// The code could not be loaded. Reload the page to try again.' : '';
    const doc = this.docs.components().find((component) => component.name === source.component);
    return doc?.sections?.find((section) => section.id === source.section)?.examples?.typescript ?? '';
  });
}
