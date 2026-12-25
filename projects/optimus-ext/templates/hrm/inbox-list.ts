import { Component, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { Item } from './inbox';
import { LOOK } from './look';
import { NoButton } from './no-button';
import { Face, PlaceLink } from './parts';
import { Staff } from './staff';
import { dayWord, today } from './words';

/** Things that wait for you: decide or tick them off here, or open the page they come from. */
@Component({
  selector: 'ox-hrm-inbox',
  imports: [Button, Face, NoButton, PlaceLink],
  template: `
    <ul>
      @for (item of items(); track item.id) {
        <li>
          @if (item.tick) { <button type="button" class="tick" [attr.aria-label]="'Done: ' + item.title" title="Done" (click)="item.tick()"><i class="pi pi-check" aria-hidden="true"></i></button> }
          @else if (item.person) { <ox-hrm-face [id]="item.person" /> }
          @else { <span class="mark"><i [class]="item.icon" aria-hidden="true"></i></span> }
          <div class="grow">
            <a class="link title" [oxPlace]="item.place">@if (item.person && item.yes) { <span class="strong">{{ staff.person(item.person).name }}</span> <span>{{ item.title }}</span> } @else { {{ item.title }} }</a>
            @if (item.detail) { <p class="muted small">{{ item.detail }}</p> }
            @if (item.warn) { <p class="warn small"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ item.warn }}</p> }
          </div>
          @if (item.due; as due) { <span class="small number due" [class.bad]="due < now" [class.muted]="due >= now">{{ word(due) }}</span> }
          @if (item.yes) { <span class="line acts"><ox-hrm-no [key]="item.id" [label]="item.refuse ?? 'Refuse'" [confirm]="item.refuse ?? 'Refuse'" [about]="item.title" (refused)="item.no?.($event)" /><p-button size="small" label="Agree" [ariaLabel]="'Agree: ' + item.title + (item.person ? ', ' + staff.person(item.person).name : '')" (onClick)="item.yes()" /></span> }
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; }
    li { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; min-height: 3.25rem; padding: 0.5rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .title { display: inline; overflow-wrap: anywhere; }
    .strong + span { margin-inline-start: 0.25rem; }
    .mark { display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .tick { display: grid; flex: none; width: 1.25rem; height: 1.25rem; margin: 0.375rem; place-items: center; padding: 0; border: 1px solid var(--p-form-field-border-color); border-radius: 50%; background: var(--p-content-background); color: transparent; cursor: pointer; }
    .tick:hover { border-color: var(--p-primary-color); color: var(--p-primary-color); }
    .tick i { font-size: 0.625rem; }
    .warn { display: flex; align-items: center; gap: 0.375rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .due { flex: none; }
    .acts { flex: none; }
    @container (max-width: 34rem) { li:has(.acts) { flex-wrap: wrap; } .acts { flex-basis: 100%; justify-content: flex-end; } }
  `],
})
export class InboxList {
  protected readonly staff = inject(Staff);
  readonly items = input.required<readonly Item[]>();
  protected readonly now = today();
  protected readonly word = dayWord;
}
