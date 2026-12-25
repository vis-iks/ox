import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Right } from './model';
import { Pages } from './pages';
import { PersonName } from './parts';
import { Shelf } from './shelf';

/** Who may do more here than everybody else. */
@Component({
  selector: 'ox-wiki-space-members',
  imports: [Button, FormsModule, OxItemPicker, PersonName, Select],
  template: `
    <p class="muted">{{ everybody() }}</p>
    <ul class="box">
      @for (own of members(); track own.id) {
        <li>
          <ox-wiki-person class="grow" [id]="own.id" /><span class="muted small role">{{ desk.person(own.id).role }}</span>
          @if (manages() && !(own.right === 'manage' && managers() === 1)) {
            <p-select size="small" appendTo="body" [ariaLabel]="'What ' + desk.person(own.id).name + ' may do'" optionLabel="name" optionValue="id" [options]="rights" [ngModel]="own.right" (ngModelChange)="shelf.rights(space(), own.id, $event)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + desk.person(own.id).name + ' off the list'" title="Take off the list" (onClick)="shelf.rights(space(), own.id, null)" />
          } @else { <span [title]="own.right === 'manage' && managers() === 1 ? 'Somebody has to manage the space' : ''">{{ name(own.right) }}</span> }
        </li>
      }
    </ul>
    @if (manages()) { <ox-item-picker label="Add somebody" icon="pi pi-user-plus" [items]="others()" [selected]="[]" (selectedChange)="shelf.rights(space(), $event[0], 'write')" /> }
  `,
  styles: [LOOK, `:host { display: grid; justify-items: start; gap: 1rem; max-width: 46rem; } ul { width: 100%; } li { display: flex; align-items: center; gap: 0.75rem; min-height: 3.25rem; padding: 0.25rem 1rem; } li + li { border-top: 1px solid var(--p-content-border-color); } @container (max-width: 40rem) { .role { display: none; } }`],
})
export class SpaceMembers {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  readonly space = input.required<string>();
  protected readonly rights = [{ id: 'read', name: 'Reads' }, { id: 'write', name: 'Writes' }, { id: 'manage', name: 'Manages' }];
  private readonly own = computed(() => this.pages.space(this.space()));
  protected readonly manages = computed(() => this.pages.rightIn(this.own()) === 'manage');
  protected readonly members = computed(() => Object.entries(this.own().members).map(([id, right]) => ({ id, right })));
  protected readonly managers = computed(() => this.members().filter(({ right }) => right === 'manage').length);
  protected readonly others = computed(() => this.desk.people.filter(({ id }) => !this.own().members[id]).map(({ id, name, role }) => ({ id, label: name, description: role })));
  protected readonly everybody = computed(() => {
    const { open } = this.own();
    return open === 'write' ? 'Everybody in the company can read and write here. These people have a right of their own:' : open === 'read' ? 'Everybody in the company can read here. These people can do more:' : 'Only these people see this space:';
  });
  protected name(right: Right): string {
    return this.rights.find(({ id }) => id === right)!.name;
  }
}
