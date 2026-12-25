import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { PEOPLE } from './data';
import { Desk } from './desk';
import { LOOK } from './look';
import { Reports } from './reports';
import { KINDS } from './widget/questions';

/** What of all that came in you look at. */
@Component({
  selector: 'ox-feedback-filters',
  imports: [FormsModule, InputText, MultiSelect, Select, SelectButton],
  template: `
    <input pInputText pSize="small" type="search" class="search" aria-label="Search the reports" placeholder="Search" [ngModel]="reports.words()" (ngModelChange)="reports.words.set($event)" />
    <p-multiselect size="small" appendTo="body" ariaLabel="About" placeholder="About anything" [showHeader]="false" [showClear]="true" [options]="$any(kinds)" optionLabel="name" optionValue="id" [maxSelectedLabels]="2" [ngModel]="reports.kinds()" (ngModelChange)="reports.kinds.set($event ?? [])" />
    <p-select size="small" appendTo="body" ariaLabel="Looked after by" placeholder="By anybody" [showClear]="true" [options]="people" optionLabel="name" optionValue="id" [ngModel]="reports.who()" (ngModelChange)="reports.who.set($event)" />
    <span class="grow"></span>
    <p-selectbutton size="small" ariaLabel="How to show them" [allowEmpty]="false" [options]="ways" optionLabel="name" optionValue="id" [ngModel]="reports.view()" (ngModelChange)="show($event)" />
  `,
  styles: [LOOK, `:host { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; } .search { width: 14rem; } p-multiselect, p-select { width: 11rem; } @container (max-width: 40rem) { .search { width: 100%; } .grow { display: none; } p-multiselect, p-select { flex: 1; width: auto; min-width: 9rem; } }`],
})
export class Filters {
  protected readonly reports = inject(Reports);
  protected readonly kinds = Object.values(KINDS);
  protected readonly people = [{ id: 'none', name: 'Nobody yet' }, ...PEOPLE.filter(({ team }) => team)];
  protected readonly ways = [{ id: 'list', name: 'List' }, { id: 'board', name: 'Board' }];
  private readonly desk = inject(Desk);

  /** The board shows them all, so the open one closes. */
  protected show(way: 'list' | 'board'): void {
    this.reports.view.set(way);
    this.desk.show('reports');
  }
}
