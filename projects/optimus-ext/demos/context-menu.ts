import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { MenuItem } from '@openng/optimus-ui/api';
import { OX_CONTEXT_MENU_IMPORTS } from 'optimus-ext/context-menu';

/**
 * Basic
 * Right click, or Shift+F10 or the Menu key with focus on the row, opens the menu; from the keyboard focus moves into it.
 */
@Component({
  selector: 'ox-demo-context-menu-basic',
  imports: [OX_CONTEXT_MENU_IMPORTS],
  template: `
    <p-contextmenu #menu [model]="items" appendTo="body" />
    <div tabindex="0" [oxContextMenuTrigger]="menu">invoice-2026-117.pdf (right click or Shift+F10)</div>
  `,
})
export class ContextMenuBasicDemo {
  readonly items: MenuItem[] = [
    { label: 'Open', icon: 'pi pi-external-link' },
    { label: 'Rename', icon: 'pi pi-pencil' },
    { separator: true },
    { label: 'Delete', icon: 'pi pi-trash' },
  ];
}

/**
 * Switched off
 * `oxContextMenuTriggerDisabled` leaves the browser's own menu alone, for a row that cannot be acted on.
 */
@Component({
  selector: 'ox-demo-context-menu-disabled',
  imports: [Button, OX_CONTEXT_MENU_IMPORTS],
  template: `
    <p-contextmenu #menu [model]="items" appendTo="body" />
    <div tabindex="0" [oxContextMenuTrigger]="menu" [oxContextMenuTriggerDisabled]="locked()">invoice-2026-118.pdf</div>
    <p-button size="small" severity="secondary" [label]="(locked() ? 'Unlock' : 'Lock') + ' the row'" (onClick)="locked.set(!locked())" />
  `,
})
export class ContextMenuDisabledDemo {
  readonly items: MenuItem[] = [{ label: 'Open', icon: 'pi pi-external-link' }, { label: 'Delete', icon: 'pi pi-trash' }];
  readonly locked = signal(true);
}
