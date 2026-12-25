import { Component, computed, inject, input } from '@angular/core';
import { OxItemPicker, OxPickerItem } from 'optimus-ext/item-picker';
import { Desk } from './desk';
import { Library } from './library';
import { LOOK } from './look';
import type { Photo } from './model';
import { Face, PlaceLink } from './parts';
import { People } from './people';

/** Who is in a photo. A face without a name asks for one, and you can say who else is there. */
@Component({
  selector: 'ox-photos-info-people',
  imports: [Face, OxItemPicker, OxPickerItem, PlaceLink],
  template: `
    <div class="line"><h3 class="grow">People</h3>@if (mine()) { <ox-item-picker class="tag" label="Say who is here" icon="pi pi-user-plus" iconOnly multiple [items]="choices()" [selected]="photo().people" (selectedChange)="library.tag(photo().id, $event)"><ng-template oxPickerItem let-item><span class="line"><ox-photos-face class="small" [person]="item.id" /><span class="cut">{{ item.label }}</span></span></ng-template></ox-item-picker> }</div>
    @if (all().length) {
      <ul>
        @for (own of all(); track own.id) {
          <li>@if (own.name) { <a [oxPlace]="{ page: 'people', person: own.id }"><ox-photos-face class="large" [person]="own.id" /><span>{{ own.name }}</span></a> } @else { <button type="button" (click)="desk.naming.set(own.id)"><ox-photos-face class="large" [person]="own.id" /><span>Who is this?</span></button> }</li>
        }
      </ul>
    } @else { <p class="muted small">Nobody was recognised here.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.5rem; }
    h3 { font-size: 0.875rem; }
    ul { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    a, button { display: grid; justify-items: center; gap: 0.25rem; width: 4rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 0.8125rem; line-height: 1.3; text-align: center; text-decoration: none; cursor: pointer; border-radius: var(--p-content-border-radius); overflow-wrap: anywhere; }
    :is(a, button):hover { color: var(--p-primary-color); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; }
  `],
})
export class InfoPeople {
  protected readonly desk = inject(Desk);
  protected readonly library = inject(Library);
  private readonly people = inject(People);
  readonly photo = input.required<Photo>();
  protected readonly mine = computed(() => this.photo().owner === 'me' && !this.photo().binned);
  protected readonly all = computed(() => this.photo().people.flatMap((id) => { const own = this.people.person(id); return own && !own.hidden ? [own] : []; }));
  protected readonly choices = computed(() => this.people.named().map(({ person }) => ({ id: person.id, label: person.name })));
}
