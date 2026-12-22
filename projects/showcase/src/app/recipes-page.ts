import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RECIPES } from './recipes';
import { Tile } from './tile';

/** Whole pages made of the components, each running in a page of its own. */
@Component({
  selector: 'sc-recipes',
  imports: [RouterLink, Tile],
  template: `
    <ul>
      @for (recipe of recipes; track recipe.id) {
        <li>
          <sc-tile [name]="'recipe-' + recipe.id" />
          <div class="caption">
            <h2><a [routerLink]="['/recipes', recipe.id]">{{ recipe.title }}</a></h2>
            <p>{{ recipe.description }}</p>
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    ul { display: grid; gap: 1.5rem; margin: 0; padding: 0; list-style: none; }
    li { position: relative; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
    .caption { padding: 1rem 1.25rem; border-top: 1px solid var(--p-content-border-color); }
    h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    p { margin: 0.25rem 0 0; color: var(--p-text-muted-color); }
    a { color: inherit; text-decoration: none; }
    a::after { position: absolute; inset: 0; content: ''; }
    li:hover { border-color: var(--p-primary-color); }
    li:hover a { color: var(--p-primary-color); }
    a:focus-visible { outline: none; }
    a:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  `,
})
export class RecipesPage {
  protected readonly recipes = RECIPES;
}
