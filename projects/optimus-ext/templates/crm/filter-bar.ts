import { Component, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxQueryInput } from 'optimus-ext/query-input';
import { OxSavedViews } from 'optimus-ext/saved-views';
import { Desk } from './desk';
import { NOBODY, type Search } from './filters';
import type { Company, Contact, Deal } from './model';
import { SellerFace } from './parts';

/** What to look for, and whose; and the views you keep. */
@Component({
  selector: 'ox-crm-filter-bar',
  imports: [Button, OxQueryInput, OxSavedViews, SellerFace],
  template: `
    @let own = search();
    <ox-query-input class="search" ariaLabel="Search" [placeholder]="placeholder()" [fields]="$any(own.fields())" [(query)]="own.query" />
    <div class="people" role="group" aria-label="Whose">
      @for (id of people; track id) {
        <button type="button" [attr.aria-pressed]="own.owners().includes(id)" [attr.aria-label]="nameOf(id)" [title]="nameOf(id)" (click)="own.toggle(id)"><ox-crm-seller [id]="id === nobody ? null : id" /></button>
      }
    </div>
    @if (own.any()) { <p-button size="small" severity="secondary" [text]="true" label="Clear" (onClick)="own.clear()" /> }
    <span class="grow"></span>
    <ox-saved-views size="small" [views]="own.views()" [activeId]="own.active()" [modified]="own.modified()" (onSelect)="own.use($event)" (onSave)="own.save($event)" (onRename)="own.rename($event.id, $event.name)" (onDelete)="own.remove($event)" (onRestore)="own.clear()" />
    <ng-content />
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .search { flex: 0 1 20rem; min-width: min(16rem, 100%); }
    .grow { flex: 1; }
    .people { display: flex; padding-inline-start: 0.375rem; }
    .people button { padding: 0; margin-inline-start: -0.375rem; border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-content-background); outline: 2px solid transparent; cursor: pointer; transition: transform var(--p-transition-duration); }
    .people button:hover { z-index: 1; transform: translateY(-2px); }
    .people button[aria-pressed='true'] { z-index: 1; outline-color: var(--p-primary-color); }
    .people button:focus-visible { z-index: 2; outline-color: var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    @media (prefers-reduced-motion: reduce) { .people button { transition: none; } }
    @media (max-width: 40rem) { .search { flex: 1 1 100%; } .grow { display: none; } }
  `,
})
export class FilterBar {
  private readonly desk = inject(Desk);
  readonly search = input.required<Search<Deal> | Search<Contact> | Search<Company>>();
  readonly placeholder = input('Search');
  protected readonly nobody = NOBODY;
  protected readonly people = [...this.desk.team.map(({ id }) => id), NOBODY];

  protected nameOf(id: string): string {
    return this.desk.seller(id === NOBODY ? null : id).name;
  }
}
