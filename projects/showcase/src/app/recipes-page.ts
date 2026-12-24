import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipePreview } from './recipe-preview';
import { RECIPE_GROUPS } from './recipes';

/** Whole pages made of the components, by what they are for, each running in a page of its own. */
@Component({
  selector: 'sc-recipes',
  imports: [RouterLink, RecipePreview],
  template: `
    @for (group of groups; track group.name) {
      <section>
        <h2>{{ group.name }}</h2>
        <ul>
          @for (recipe of group.recipes; track recipe.id) {
            <li>
              <sc-recipe-preview [recipe]="recipe.id" [title]="recipe.title" />
              <div class="caption">
                <h3><a [routerLink]="['/recipes', recipe.id]">{{ recipe.title }}</a></h3>
                <p>{{ recipe.description }}</p>
              </div>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    section + section { margin-top: 2.5rem; }
    h2 { margin: 0 0 1rem; font-size: 1.125rem; font-weight: 600; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr)); gap: 1.5rem; margin: 0; padding: 0; list-style: none; }
    li { position: relative; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
    .caption { padding: 1rem 1.25rem; border-top: 1px solid var(--p-content-border-color); }
    h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    p { margin: 0.25rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; line-height: 1.5; }
    a { color: inherit; text-decoration: none; }
    a::after { position: absolute; inset: 0; content: ''; }
    li:hover { border-color: var(--p-primary-color); }
    li:hover a { color: var(--p-primary-color); }
    a:focus-visible { outline: none; }
    a:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  `,
})
export class RecipesPage {
  protected readonly groups = RECIPE_GROUPS;
}
