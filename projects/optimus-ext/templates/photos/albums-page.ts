import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { AlbumCover } from './album-cover';
import { Albums } from './albums';
import { Desk } from './desk';
import { LOOK, PAGE } from './look';
import type { Album } from './model';
import { Nothing } from './nothing';

type Order = 'new' | 'name' | 'many';
/** All albums, yours and those of others you are in. */
@Component({
  selector: 'ox-photos-albums',
  imports: [AlbumCover, Button, FormsModule, IconField, InputIcon, InputText, Nothing, Select],
  template: `
    <div class="bar">
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input pInputText fluid autocomplete="off" aria-label="Find an album" placeholder="Find an album" [ngModel]="words()" (ngModelChange)="words.set($event)" /></p-iconfield>
      <p-select ariaLabel="Order" appendTo="body" optionLabel="name" optionValue="id" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
      <p-button class="new" icon="pi pi-plus" label="New album" (onClick)="desk.collecting.set([])" />
    </div>
    @for (group of groups(); track group.name) {
      <section><h2>{{ group.name }}</h2><ul>@for (own of group.albums; track own.id) { <li><ox-photos-album-cover [album]="own" /></li> }</ul></section>
    } @empty { <ox-photos-nothing icon="pi pi-book" [title]="words() ? 'No album is called that' : 'No albums yet'" [text]="words() ? '' : 'Bring photos of a journey, a person or a year together.'" /> }
  `,
  styles: [LOOK, PAGE, `
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; }
    .find { flex: 0 1 20rem; }
    .new { margin-inline-start: auto; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; margin-bottom: 2.25rem; }
    h2 { font-size: 1.125rem; }
    @media (max-width: 40rem) { .find { flex-basis: 100%; } }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(11.5rem, 43%), 1fr)); gap: 1.5rem 1.25rem; }
  `],
})
export class AlbumsPage {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  protected readonly words = signal('');
  protected readonly order = signal<Order>('new');
  protected readonly orders: { id: Order; name: string }[] = [{ id: 'new', name: 'Newest first' }, { id: 'name', name: 'By name' }, { id: 'many', name: 'Most photos first' }];
  protected readonly groups = computed(() => {
    const words = this.words().trim().toLowerCase();
    const sorted = (all: readonly Album[]): readonly Album[] => all.filter(({ name, about }) => `${name} ${about}`.toLowerCase().includes(words)).sort((a, b) => (this.order() === 'name' ? a.name.localeCompare(b.name) : this.order() === 'many' ? b.entries.length - a.entries.length : b.made.getTime() - a.made.getTime()));
    return [{ name: 'Your albums', albums: sorted(this.albums.mine()) }, { name: 'Shared with you', albums: sorted(this.albums.theirs()) }].filter(({ albums }) => albums.length);
  });
}
