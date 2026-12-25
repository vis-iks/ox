import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxQueryInput } from 'optimus-ext/query-input';
import { OxSavedViews } from 'optimus-ext/saved-views';
import { Filters, NOBODY } from './filters';
import { Issues } from './issues';
import { Face } from './parts';
import { Project } from './project';

/** What to look for, whose, in which epic; and the views you keep. The same on every page. */
@Component({
  selector: 'ox-tracker-filter-bar',
  imports: [Button, Face, OxItemPicker, OxQueryInput, OxSavedViews],
  template: `
    <ox-query-input class="search" ariaLabel="Search the issues" placeholder="Search, or status: type: label:" [fields]="filters.fields()" [(query)]="filters.query" />
    <div class="people" role="group" aria-label="Whose">
      @for (id of people; track id) {
        <button type="button" [attr.aria-pressed]="filters.people().includes(id)" [attr.aria-label]="nameOf(id)" [title]="nameOf(id)" (click)="filters.toggle('people', id)"><ox-tracker-face [id]="id === nobody ? null : id" /></button>
      }
    </div>
    <ox-item-picker [label]="filters.epics().length ? 'Epic: ' + filters.epics().length : 'Epic'" icon="pi pi-bolt" multiple [searchable]="false" [items]="epics()" [(selected)]="filters.epics" />
    @if (filters.any()) { <p-button size="small" severity="secondary" [text]="true" label="Clear" (onClick)="filters.clear()" /> }
    <span class="grow"></span>
    <ox-saved-views size="small" [views]="filters.views()" [activeId]="filters.active()" [modified]="filters.modified()" (onSelect)="filters.use($event)" (onSave)="filters.save($event)" (onRename)="filters.rename($event.id, $event.name)" (onDelete)="filters.remove($event)" (onRestore)="filters.clear()" />
    <ng-content />
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .search { flex: 0 1 18rem; min-width: min(16rem, 100%); }
    .grow { flex: 1; }
    .people { display: flex; padding-inline-start: 0.375rem; }
    .people button { padding: 0; margin-inline-start: -0.375rem; border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-content-background); outline: 2px solid transparent; cursor: pointer; transition: transform var(--p-transition-duration); }
    .people button:hover { z-index: 1; transform: translateY(-2px); }
    .people button[aria-pressed='true'] { z-index: 1; outline-color: var(--p-primary-color); }
    .people button:focus-visible { z-index: 2; outline-color: var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    @media (prefers-reduced-motion: reduce) { .people button { transition: none; } }
    @media (max-width: 40rem) { .search { flex: 1 1 100%; } .people button { margin-inline-start: -0.625rem; } .grow { display: none; } }
  `,
})
export class FilterBar {
  protected readonly filters = inject(Filters);
  private readonly project = inject(Project);
  private readonly issues = inject(Issues);
  protected readonly nobody = NOBODY;
  protected readonly people = [...this.project.people.map(({ id }) => id), NOBODY];
  protected readonly epics = computed(() => this.issues.epics().map(({ key, title, color }) => ({ id: key, label: title, color })));

  protected nameOf(id: string): string {
    return id === NOBODY ? 'Nobody yet' : this.project.person(id).name;
  }
}
