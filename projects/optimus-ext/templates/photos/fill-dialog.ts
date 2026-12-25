import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxJustifiedGrid } from 'optimus-ext/justified-grid';
import { Albums } from './albums';
import { Desk } from './desk';
import { Finder, fits } from './finder';
import { GivesBack } from './keyboard';
import { Library, type Tile, tileOf } from './library';
import { LOOK } from './look';
import { PhotoTile, labelOf } from './parts';
import { Sweep } from './sweep';
import { understand } from './understand';
import { count } from './words';

/** Chooses photos from the library for an album. What is in it already is left out. */
@Component({
  selector: 'ox-photos-fill-dialog',
  imports: [Button, Dialog, FormsModule, GivesBack, InputText, OxJustifiedGrid, PhotoTile, Sweep],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Add to ' + (album()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(64rem, calc(100vw - 2rem))' }" [visible]="!!album()" (visibleChange)="desk.filling.set(null)">
      @if (album()) {
        <input pInputText fluid class="find" autocomplete="off" aria-label="Search your photos" placeholder="Search people, places and dates" [ngModel]="words()" (ngModelChange)="words.set($event)" />
        <ox-justified-grid #grid ariaLabel="Photos to add" [oxPhotosSweep]="grid" [sweepIds]="ids()" [sweepPicked]="chosen()" (swept)="chosen.set($event)" [items]="tiles()" [rowHeight]="120" [labelFor]="label" [selectedIds]="chosen()" (selectedIdsChange)="chosen.set($event)" (open)="toggle($event)" emptyText="Nothing found"><ng-template #tile let-item><ox-photos-tile [photo]="item.photo" /></ng-template></ox-justified-grid>
      }
      <ng-template #footer><span class="grow small muted" role="status">{{ chosen().length ? many() + ' chosen' : 'Press photos to choose them, or drag over them.' }}</span><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.filling.set(null)" /><p-button label="Add" [disabled]="!chosen().length" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.find { margin-bottom: 0.75rem; } ox-justified-grid { height: min(58vh, 36rem); user-select: none; }`],
})
export class FillDialog {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  private readonly library = inject(Library);
  private readonly finder = inject(Finder);
  protected readonly album = computed(() => this.albums.album(this.desk.filling()));
  protected readonly words = linkedSignal<unknown, string>({ source: this.desk.filling, computation: () => '' });
  protected readonly chosen = linkedSignal<unknown, readonly string[]>({ source: this.desk.filling, computation: () => [] });
  protected readonly many = computed(() => count(this.chosen().length, 'photo'));
  protected readonly tiles = computed(() => {
    const album = this.album();
    if (!album) return [];
    const inside = new Set(album.entries.flatMap((own) => ('photo' in own ? own.photo : [])));
    const clues = understand(this.words(), this.finder.known());
    return this.library.live().filter((own) => !inside.has(own.id) && (!clues.length || fits(own, clues))).map(tileOf);
  });
  protected readonly ids = computed(() => this.tiles().map(({ id }) => id));
  protected readonly label = ({ photo }: Tile): string => labelOf(photo);

  protected toggle({ id }: Tile): void {
    this.chosen.update((all) => (all.includes(id) ? all.filter((own) => own !== id) : [...all, id]));
  }
  protected save(): void {
    this.albums.put(this.album()!.id, this.chosen());
    this.desk.filling.set(null);
  }
}
