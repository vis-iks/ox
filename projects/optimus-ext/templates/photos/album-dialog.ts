import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Albums } from './albums';
import { Desk } from './desk';
import { GivesBack } from './keyboard';
import { LOOK } from './look';
import { Picture } from './parts';
import { Picked } from './picked';
import { count } from './words';

/** Puts photos in an album you have, or in a new one. Without photos it only makes an empty album. */
@Component({
  selector: 'ox-photos-album-dialog',
  imports: [Button, Dialog, FormsModule, GivesBack, InputText, Picture],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!desk.collecting()" (visibleChange)="desk.collecting.set(null)">
      @if (desk.collecting(); as ids) {
        <form class="line" (ngSubmit)="make()"><input pInputText class="grow" id="photos-album-name" name="name" autocomplete="off" [attr.aria-label]="ids.length ? 'Find or name one' : 'Name of the album'" [placeholder]="ids.length ? 'Find or name one' : 'Name of the album'" [ngModel]="name()" (ngModelChange)="name.set($event)" /><p-button type="submit" [label]="ids.length ? 'New album' : 'Make it'" [disabled]="!name().trim()" /></form>
        @if (ids.length) {
          <ul class="list">
            @for (own of found(); track own.album.id) {
              <li><button type="button" class="plain" (click)="put(own.album.id)">@if (own.cover; as cover) { <ox-photos-picture [photo]="cover" /> } @else { <span class="none"><i class="pi pi-book" aria-hidden="true"></i></span> }<span class="grow"><span class="cut">{{ own.album.name }}</span><span class="muted small">{{ own.many }}</span></span>@if (own.album.members.length) { <i class="pi pi-users muted" title="Shared" aria-label="Shared"></i> }</button></li>
            } @empty { <li class="muted small none-yet">No album is called that. Press Enter to make it.</li> }
          </ul>
        }
      }
    </p-dialog>
  `,
  styles: [LOOK, `
    .list { display: grid; gap: 0.125rem; max-height: 22rem; margin: 0.75rem -0.5rem 0; overflow: auto; }
    .list button { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; width: 100%; padding: 0.375rem 0.5rem; }
    .list button:hover { background: var(--p-content-hover-background); }
    .list button > .grow { display: grid; }
    ox-photos-picture, .none { flex: none; width: 3rem; height: 3rem; border-radius: var(--p-border-radius-md); }
    .none { display: grid; place-content: center; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .none-yet { padding: 0.75rem 0.5rem; }
  `],
})
export class AlbumDialog {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  private readonly picked = inject(Picked);
  protected readonly name = linkedSignal<unknown, string>({ source: this.desk.collecting, computation: () => '' });
  protected readonly title = computed(() => { const many = this.desk.collecting()?.length ?? 0; return many ? `Add ${count(many, 'photo')} to an album` : 'New album'; });
  protected readonly found = computed(() => {
    const words = this.name().trim().toLowerCase();
    return this.albums.all().filter((own) => this.albums.mayAdd(own) && own.name.toLowerCase().includes(words)).map((album) => ({ album, cover: this.albums.cover(album), many: count(this.albums.photosOf(album).length, 'photo') }));
  });

  protected put(album: string): void {
    this.albums.put(album, this.desk.collecting()!);
    this.done();
  }
  protected make(): void {
    const ids = this.desk.collecting();
    if (!ids || !this.name().trim()) return;
    const name = this.name().trim();
    const album = this.albums.create(name, ids);
    this.done();
    if (ids.length) this.desk.say(`${count(ids.length, 'photo')} in the new album ${name}`, { label: 'Open', run: () => this.desk.go({ page: 'albums', album }) });
    else this.desk.go({ page: 'albums', album });
  }
  private done(): void {
    this.desk.collecting.set(null);
    this.picked.clear();
  }
}
