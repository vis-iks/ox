import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OX_PAGE_BAR_IMPORTS } from 'optimus-ext/page-bar';

/**
 * Over a pane
 * `oxPaneBar` on an element of your own: a title at any heading level, an icon, a count, a quiet note, and buttons that stay together at the end.
 */
@Component({
  selector: 'ox-demo-page-bar-pane',
  imports: [Button, OX_PAGE_BAR_IMPORTS],
  template: `
    <section style="border: 1px solid var(--p-content-border-color)">
      <header oxPaneBar>
        <i oxBarIcon class="pi pi-truck" aria-hidden="true"></i>
        <h3 oxBarTitle>Suppliers</h3>
        <span oxBarCount>12</span>
        <span oxBarNote>updated today</span>
        <div oxBarActions>
          <p-button label="Export" size="small" severity="secondary" [outlined]="true" />
          <p-button label="Add" size="small" />
        </div>
      </header>
      <p style="margin: 0; padding: 0.75rem">The pane.</p>
    </section>
  `,
})
export class PageBarPaneDemo {}

/**
 * Over a page
 * `oxPageToolbar` holds the search and the filters of what is under it. On a phone it stays one row and scrolls sideways; `narrow="wrap"` shows everything at once.
 */
@Component({
  selector: 'ox-demo-page-bar-toolbar',
  imports: [Button, FormsModule, InputText, Select, SelectButton, OX_PAGE_BAR_IMPORTS],
  template: `
    <div oxPageToolbar>
      <input oxBarSearch pInputText pSize="small" type="search" placeholder="Search" aria-label="Search" />
      <p-selectbutton [options]="periods" [(ngModel)]="period" [allowEmpty]="false" size="small" ariaLabelledBy="period" />
      <span id="period" hidden>Period</span>
      <span oxBarSpacer></span>
      <p-select [options]="sorts" [(ngModel)]="sort" size="small" ariaLabel="Sort by" />
      <p-button icon="pi pi-plus" label="New" size="small" />
    </div>
  `,
})
export class PageBarToolbarDemo {
  readonly periods = ['Day', 'Week', 'Month'];
  readonly sorts = ['Name', 'Newest first'];
  readonly period = signal('Week');
  readonly sort = signal('Name');
}
