import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Frame } from './frame';
import { Lock } from './lock';
import type { Kind, Page } from './model';
import { KINDS, KIND_IDS } from './names';
import { Safe } from './safe';
import { byName } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'vault', name: 'Vault', icon: 'pi pi-lock', key: 'v' },
  { id: 'make', name: 'Generator', icon: 'pi pi-sparkles', key: 'g' },
  { id: 'check', name: 'Check', icon: 'pi pi-shield', key: 'c' },
  { id: 'share', name: 'Sharing', icon: 'pi pi-users', key: 'h' },
  { id: 'send', name: 'Send', icon: 'pi pi-send', key: 'n' },
  { id: 'help', name: 'Emergency', icon: 'pi pi-heart', key: 'e' },
  { id: 'browser', name: 'In the browser', icon: 'pi pi-window-maximize', key: 'b' },
  { id: 'settings', name: 'Settings', icon: 'pi pi-cog', key: 's' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['Shift', 'L'], label: 'Lock' },
  { group: 'Everywhere', keys: ['N'], label: 'Add something' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'In the list', keys: ['/'], label: 'Search' },
  { group: 'In the list', keys: ['↓'], label: 'Next one' },
  { group: 'In the list', keys: ['Space'], label: 'Tick it; with Shift all up to it' },
  { group: 'With something open', keys: ['U'], label: 'Copy the user name' },
  { group: 'With something open', keys: ['P'], label: 'Copy the password' },
  { group: 'With something open', keys: ['O'], label: 'Copy the code' },
  { group: 'With something open', keys: ['S'], label: 'Show or hide the password' },
  { group: 'With something open', keys: ['E'], label: 'Change it' },
  { group: 'With something open', keys: ['F'], label: 'Favourite' },
  { group: 'With something open', keys: ['J'], label: 'Next one' },
  { group: 'With something open', keys: ['K'], label: 'The one before' },
  { group: 'With something open', keys: ['Delete'], label: 'Move it to the bin' },
];

/** The search over everything you keep, the pages and what you can do. */
@Component({
  selector: 'ox-passwords-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="frame.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly frame = inject(Frame);
  private readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.frame.searching()) return [];
    return [
      { id: 'do', label: 'Do', items: [{ id: 'lock:', label: 'Lock', icon: 'pi pi-lock' }, ...KIND_IDS.filter((kind) => kind !== 'passkey').map((kind) => ({ id: `new:${kind}`, label: `New ${lower(kind)}`, icon: 'pi pi-plus' }))] },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'items', label: 'In the vault', items: [...this.safe.live()].sort(byName).map(({ id, name, kind, facts }) => ({ id: `item:${id}`, label: name, detail: facts.user ?? KINDS[kind].name, icon: KINDS[kind].icon })) },
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'lock') this.lock.lock();
    else if (way === 'new') this.frame.editing.set({ kind: value as Kind });
    else if (way === 'page') this.frame.show(value as Page);
    else this.frame.open(value, 'all');
  }
}
/** `login`, but `SSH key`. */
export const lower = (kind: Kind): string => KINDS[kind].name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !document.querySelector('.p-dialog-mask, .p-popover') && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu]');
}
