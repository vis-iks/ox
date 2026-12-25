import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Issues } from './issues';
import { type Issue, ME, type Page } from './model';
import { KINDS } from './names';
import { Project } from './project';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'board', name: 'Board', icon: 'pi pi-objects-column', key: 'b' },
  { id: 'backlog', name: 'Backlog', icon: 'pi pi-list', key: 'l' },
  { id: 'timeline', name: 'Timeline', icon: 'pi pi-align-left', key: 't' },
  { id: 'list', name: 'All issues', icon: 'pi pi-table', key: 'i' },
  { id: 'reports', name: 'Reports', icon: 'pi pi-chart-line', key: 'r' },
  { id: 'settings', name: 'Settings', icon: 'pi pi-cog', key: 's' },
];

/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['C'], label: 'New issue' },
  { group: 'Everywhere', keys: ['/'], label: 'Search on this page' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'In an issue', keys: ['J'], label: 'Next one' },
  { group: 'In an issue', keys: ['K'], label: 'The one before' },
  { group: 'In an issue', keys: ['I'], label: 'Take it' },
  { group: 'In an issue', keys: ['M'], label: 'Write a comment' },
  { group: 'In an issue', keys: ['F'], label: 'Whole page or beside it' },
  { group: 'In an issue', keys: ['Esc'], label: 'Close it' },
  { group: 'On the board', keys: ['Ctrl', '→'], label: 'Move a card to the next column' },
  { group: 'On the board', keys: ['M'], label: 'Move a card to…' },
  { group: 'In the backlog', keys: ['Alt', '↑'], label: 'Move an issue up' },
];

/** The search over everything. */
@Component({
  selector: 'ox-tracker-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="project.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly project = inject(Project);
  private readonly issues = inject(Issues);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.project.searching()) return [];
    const mine = (issue: Issue) => issue.assignee === ME && !this.issues.isDone(issue);
    const open = [...this.issues.all()].sort((a, b) => Number(this.issues.isDone(a)) - Number(this.issues.isDone(b)));
    return [
      { id: 'do', label: 'Do', items: [{ id: 'do:new', label: 'New issue', icon: 'pi pi-plus' }] },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'mine', label: 'Yours', items: open.filter(mine).map(({ key, title, kind }) => ({ id: `mine:${key}`, label: title, detail: key, icon: KINDS[kind].icon })) },
      { id: 'issues', label: 'Issues', items: open.filter((issue) => !mine(issue)).map(({ key, title, kind }) => ({ id: `issue:${key}`, label: title, detail: key, icon: KINDS[kind].icon })) },
    ].filter(({ items }) => items.length);
  });

  protected run(id: string): void {
    const [kind, value] = id.split(':');
    if (kind === 'do') this.project.creating.set({});
    else if (kind === 'page') this.project.show(value as Page);
    else this.project.open(value);
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], ox-kanban');
}
