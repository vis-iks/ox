import { Component, signal } from '@angular/core';
import { type OxAction, OxActionBar } from 'optimus-ext/action-bar';

const ACTIONS: readonly OxAction[] = [
  { id: 'new', label: 'New ticket', icon: 'pi pi-plus', filled: true, group: 'create' },
  { id: 'assign', label: 'Assign', icon: 'pi pi-user', group: 'edit' },
  { id: 'merge', label: 'Merge', icon: 'pi pi-clone', group: 'edit', disabled: true, disabledReason: 'Select two tickets to merge' },
  { id: 'export', label: 'Export', icon: 'pi pi-download', group: 'other', hint: 'Download the list as CSV' },
  { id: 'delete', label: 'Delete', icon: 'pi pi-trash', group: 'other', severity: 'danger' },
];

/**
 * Basic
 * A page's actions in one toolbar: grouped with dividers, a disabled action says why in its tooltip, and `onAction` says which was chosen.
 */
@Component({
  selector: 'ox-demo-action-bar-basic',
  imports: [OxActionBar],
  template: `
    <ox-action-bar [actions]="actions" ariaLabel="Ticket actions" (onAction)="last.set($event.id)" />
    <p>Last action: {{ last() ?? 'none' }}</p>
  `,
})
export class ActionBarBasicDemo {
  readonly actions = ACTIONS;
  readonly last = signal<string | null>(null);
}

/**
 * Narrow pane
 * The actions that do not fit move, from the end, into a *More actions* menu; the bar follows the width of its pane, not the window.
 */
@Component({
  selector: 'ox-demo-action-bar-narrow',
  imports: [OxActionBar],
  template: `
    <div style="width: 280px">
      <ox-action-bar [actions]="actions" ariaLabel="Ticket actions" (onAction)="last.set($event.id)" />
    </div>
    <p>Last action: {{ last() ?? 'none' }}</p>
  `,
})
export class ActionBarNarrowDemo {
  readonly actions = ACTIONS;
  readonly last = signal<string | null>(null);
}
