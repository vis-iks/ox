import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Albums } from './albums';
import { Desk } from './desk';
import { InfoPeople } from './info-people';
import { InfoPlace } from './info-place';
import { Library, tileOf } from './library';
import { Links } from './links';
import { FIELDS, LOOK } from './look';
import type { Photo } from './model';
import { Picture, PlaceLink } from './parts';
import { People } from './people';
import { Talk } from './talk';
import { ageOn, clock, count, fullDay, number, size, since } from './words';

/** Everything there is to know about a photo: words, when, who, where, with what, and in which albums. */
@Component({
  selector: 'ox-photos-info',
  imports: [Button, FormsModule, InfoPeople, InfoPlace, Picture, PlaceLink, Talk, Textarea],
  template: `
    @let own = photo();
    @if (mine()) { <textarea pTextarea class="about" rows="1" autoResize aria-label="Description" placeholder="Write a description" [ngModel]="own.about" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="library.describe(own.id, $event)"></textarea> }
    @else if (own.about) { <p>{{ own.about }}</p> }
    @if (own.owner !== 'me' && !guest()) { <p class="muted small">Taken by {{ people.contact(own.owner).name }}</p> }

    <section class="row">
      <i class="pi pi-calendar" aria-hidden="true"></i>
      <div class="grow"><p>{{ day() }}</p><p class="muted small">{{ time() }}</p>@for (line of ages(); track line) { <p class="muted small">{{ line }}</p> }</div>
      @if (mine()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change date and time" title="Change date and time" (onClick)="desk.dating.set([own.id])" /> }
    </section>

    @if (!guest()) { <ox-photos-info-people [photo]="own" /> }
    @if (details()) { <ox-photos-info-place [photo]="own" [fixed]="!mine()" /> }

    @if (own.shot && details(); as shot) {
      <section class="row"><i class="pi pi-camera" aria-hidden="true"></i><div class="grow"><p>{{ own.shot!.camera }}</p><p class="muted small">{{ own.shot!.lens }}</p><p class="muted small settings"><span>ƒ/{{ own.shot!.aperture }}</span><span>{{ shutter() }}</span><span>{{ own.shot!.focal }} mm</span><span>ISO {{ own.shot!.iso }}</span></p></div></section>
    }
    <section class="row"><i [class]="own.kind === 'video' ? 'pi pi-video' : 'pi pi-image'" aria-hidden="true"></i><div class="grow"><p class="name">{{ own.name }}</p><p class="muted small settings">@for (part of file(); track part) { <span>{{ part }}</span> }</p>@if (own.edit) { <p class="muted small">Edited. The original is kept.</p> }</div></section>

    @if (!guest()) {
      @if (own.things.length) { <section class="row"><i class="pi pi-tag" aria-hidden="true"></i><p class="things">@for (thing of own.things; track thing) { <a class="link" [oxPlace]="{ page: 'search', words: thing }">{{ thing }}</a> }</p></section> }
      @if (albums().length) {
        <section><h3>In {{ albumWords() }}</h3>
          <ul>@for (album of albums(); track album.id) { <li><a class="album" [oxPlace]="{ page: 'albums', album: album.id }">@if (album.cover; as cover) { <ox-photos-picture [photo]="cover" /> }<span class="cut">{{ album.name }}</span></a></li> }</ul>
        </section>
      }
    }
    @if (album() && !guest()) { <ox-photos-talk [album]="album()!" [photo]="own.id" /> }
  `,
  styles: [LOOK, FIELDS, `
    :host { display: grid; gap: 1.25rem; margin-bottom: 1.5rem; font-size: 0.9375rem; }
    .about { width: 100%; }
    .row { display: flex; align-items: flex-start; gap: 0.75rem; }
    .row > i { flex: none; width: 1.25rem; margin-top: 0.25rem; text-align: center; color: var(--p-text-muted-color); }
    .name { overflow-wrap: anywhere; }
    .settings, .things { display: flex; flex-wrap: wrap; gap: 0 0.75rem; }
    h3 { margin-bottom: 0.5rem; font-size: 0.875rem; }
    .album { display: flex; align-items: center; gap: 0.75rem; padding: 0.25rem; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    .album:hover { background: var(--p-content-hover-background); }
    .album ox-photos-picture { flex: none; width: 2.5rem; height: 2.5rem; border-radius: var(--p-border-radius-md); }
  `],
})
export class InfoPanel {
  protected readonly desk = inject(Desk);
  protected readonly library = inject(Library);
  protected readonly people = inject(People);
  private readonly store = inject(Albums);
  private readonly links = inject(Links);
  readonly photo = input.required<Photo>();
  readonly album = input<string>();
  /** Somebody with a link sees less. */
  readonly guest = input(false, { transform: booleanAttribute });
  protected readonly mine = computed(() => this.photo().owner === 'me' && !this.guest() && !this.photo().binned);
  protected readonly details = computed(() => !this.guest() || (this.links.link(this.desk.place().link)?.details ?? false));
  protected readonly day = computed(() => fullDay(this.photo().at));
  protected readonly time = computed(() => `${clock(this.photo().at)}, ${since(this.photo().at)}`);
  /** How old the children were. */
  protected readonly ages = computed(() => (this.guest() ? [] : this.photo().people.flatMap((id) => { const own = this.people.person(id); return own?.name && own.born && Number(own.born.slice(0, 4)) > 2005 ? [`${own.name}, ${ageOn(own.born, this.photo().at)}`] : []; })));
  protected readonly shutter = computed(() => { const speed = this.photo().shot!.speed; return speed > 1 ? `1/${speed} s` : `${speed} s`; });
  protected readonly file = computed(() => {
    const { width, height } = tileOf(this.photo());
    return [this.photo().kind === 'video' ? '' : `${number(Math.round((width * height) / 1e5) / 10)} MP`, `${width} × ${height}`, size(this.photo().bytes)].filter(Boolean);
  });
  protected readonly albums = computed(() => this.store.withPhoto(this.photo().id).map((own) => ({ id: own.id, name: own.name, cover: this.store.cover(own) })));
  protected readonly albumWords = computed(() => count(this.albums().length, 'album'));
}
