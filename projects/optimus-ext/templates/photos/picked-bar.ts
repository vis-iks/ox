import { Component, computed, inject, input } from '@angular/core';
import { type MenuItem, ConfirmationService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Albums } from './albums';
import { Desk } from './desk';
import { download } from './download';
import { isForPage } from './jump';
import { Library } from './library';
import { Picked } from './picked';
import { count } from './words';

/** What you can do with what is picked. The bin and the locked folder have their own answers. */
@Component({
  selector: 'ox-photos-picked-bar',
  imports: [Button, Menu, OxSelectionBar],
  template: `
    <ox-selection-bar floating [count]="picked.ids().length" [countLabel]="words()" [clearLabel]="phone() ? 'None' : null" (onClear)="picked.clear()">
      @switch (desk.place().page) {
        @case ('bin') {
          <p-button size="small" [text]="true" icon="pi pi-undo" label="Put back" (onClick)="picked.with(restore)" />
          <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Delete for good" (onClick)="erase()" />
        }
        @case ('locked') {
          <p-button size="small" [text]="true" icon="pi pi-lock-open" label="Take out of the folder" (onClick)="picked.with(unlock)" />
          <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="picked.with(bin)" />
        }
        @default {
          <p-button size="small" [text]="true" icon="pi pi-share-alt" [label]="phone() ? undefined : 'Share'" ariaLabel="Share" (onClick)="desk.sharing.set({ photos: picked.ids() })" />
          <p-button size="small" [text]="true" icon="pi pi-plus" [label]="phone() ? undefined : 'Album'" ariaLabel="Add to an album" (onClick)="desk.collecting.set(picked.ids())" />
          <p-button size="small" [text]="true" [icon]="picked.allFavourite() ? 'pi pi-heart-fill' : 'pi pi-heart'" [label]="phone() ? undefined : 'Favourite'" [ariaLabel]="picked.allFavourite() ? 'Take out of favourites' : 'Add to favourites'" (onClick)="favourite()" />
          <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" [label]="phone() ? undefined : 'Delete'" ariaLabel="Delete" title="Move to the bin" (onClick)="picked.with(bin)" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More to do with these" title="More" (onClick)="more.toggle($event)" />
        }
      }
    </ox-selection-bar>
    <p-menu #more appendTo="body" [popup]="true" [model]="actions()" />
  `,
  styles: `:host { display: contents; } p-menu { display: contents; } @media (max-width: 40rem) { p-button { --p-button-sm-padding-x: 0.5rem; } }`,
  host: { '(document:keydown)': 'key($event)' },
})
export class PickedBar {
  protected readonly desk = inject(Desk);
  protected readonly picked = inject(Picked);
  private readonly library = inject(Library);
  /** On a phone there is only room for the icons. */
  protected readonly phone = injectScreen().phone;
  private readonly albums = inject(Albums);
  private readonly ask = inject(ConfirmationService);
  /** The album these are picked in. */
  readonly album = input<string>();
  protected readonly words = computed(() => (this.phone() ? String(this.picked.ids().length) : count(this.picked.ids().length, 'photo')));
  protected readonly restore = (ids: readonly string[]): void => this.library.restore(ids);
  protected readonly unlock = (ids: readonly string[]): void => this.library.lock(ids, false);
  protected readonly bin = (ids: readonly string[]): void => this.library.toBin(ids);

  protected readonly actions = computed<MenuItem[]>(() => {
    const [ids, photos, album] = [this.picked.ids(), this.picked.photos(), this.albums.album(this.album())];
    const archived = photos.length > 0 && photos.every((own) => own.archived);
    const mine = this.picked.mine().length > 1;
    return [
      ...(album && this.albums.mayAdd(album) ? [...(ids.length === 1 ? [{ label: 'Use as cover', icon: 'pi pi-image', command: () => { this.albums.setCover(album.id, ids[0]); this.picked.clear(); } }] : []), { label: 'Take out of the album', icon: 'pi pi-minus-circle', command: () => { this.albums.takeOut(album.id, ids); this.picked.clear(); } }, { separator: true }] : []),
      { label: 'Download', icon: 'pi pi-download', command: () => { void download(photos); this.desk.say(`${count(ids.length, 'photo')} on the way to your downloads`); } },
      { label: archived ? 'Back in the timeline' : 'Archive', icon: archived ? 'pi pi-replay' : 'pi pi-inbox', command: () => this.picked.with((own) => this.library.toArchive(own, !archived)) },
      { label: 'Change date and time', icon: 'pi pi-calendar', command: () => this.desk.dating.set(ids) },
      { label: 'Change place', icon: 'pi pi-map-marker', command: () => this.desk.placing.set(ids) },
      ...(mine ? [{ label: 'Put in one stack', icon: 'pi pi-clone', command: () => this.picked.with((own) => this.library.stack(own)) }] : []),
      { label: 'Move to the locked folder', icon: 'pi pi-lock', command: () => this.picked.with((own) => this.library.lock(own, true)) },
    ];
  });

  protected favourite(): void {
    const on = !this.picked.allFavourite();
    this.picked.with((ids) => this.library.favourite(ids, on));
  }
  protected erase(): void {
    const ids = this.picked.ids();
    this.ask.confirm({
      header: `Delete ${count(ids.length, 'photo')} for good?`, message: 'This cannot be undone. They are gone from all albums and links too.',
      acceptButtonProps: { label: 'Delete for good', severity: 'danger' }, rejectButtonProps: { label: 'Cancel', severity: 'secondary', text: true },
      accept: () => { this.library.erase(ids); this.picked.clear(); },
    });
  }
  /** The same letters as in the viewer, for everything that is picked. */
  protected key(event: KeyboardEvent): void {
    if (!this.picked.ids().length || this.desk.covered() || this.desk.isLed() || !isForPage(event) || event.repeat) return;
    const page = this.desk.place().page;
    const calm = page !== 'bin' && page !== 'locked';
    if (event.key === 'Delete' || event.key === 'Backspace') { if (page === 'bin') this.erase(); else this.picked.with(this.bin); }
    else if (event.key === 'f' && calm) this.favourite();
    else if (event.key === 'a' && calm) this.picked.with((ids) => this.library.toArchive(ids, page !== 'archive'));
    else if (event.key === 'l' && calm) this.desk.collecting.set(this.picked.ids());
    else if (event.key === 'Escape') this.picked.clear();
    else return;
    event.preventDefault();
  }
}
