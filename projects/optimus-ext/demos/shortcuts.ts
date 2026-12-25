import { Component, signal } from '@angular/core';
import { OxShortcuts, OxShortcutsList, type Shortcut, type ShortcutsAction } from 'optimus-ext/shortcuts';

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['n'], label: 'New issue' },
  { keys: ['j'], label: 'Next issue' },
  { keys: ['k'], label: 'Previous issue' },
  { keys: ['Mod', 'S'], label: 'Save' },
];

const GROUPED: readonly Shortcut[] = [
  ...['Select', 'Brush', 'Eraser', 'Fill', 'Text', 'Crop', 'Zoom'].map((label, index) => ({ keys: [label[0].toLowerCase()], label, group: index === 6 ? 'View' : 'Tools' })),
  { keys: ['Mod', 'Z'], label: 'Undo', group: 'Edit' },
  { keys: ['Mod', 'Shift', 'Z'], label: 'Redo', group: 'Edit' },
  { keys: ['Mod', 'C'], label: 'Copy', group: 'Edit' },
  { keys: ['Mod', 'V'], label: 'Paste', group: 'Edit' },
  { keys: ['Mod', 'A'], label: 'Select all', group: 'Edit' },
  { keys: ['+'], label: 'Zoom in', group: 'View' },
  { keys: ['-'], label: 'Zoom out', group: 'View' },
  { keys: ['0'], label: 'Fit to window', group: 'View' },
];

const ACTIONS: readonly ShortcutsAction[] = [{ id: 'tour', icon: 'pi pi-compass', label: 'Take the tour' }];

/**
 * Basic
 * A round help button; `?` opens the same panel from anywhere that is not a field or a dialog. `common` keys are listed last, under every page's own.
 */
@Component({
  selector: 'ox-demo-shortcuts-basic',
  imports: [OxShortcuts],
  template: `<ox-shortcuts [shortcuts]="shortcuts" [common]="common" />`,
})
export class ShortcutsBasicDemo {
  readonly shortcuts = SHORTCUTS;
  readonly common: readonly Shortcut[] = [{ keys: ['Esc'], label: 'Close the open panel', group: 'Everywhere' }];
}

/**
 * Long list with help
 * More than twelve keys get sections, columns and a search by name or key; `actions` add help entries above them and turn the button into a help button.
 */
@Component({
  selector: 'ox-demo-shortcuts-long',
  imports: [OxShortcuts],
  template: `
    <ox-shortcuts [shortcuts]="shortcuts" [actions]="actions" (onAction)="last.set($event)" />
    <p>Picked: {{ last() ?? 'nothing yet' }}</p>
  `,
})
export class ShortcutsLongDemo {
  readonly shortcuts = GROUPED;
  readonly actions = ACTIONS;
  readonly last = signal<string | null>(null);
}

/**
 * Just the list
 * `ox-shortcuts-list` is the panel's list alone, to put in a dialog, a side sheet or a page of its own.
 */
@Component({
  selector: 'ox-demo-shortcuts-list',
  imports: [OxShortcutsList],
  template: `<ox-shortcuts-list [shortcuts]="shortcuts" style="max-height: 20rem; max-width: 52rem" />`,
})
export class ShortcutsListDemo {
  readonly shortcuts = GROUPED;
}
