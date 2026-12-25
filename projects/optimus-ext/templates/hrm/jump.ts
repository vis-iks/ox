import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Hiring } from './hiring';
import type { Page } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { byName } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string; readonly for?: readonly string[] }[] = [
  { id: 'home', name: 'Home', icon: 'pi pi-home', key: 'h' },
  { id: 'people', name: 'People', icon: 'pi pi-users', key: 'p' },
  { id: 'leave', name: 'Leave', icon: 'pi pi-calendar', key: 'l' },
  { id: 'hours', name: 'Hours', icon: 'pi pi-clock', key: 'u' },
  { id: 'reviews', name: 'Reviews', icon: 'pi pi-star', key: 'r' },
  { id: 'hiring', name: 'Hiring', icon: 'pi pi-user-plus', key: 'i', for: ['hr', 'lead'] },
  { id: 'reports', name: 'Reports', icon: 'pi pi-chart-bar', key: 'e', for: ['hr'] },
  { id: 'settings', name: 'Settings', icon: 'pi pi-cog', key: 's', for: ['hr'] },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['A'], label: 'Ask for leave' },
  { group: 'Everywhere', keys: ['/'], label: 'Search on this page' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'With somebody open', keys: ['J'], label: 'Next one' },
  { group: 'With somebody open', keys: ['K'], label: 'The one before' },
  { group: 'With somebody open', keys: ['Esc'], label: 'Back to the page' },
  { group: 'On the hiring board', keys: ['Ctrl', '→'], label: 'Move somebody to the next step' },
  { group: 'On the hiring board', keys: ['M'], label: 'Move somebody to…' },
];

/** The search over people, candidates, pages and what you can do. */
@Component({
  selector: 'ox-hrm-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="office.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly office = inject(Office);
  private readonly hiring = inject(Hiring);
  private readonly staff = inject(Staff);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.office.searching()) return [];
    const access = this.office.access();
    return [
      {
        id: 'do', label: 'Do', items: [
          { id: 'leave:holiday', label: 'Ask for leave', icon: 'pi pi-calendar-plus' },
          { id: 'leave:sick', label: 'Report sick', icon: 'pi pi-heart' },
          ...(access === 'hr' ? [{ id: 'add:', label: 'Add somebody new', icon: 'pi pi-user-plus' }] : []),
        ],
      },
      { id: 'pages', label: 'Go to', items: PAGES.filter((own) => !own.for || own.for.includes(access)).map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'people', label: 'People', items: [...this.staff.here()].sort(byName).map(({ id, name, role, team }) => ({ id: `person:${id}`, label: name, detail: `${role}, ${this.office.team(team).name}`, icon: 'pi pi-user' })) },
      ...(access === 'member' ? [] : [{ id: 'candidates', label: 'Candidates', items: this.hiring.candidates().filter(({ job }) => this.hiring.mine().some(({ id }) => id === job)).map(({ id, name, job }) => ({ id: `candidate:${id}`, label: name, detail: this.hiring.job(job).title, icon: 'pi pi-user-plus' })) }]),
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'leave') this.office.asking.set({ person: this.office.viewer(), kind: value as 'holiday' | 'sick' });
    else if (way === 'add') this.office.adding.set({});
    else if (way === 'page') this.office.show(value as Page);
    else if (way === 'person') this.office.person(value);
    else this.office.candidate(value);
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !(event.key === 'Escape' && document.querySelector('.p-dialog-mask')) && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], ox-kanban, .maplibregl-map');
}
