import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { AlbumCover } from './album-cover';
import { Albums } from './albums';
import { Desk } from './desk';
import { Library } from './library';
import { LinkCard } from './link-card';
import { Links } from './links';
import { LOOK, PAGE } from './look';
import { Nothing } from './nothing';
import { Face, Picture } from './parts';
import { People } from './people';
import { count } from './words';

/** Everything that somebody else sees, and what they said: your partner, shared albums, and links. */
@Component({
  selector: 'ox-photos-sharing',
  imports: [AlbumCover, Button, Face, FormsModule, LinkCard, Nothing, OxTimeAgo, Picture, ToggleSwitch],
  template: `
    <div class="main">
      <section class="partner">
        <ox-photos-face class="large" contact="jonas" />
        <div class="grow"><h2>You and Jonas share everything</h2><p class="muted">You see {{ theirs() }}, and Jonas sees yours. Archived and locked photos stay with whoever has them.</p></div>
        <label class="line" for="photos-partner"><span class="small">In my timeline</span><p-toggleswitch inputId="photos-partner" [ngModel]="library.partner()" (ngModelChange)="library.partner.set($event)" /></label>
      </section>
      <section><h2>Shared albums</h2>
        @if (shared().length) { <ul class="covers">@for (own of shared(); track own.id) { <li><ox-photos-album-cover [album]="own" /></li> }</ul> }
        @else { <ox-photos-nothing icon="pi pi-users" title="No shared albums" text="Open an album and press Share." /> }
      </section>
      <section><div><h2>Links</h2><p class="muted">Whoever has the address can open it, also without an account.</p></div>
        @if (links.all().length) { <div class="links">@for (own of links.all(); track own.id) { <ox-photos-link-card [link]="own" /> }</div> }
        @else { <ox-photos-nothing icon="pi pi-link" title="No links" text="Pick a few photos and press Share."><p-button label="To your photos" (onClick)="desk.show('photos')" /></ox-photos-nothing> }
      </section>
    </div>
    <aside><h2>What was said</h2>
      <ul>
        @for (own of news(); track own.remark.id) {
          <li><button type="button" class="plain" (click)="open(own.album.id, own.remark.photo)"><ox-photos-face [contact]="own.remark.who" /><span class="grow"><span class="small from"><strong>{{ own.name }}</strong><span class="muted">in {{ own.album.name }}</span></span><span class="said">{{ own.remark.text }}</span><ox-time-ago class="muted small" [at]="own.remark.at" /></span>@if (own.photo; as photo) { <ox-photos-picture [photo]="photo" /> }</button></li>
        } @empty { <li class="muted small">Nobody wrote anything yet.</li> }
      </ul>
    </aside>
  `,
  styles: [LOOK, PAGE, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) 21rem; align-items: start; gap: 2.5rem; }
    h2 { font-size: 1.125rem; }
    .main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.25rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .partner { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; padding: 1rem 1.25rem; border-radius: var(--p-border-radius-xl); background: color-mix(in srgb, var(--p-content-hover-background) 60%, var(--p-content-background)); }
    .partner .grow { flex: 1 1 16rem; }
    .partner label { cursor: pointer; }
    .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(10rem, 43%), 1fr)); gap: 1.5rem 1.25rem; }
    .links { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(24rem, 100%), 1fr)); align-items: start; gap: 1rem; }
    aside { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    aside button { display: flex; align-items: flex-start; gap: 0.75rem; box-sizing: border-box; width: 100%; padding: 0.625rem 0.5rem; }
    aside button:hover { background: var(--p-content-hover-background); }
    aside .grow { display: grid; gap: 0.125rem; }
    aside ul { margin-inline: -0.5rem; }
    .from { display: flex; flex-wrap: wrap; gap: 0 0.3em; }
    .said { overflow-wrap: anywhere; }
    aside ox-photos-picture { flex: none; width: 3rem; height: 3rem; border-radius: var(--p-border-radius-md); }
    @container (max-width: 64rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class SharingPage {
  protected readonly desk = inject(Desk);
  protected readonly library = inject(Library);
  protected readonly links = inject(Links);
  private readonly albums = inject(Albums);
  private readonly people = inject(People);
  protected readonly theirs = computed(() => count(this.library.photos().filter(({ owner, binned }) => owner === 'jonas' && !binned).length, 'photo'));
  protected readonly shared = computed(() => [...this.albums.theirs(), ...this.albums.shared()]);
  /** The latest comments of others, over all albums. */
  protected readonly news = computed(() => this.shared().flatMap((album) => album.remarks.filter(({ who }) => who !== 'me').map((remark) => ({ album, remark, name: this.people.contact(remark.who).name.split(' ')[0], photo: this.library.photo(remark.photo) }))).sort((a, b) => b.remark.at.getTime() - a.remark.at.getTime()).slice(0, 12));

  protected open(album: string, photo: string | undefined): void {
    this.desk.go({ page: 'albums', album });
    if (photo) this.desk.view(this.albums.photosOf(this.albums.album(album)!).map(({ id }) => id), photo, album);
  }
}
