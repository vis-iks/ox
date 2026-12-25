import { Component, computed, inject, input } from '@angular/core';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { Albums } from './albums';
import { Cover } from './cover';
import type { Album } from './model';
import { People } from './people';
import { count } from './words';

/** An album on a page with albums: its cover, how much is in it, and with whom it is shared. */
@Component({
  selector: 'ox-photos-album-cover',
  imports: [Cover, OxAvatarStack],
  template: `
    <ox-photos-cover [name]="album().name" [detail]="detail()" [photo]="cover()" [to]="{ page: 'albums', album: album().id }" />
    @if (who().length) { <ox-avatar-stack size="small" [max]="4" [people]="who()" /> }
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; }
    ox-avatar-stack { position: absolute; inset: 0.5rem 0.5rem auto auto; pointer-events: none; --ox-avatar-stack-ground: #fff; }
  `,
})
export class AlbumCover {
  private readonly albums = inject(Albums);
  private readonly people = inject(People);
  readonly album = input.required<Album>();
  protected readonly cover = computed(() => this.albums.cover(this.album()));
  protected readonly detail = computed(() => {
    const own = this.album();
    const many = own.entries.length ? count(this.albums.photosOf(own).length, 'photo') : 'Empty';
    return own.owner === 'me' ? many : `${many}, from ${this.people.contact(own.owner).name.split(' ')[0]}`;
  });
  /** With whom it is shared, or from whom it is. */
  protected readonly who = computed(() => {
    const { owner, members } = this.album();
    return (owner === 'me' ? members.map(({ who }) => who) : [owner]).map((id) => this.people.contact(id)).map(({ name, face }) => ({ name, image: face && this.people.face(face) }));
  });
}
