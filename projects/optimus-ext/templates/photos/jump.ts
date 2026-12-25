import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Albums } from './albums';
import { Desk } from './desk';
import { Finder } from './finder';
import type { Page } from './model';
import { People } from './people';
import { Uploads } from './uploads';
import { count } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string; readonly group: 'Library' | 'Yours' }[] = [
  { id: 'photos', name: 'Photos', icon: 'pi pi-images', key: 'p', group: 'Library' },
  { id: 'search', name: 'Search', icon: 'pi pi-search', key: 's', group: 'Library' },
  { id: 'map', name: 'Map', icon: 'pi pi-map', key: 'm', group: 'Library' },
  { id: 'people', name: 'People', icon: 'pi pi-users', key: 'e', group: 'Library' },
  { id: 'albums', name: 'Albums', icon: 'pi pi-book', key: 'a', group: 'Library' },
  { id: 'sharing', name: 'Sharing', icon: 'pi pi-share-alt', key: 'h', group: 'Library' },
  { id: 'favourites', name: 'Favourites', icon: 'pi pi-heart', key: 'f', group: 'Yours' },
  { id: 'archive', name: 'Archive', icon: 'pi pi-inbox', key: 'r', group: 'Yours' },
  { id: 'locked', name: 'Locked folder', icon: 'pi pi-lock', key: 'l', group: 'Yours' },
  { id: 'bin', name: 'Bin', icon: 'pi pi-trash', key: 'b', group: 'Yours' },
  { id: 'tidy', name: 'Tidy up', icon: 'pi pi-sparkles', key: 't', group: 'Yours' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Go to anything' },
  { group: 'Everywhere', keys: ['/'], label: 'Search' },
  { group: 'Everywhere', keys: ['U'], label: 'Upload photos' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'In a grid', keys: ['Space'], label: 'Pick a photo' },
  { group: 'In a grid', keys: ['Shift', '→'], label: 'Pick more' },
  { group: 'In a grid', keys: ['Mod', 'A'], label: 'Pick all' },
  { group: 'In a grid', keys: ['Esc'], label: 'Pick nothing' },
  { group: 'In a grid', keys: ['+'], label: 'Closer' },
  { group: 'In a grid', keys: ['−'], label: 'Further away' },
  { group: 'With picked photos, or one open', keys: ['F'], label: 'Favourite' },
  { group: 'With picked photos, or one open', keys: ['A'], label: 'Archive' },
  { group: 'With picked photos, or one open', keys: ['L'], label: 'Add to an album' },
  { group: 'With picked photos, or one open', keys: ['Del'], label: 'Move to the bin' },
  { group: 'With one open', keys: ['I'], label: 'Details' },
  { group: 'With one open', keys: ['E'], label: 'Edit' },
  { group: 'With one open', keys: ['S'], label: 'Slideshow' },
];

/** Goes anywhere by typing: pages, people, albums, and what you can do. */
@Component({
  selector: 'ox-photos-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Go to" [(visible)]="desk.jumping" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  private readonly finder = inject(Finder);
  private readonly people = inject(People);
  private readonly uploads = inject(Uploads);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.jumping()) return [];
    return [
      { id: 'do', label: 'Do', items: [{ id: 'do:add', label: 'Upload photos', icon: 'pi pi-upload' }, { id: 'do:album', label: 'Make an album', icon: 'pi pi-plus' }] },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `page:${id}`, label: name, icon })) },
      { id: 'people', label: 'People', items: this.people.named().map(({ person, photos }) => ({ id: `person:${person.id}`, label: person.name, detail: count(photos.length, 'photo'), icon: 'pi pi-user' })) },
      { id: 'albums', label: 'Albums', items: this.albums.all().map(({ id, name, entries }) => ({ id: `album:${id}`, label: name, detail: count(entries.filter((own) => 'photo' in own).length, 'photo'), icon: 'pi pi-book' })) },
      { id: 'places', label: 'Places', items: this.finder.many().towns.map(({ name, photos }) => ({ id: `words:${name}`, label: name, detail: count(photos.length, 'photo'), icon: 'pi pi-map-marker' })) },
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'page') this.desk.show(value as Page);
    else if (way === 'person') this.desk.go({ page: 'people', person: value });
    else if (way === 'album') this.desk.go({ page: 'albums', album: value });
    else if (way === 'words') this.finder.search(value);
    else if (value === 'add') this.uploads.open.set(true);
    else this.desk.collecting.set([]);
  }
}

/** Whether a key is for the page, and not for a field, a list of choices or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  const target = event.target as Element;
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !document.querySelector('.p-dialog-mask') && !isTypingTarget(target) && !target.closest?.('[role=dialog]:not(.ox-lightbox), [role=menu], [role=slider], .maplibregl-map');
}
