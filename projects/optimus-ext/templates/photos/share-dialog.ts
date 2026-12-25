import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Albums } from './albums';
import { Desk } from './desk';
import { GivesBack } from './keyboard';
import { LinkCard } from './link-card';
import { LinkForm } from './link-form';
import { Links } from './links';
import { LOOK } from './look';
import { Members } from './members';
import { Picked } from './picked';
import { count } from './words';

/** Shares an album with people or by a link, or a few photos by a link. */
@Component({
  selector: 'ox-photos-share-dialog',
  imports: [Button, Dialog, FormsModule, GivesBack, LinkCard, LinkForm, Members, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!desk.sharing()" (visibleChange)="close()">
      @if (desk.sharing(); as own) {
        <div class="stack">
          @if (album() || !link()) { <p-selectbutton fluid optionLabel="name" optionValue="id" ariaLabel="How to share" [allowEmpty]="false" [options]="ways" [ngModel]="way()" (ngModelChange)="way.set($event)" /> }
          @if (way() === 'people') {
            @if (album(); as album) { <ox-photos-members [album]="album" /> }
            @else { <p>Put these in an album, and share that with the people you choose. They can like and comment, and add their own.</p><p-button icon="pi pi-book" label="Choose or make an album" (onClick)="toAlbum()" /> }
          } @else {
            @for (one of links(); track one.id) { <ox-photos-link-card [link]="one" [fresh]="one.id === link()" /> }
            @if (more() || !links().length) { <ox-photos-link-form [closable]="!!links().length" [album]="own.album" [photos]="own.photos" (made)="link.set($event.id); more.set(false)" (closed)="more.set(false)" /> }
            @else if (own.album) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Another link" (onClick)="more.set(true)" /> }
          }
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK],
})
export class ShareDialog {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  private readonly store = inject(Links);
  private readonly picked = inject(Picked);
  protected readonly ways = [{ id: 'people', name: 'With people' }, { id: 'link', name: 'By link' }];
  protected readonly way = linkedSignal<unknown, 'people' | 'link'>({ source: this.desk.sharing, computation: () => (this.desk.sharing()?.album ? 'people' : 'link') });
  /** The link that was made just now. */
  protected readonly link = linkedSignal<unknown, string | null>({ source: this.desk.sharing, computation: () => null });
  protected readonly more = linkedSignal<unknown, boolean>({ source: this.desk.sharing, computation: () => false });
  protected readonly album = computed(() => this.albums.album(this.desk.sharing()?.album));
  protected readonly links = computed(() => (this.album() ? this.store.ofAlbum(this.album()!.id) : [this.store.link(this.link())].flatMap((own) => own ?? [])));
  protected readonly title = computed(() => (this.album() ? `Share ${this.album()!.name}` : `Share ${count(this.desk.sharing()?.photos.length ?? 0, 'photo')}`));

  protected toAlbum(): void {
    const photos = this.desk.sharing()!.photos;
    this.desk.sharing.set(null);
    this.desk.collecting.set(photos);
  }
  protected close(): void {
    if (this.link()) this.picked.clear();
    this.desk.sharing.set(null);
  }
}
