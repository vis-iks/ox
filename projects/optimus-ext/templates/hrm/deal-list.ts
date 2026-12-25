import { Component, booleanAttribute, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Deal } from './model';
import { PersonLink } from './parts';
import { dayWord, isoDay, toDate, today } from './words';

/** What two people agreed on, each with who does it and until when. */
@Component({
  selector: 'ox-hrm-deals',
  imports: [Button, Checkbox, DatePicker, FormsModule, PersonLink],
  template: `
    <ul>
      @for (own of deals(); track own.id) {
        <li>
          <p-checkbox [binary]="true" [inputId]="'deal-' + own.id" [ngModel]="!!own.done" (ngModelChange)="journal.settle(own.id, $event)" />
          <label class="grow" [class.done]="own.done" [for]="'deal-' + own.id">{{ own.text }}</label>
          <ox-hrm-person mute small [id]="own.owner" />
          @if (editable() && !own.done) { <p-datepicker class="day" size="small" appendTo="body" dateFormat="d M" [ariaLabel]="'Until when: ' + own.text" [ngModel]="date(own.due)" (ngModelChange)="$event && journal.changeDeal(own.id, { due: iso($event) })" /> }
          @else { <span class="small number when" [class.bad]="!own.done && own.due < now" [class.muted]="own.done || own.due >= now">{{ word(own.due) }}</span> }
          @if (editable()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Delete ' + own.text" title="Delete" (onClick)="journal.removeDeal(own.id)" /> }
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `:host { display: block; } li { display: flex; align-items: center; gap: 0.625rem; min-height: 2.5rem; } label { overflow-wrap: anywhere; cursor: pointer; } .done { color: var(--p-text-muted-color); text-decoration: line-through; } .day { width: 6.5rem; } .when { white-space: nowrap; }`],
})
export class DealList {
  protected readonly journal = inject(Journal);
  readonly deals = input.required<readonly Deal[]>();
  readonly editable = input(false, { transform: booleanAttribute });
  protected readonly now = today();
  protected readonly date = toDate;
  protected readonly iso = isoDay;
  protected readonly word = dayWord;
}
