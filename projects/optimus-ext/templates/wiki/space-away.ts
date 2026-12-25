import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { LOOK } from './look';
import { Pages } from './pages';
import { PageRef, PlaceLink } from './parts';
import { Shelf } from './shelf';

/** What is archived, and what is in the bin. Both can come back. */
@Component({
  selector: 'ox-wiki-space-away',
  imports: [Button, OxEmptyState, OxTimeAgo, PageRef, PlaceLink],
  template: `
    @for (group of groups(); track group.state) {
      <section class="box" [attr.aria-label]="group.name">
        <header><div class="grow"><h3>{{ group.name }}</h3><p class="muted small">{{ group.text }}</p></div></header>
        <ul>@for (own of group.docs; track own.id) { <li><span aria-hidden="true">{{ own.icon }}</span>@if (own.state === 'gone') { <a class="link cut grow strong" [oxPlace]="{ route: 'page', page: own.id }">{{ own.title }}</a> } @else { <ox-wiki-link class="row grow plain" [id]="own.id" /> }<span class="muted small"><ox-time-ago [at]="own.away ?? own.changed" /></span>@if (mayBring(own.id)) { <p-button size="small" severity="secondary" [text]="true" label="Bring back" [ariaLabel]="'Bring back ' + own.title" (onClick)="shelf.bring([own.id])" /> @if (own.state === 'gone') { <p-button size="small" severity="danger" [text]="true" label="Delete for good" [ariaLabel]="'Delete ' + own.title + ' for good'" (onClick)="shelf.destroy([own.id])" /> } }</li> }</ul>
      </section>
    } @empty { <ox-empty-state icon="pi pi-box" title="Nothing was put away" text="Archive a page that does not count any more. People no longer find it, and you can bring it back." [showActionButton]="false" /> }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 60rem; } ul { padding: 0.25rem 1rem; } li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; } li + li { border-top: 1px solid var(--p-content-border-color); } .plain ::ng-deep .icon { display: none; }`],
})
export class SpaceAway {
  private readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  readonly space = input.required<string>();
  protected readonly groups = computed(() => [
    { state: 'archived', name: 'Archived', text: 'Nobody finds these any more, but links to them still work.' },
    { state: 'gone', name: 'In the bin', text: 'Only who manages the space sees these.' },
  ].map((own) => ({ ...own, docs: this.pages.docs().filter(({ space, state }) => space === this.space() && state === own.state).filter((doc) => this.pages.may(doc)) })).filter(({ docs }) => docs.length));

  protected mayBring(id: string): boolean {
    return this.pages.may(this.pages.doc(id)!, 'manage') || this.shelf.mine(id);
  }
}
