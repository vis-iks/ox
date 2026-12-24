import { Component, computed, inject } from '@angular/core';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { Menus } from './menus';
import type { Person } from './model';
import { Face } from './parts';
import { Places } from './places';
import { View } from './view';

/** Everybody in the space: who is there under their first role, then who is not. */
@Component({
  selector: 'ox-team-chat-members',
  imports: [Face, OxContextMenuTrigger],
  template: `
    @for (group of groups(); track group.label) {
      <h3>{{ group.label }} <span>{{ group.people.length }}</span></h3>
      <ul>
        @for (row of group.people; track row.person.id) {
          <li>
            <button type="button" [class.off]="row.person.presence === 'offline'" [oxContextMenuTrigger]="row.menu" (click)="open(row.person, $event)">
              <ox-team-chat-face [id]="row.person.id" [presence]="row.person.presence !== 'offline'" />
              <span class="words"><span class="name">{{ row.person.name }}@if (places.space()?.ownerId === row.person.id) {<i class="pi pi-crown" role="img" aria-label="Owner" title="Owner"></i>}</span>@if (row.person.status && row.person.presence !== 'offline') {<span class="status">{{ row.person.status }}</span>}</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; flex: 1; padding: 0.5rem; overflow-y: auto; }
    h3 { margin: 0.75rem 0.5rem 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    h3 span { font-weight: 400; }
    ul { margin: 0; padding: 0; list-style: none; }
    button { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; width: 100%; min-height: 2.75rem; padding: 0.25rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .off { opacity: 0.6; }
    .words { display: grid; min-width: 0; }
    .name, .status { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .status { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .pi-crown { margin-inline-start: 0.375rem; color: var(--p-yellow-500); font-size: 0.75rem; }
  `,
})
export class MemberList {
  protected readonly places = inject(Places);
  private readonly view = inject(View);
  private readonly menus = inject(Menus);
  protected readonly groups = computed(() => {
    const space = this.places.space();
    if (!space) return [];
    const all = Object.keys(space.members).map((id) => this.places.person(id));
    const here = all.filter((person) => person.presence !== 'offline');
    const first = (person: Person) => space.roles.find((role) => space.members[person.id].includes(role.id))?.id;
    const row = (person: Person) => ({ person, menu: this.menuOf(person.id) });
    return [
      ...space.roles.map((role) => ({ label: role.name, people: here.filter((person) => first(person) === role.id).map(row) })),
      { label: 'Online', people: here.filter((person) => !first(person)).map(row) },
      { label: 'Offline', people: all.filter((person) => person.presence === 'offline').map(row) },
    ].filter((group) => group.people.length);
  });

  protected open(person: Person, event: Event): void {
    this.view.profile.set({ id: person.id, at: event.currentTarget as HTMLElement });
  }

  private menuOf(id: string) {
    return {
      show: (at: MouseEvent) => {
        at.preventDefault();
        this.view.menu.set({ items: this.menus.person(id), at });
      },
    };
  }
}
