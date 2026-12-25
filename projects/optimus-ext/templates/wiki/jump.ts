import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Desk } from './desk';
import type { Route } from './model';
import { Pages } from './pages';

export const ROUTES: readonly { readonly id: Route; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'home', name: 'Home', icon: 'pi pi-home', key: 'h' },
  { id: 'search', name: 'Search', icon: 'pi pi-search', key: 's' },
  { id: 'tasks', name: 'Tasks', icon: 'pi pi-check-square', key: 't' },
  { id: 'forms', name: 'Templates', icon: 'pi pi-clone', key: 'm' },
  { id: 'reports', name: 'Reports', icon: 'pi pi-chart-bar', key: 'r' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Go to a page' },
  { group: 'Everywhere', keys: ['N'], label: 'New page' },
  { group: 'Everywhere', keys: ['/'], label: 'Search' },
  ...ROUTES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'On a page', keys: ['E'], label: 'Edit' },
  { group: 'On a page', keys: ['C'], label: 'Comments on the text' },
  { group: 'On a page', keys: ['H'], label: 'Earlier versions' },
  { group: 'On a page', keys: ['F'], label: 'Star' },
  { group: 'On a page', keys: ['Esc'], label: 'Close what is at the side' },
  { group: 'While writing', keys: ['/'], label: 'Put in a block' },
  { group: 'While writing', keys: ['@'], label: 'Name a person or a page' },
  { group: 'While writing', keys: ['Mod', 'Enter'], label: 'Publish' },
  { group: 'While writing', keys: ['Alt', '↑'], label: 'Move the block up' },
  { group: 'While writing', keys: ['Alt', '↓'], label: 'Move the block down' },
];

/** Goes to a page, a space or a part of the wiki by its name. */
@Component({
  selector: 'ox-wiki-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Go to a page" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    const recent = this.desk.opened().map((id) => this.pages.doc(id)).filter((own) => own?.state === 'live' && this.pages.may(own)).slice(0, 4);
    const page = (own: NonNullable<(typeof recent)[number]>, id = `page:${own.id}`) => ({ id, label: `${own.icon} ${own.title}`, detail: this.pages.space(own.space).name });
    return [
      { id: 'recent', label: 'You had open', items: recent.map((own) => page(own!, `again:${own!.id}`)) },
      { id: 'do', label: 'Do', items: [...(this.pages.writable().length ? [{ id: 'new:', label: 'New page', icon: 'pi pi-plus' }] : []), { id: 'search:', label: 'Search in the text of all pages', icon: 'pi pi-search' }] },
      { id: 'pages', label: 'Pages', items: this.pages.live().filter((own) => !recent.includes(own)).map((own) => page(own)) },
      { id: 'spaces', label: 'Spaces', items: this.pages.mySpaces().map(({ id, name, icon, text }) => ({ id: `space:${id}`, label: `${icon} ${name}`, detail: text })) },
      { id: 'routes', label: 'Go to', items: ROUTES.map(({ id, name, icon }) => ({ id: `route:${id}`, label: name, icon })) },
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'new') this.desk.making.set({});
    else if (way === 'search') this.desk.show('search');
    else if (way === 'space') this.desk.space(value);
    else if (way === 'route') this.desk.show(value as Route);
    else this.desk.page(value);
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], [role=tree]');
}
