import { Component, computed, inject } from '@angular/core';
import { Desk } from './desk';
import { PhotoGrid } from './grid';
import { Library } from './library';
import { FILLED, LOOK } from './look';
import { Nothing } from './nothing';

/** Favourites and the archive: the same grid with less in it. */
@Component({
  selector: 'ox-photos-shelf',
  imports: [Nothing, PhotoGrid],
  template: `
    <ox-photos-grid stacks [groupBy]="own().by" [name]="own().name" [photos]="own().photos">
      @if (own().about && own().photos.length) { <ng-template #head><p class="muted about">{{ own().about }}</p></ng-template> }
      <ox-photos-nothing empty [icon]="own().icon" [title]="own().none" [text]="own().how" />
    </ox-photos-grid>
  `,
  styles: [LOOK, FILLED, `.about { padding-top: 1rem; }`],
})
export class ShelfPage {
  private readonly desk = inject(Desk);
  private readonly library = inject(Library);
  protected readonly own = computed(() => (this.desk.place().page === 'archive'
    ? { name: 'Archive', by: 'none' as const, icon: 'pi pi-inbox', photos: this.library.archive(), about: 'These stay out of the timeline and the memories. You still find them in albums and by searching.', none: 'The archive is empty', how: 'Screenshots, notes and tickets clutter the timeline. Put them here and you still find them by searching.' }
    : { name: 'Favourites', by: 'month' as const, icon: 'pi pi-heart', photos: this.library.favourites(), about: '', none: 'No favourites yet', how: 'Press the heart on a photo you love. It comes here, and more often in your memories.' }));
}
