import { Component, computed, inject, output } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Desk } from './desk';
import type { PageId } from './model';
import { Reports, personOf } from './reports';
import type { KindId } from './widget/model';
import { KINDS } from './widget/questions';

export const PAGES: readonly { readonly id: PageId; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'bookings', name: 'Bookings', icon: 'pi pi-calendar', key: 'b' },
  { id: 'reports', name: 'What came in', icon: 'pi pi-inbox', key: 'i' },
  { id: 'button', name: 'The button', icon: 'pi pi-comment', key: 't' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'Shift', 'F'], label: 'Tell us something' },
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['/'], label: 'Search on this page' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'What came in', keys: ['J'], label: 'Next report' },
  { group: 'What came in', keys: ['K'], label: 'The one before' },
  { group: 'What came in', keys: ['Esc'], label: 'Back to all of them' },
  { group: 'On the board', keys: ['Ctrl', '→'], label: 'Move a report to the next state' },
  { group: 'On a picture', keys: ['Enter'], label: 'Put a mark in the middle' },
  { group: 'On a picture', keys: ['Space'], label: 'Choose the next mark' },
  { group: 'On a picture', keys: ['Mod', 'Z'], label: 'Undo' },
];

/** The search over reports, pages and what you can tell. */
@Component({
  selector: 'ox-feedback-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  readonly tell = output<KindId>();
  protected readonly desk = inject(Desk);
  private readonly reports = inject(Reports);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    return [
      { id: 'tell', label: 'Tell us', items: this.desk.setup().kinds.map((id) => ({ id: `tell:${id}`, label: KINDS[id].name, detail: KINDS[id].text, icon: KINDS[id].icon })) },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'reports', label: 'What came in', items: [...this.reports.all()].reverse().map(({ id, title, number, by, kind }) => ({ id: `report:${id}`, label: title, detail: `Number ${number}, ${personOf(by).name}`, icon: KINDS[kind].icon })) },
    ];
  });
  protected run(id: string): void {
    const [way, value] = id.split(':');
    if (way === 'tell') this.tell.emit(value as KindId);
    else if (way === 'page') this.desk.show(value as PageId);
    else this.desk.show('reports', value);
  }
}
/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], [role=application], ox-kanban');
}
