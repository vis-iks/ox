import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Book } from './book';
import { Desk } from './desk';
import type { Page, RecordKind, Ref } from './model';
import { RECORDS } from './names';
import { money } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'deals', name: 'Deals', icon: 'pi pi-briefcase', key: 'd' },
  { id: 'todo', name: 'To do', icon: 'pi pi-check-circle', key: 't' },
  { id: 'people', name: 'People', icon: 'pi pi-users', key: 'p' },
  { id: 'companies', name: 'Companies', icon: 'pi pi-building', key: 'c' },
  { id: 'reports', name: 'Reports', icon: 'pi pi-chart-line', key: 'r' },
  { id: 'settings', name: 'Settings', icon: 'pi pi-cog', key: 's' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['C'], label: 'New deal, person or company' },
  { group: 'Everywhere', keys: ['/'], label: 'Search on this page' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'On a record', keys: ['N'], label: 'Write a note' },
  { group: 'On a record', keys: ['E'], label: 'Write a mail' },
  { group: 'On a record', keys: ['L'], label: 'Write down a call' },
  { group: 'On a record', keys: ['T'], label: 'Plan something' },
  { group: 'On a record', keys: ['J'], label: 'Next one' },
  { group: 'On a record', keys: ['K'], label: 'The one before' },
  { group: 'On a record', keys: ['Esc'], label: 'Back to the page' },
  { group: 'On the board', keys: ['Ctrl', '→'], label: 'Move a deal to the next stage' },
  { group: 'On the board', keys: ['M'], label: 'Move a deal to…' },
];

/** The search over everything. */
@Component({
  selector: 'ox-crm-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    const items = <T extends { readonly id: string }>(kind: RecordKind, all: readonly T[], label: (own: T) => string, detail: (own: T) => string | undefined) => ({ id: kind, label: { deal: 'Deals', person: 'People', company: 'Companies' }[kind], items: all.map((own) => ({ id: `open:${kind}/${own.id}`, label: label(own), detail: detail(own), icon: RECORDS[kind].icon })) });
    const deals = [...this.book.deals()].sort((a, b) => Number(!!a.closed) - Number(!!b.closed));
    return [
      { id: 'do', label: 'Do', items: [...(['deal', 'person', 'company'] as const).map((kind) => ({ id: `new:${kind}`, label: `New ${RECORDS[kind].name.toLowerCase()}`, icon: 'pi pi-plus' })), { id: 'import:', label: 'Add people from a file', icon: 'pi pi-file-import' }] },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      items('deal', deals, ({ title }) => title, ({ company, value }) => [this.book.company(company)?.name, money(value)].filter(Boolean).join(', ')),
      items('person', this.book.people(), ({ name }) => name, ({ company }) => this.book.company(company)?.name),
      items('company', this.book.companies(), ({ name }) => name, ({ city }) => city),
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'new') this.desk.creating.set({ kind: value as RecordKind });
    else if (way === 'import') this.desk.importing.set(true);
    else if (way === 'page') this.desk.show(value as Page);
    else this.desk.open(value as Ref);
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], ox-kanban');
}
