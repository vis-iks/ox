import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup, type PaletteItem } from 'optimus-ext/command-palette';
import { ME } from './model';
import { Menus } from './menus';
import { Places, roomsOf } from './places';
import { View } from './view';
import { Voice } from './voice';

/** Ctrl or Command with K: go to any channel or person, or do something. */
@Component({
  selector: 'ox-team-chat-switcher',
  imports: [OxCommandPalette],
  template: `<ox-command-palette [(visible)]="view.switcher" [groups]="groups()" placeholder="Where to?" (onPick)="pick($event.item)" />`,
})
export class Switcher {
  protected readonly view = inject(View);
  private readonly places = inject(Places);
  private readonly menus = inject(Menus);
  private readonly voice = inject(Voice);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => [
    { id: 'rooms', label: 'Channels', items: this.places.spaces().flatMap((space) => roomsOf(space).map((room): PaletteItem => ({ id: `room ${room.id}`, label: room.name, detail: space.name, icon: room.icon, keywords: room.topic ? [room.topic] : [] }))) },
    { id: 'people', label: 'People', items: this.places.people().filter((person) => person.id !== ME).map(({ id, name, status }): PaletteItem => ({ id: `person ${id}`, label: name, detail: status, icon: 'pi pi-user' })) },
    {
      id: 'do',
      label: 'Do',
      items: [
        { id: 'do search', label: 'Search messages', icon: 'pi pi-search' },
        { id: 'do inbox', label: 'Show mentions', icon: 'pi pi-inbox' },
        { id: 'do status', label: 'Set a status', icon: 'pi pi-face-smile' },
        { id: 'do space', label: 'New space', icon: 'pi pi-plus' },
        { id: 'do settings', label: 'Settings', icon: 'pi pi-cog' },
      ],
    },
  ]);

  protected pick({ id }: PaletteItem): void {
    const [kind, what] = id.split(' ');
    if (kind === 'person') this.menus.write(what);
    else if (kind === 'room') {
      if (this.places.roomOf(what)?.kind === 'voice') this.voice.join(what);
      this.view.go(what);
    } else if (what === 'search' || what === 'inbox') this.view.show({ kind: what });
    else if (what === 'settings') this.view.dialog.set({ kind: 'settings', section: 'profile' });
    else this.view.dialog.set({ kind: what === 'status' ? 'status' : 'space' });
  }
}
