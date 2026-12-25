import { Component, computed, inject } from '@angular/core';
import { Cover } from './cover';
import { Finder } from './finder';
import { Library } from './library';
import { LOOK } from './look';
import type { Photo } from './model';
import { Face, PlaceLink } from './parts';
import { People } from './people';
import { count, number, upper } from './words';

const MOST = 12;
/** The clearest of a few, for the cover. */
const nice = (photos: readonly Photo[]): Photo => photos.find(({ favourite, sharp }) => favourite && sharp > 0.4) ?? photos.find(({ sharp }) => sharp > 0.4) ?? photos[0];

/** What there is to look for, before you typed anything: people, places, things and kinds. */
@Component({
  selector: 'ox-photos-explore',
  imports: [Cover, Face, PlaceLink],
  template: `
    @if (people.named().length) {
      <section><div class="line"><h2 class="grow">People</h2><a class="link small all" [oxPlace]="{ page: 'people' }">All people</a></div>
        <ul class="faces">@for (own of people.named().slice(0, 10); track own.person.id) { <li><a [oxPlace]="{ page: 'people', person: own.person.id }"><ox-photos-face [person]="own.person.id" /><span>{{ own.person.name.split(' ')[0] }}</span></a></li> }</ul>
      </section>
    }
    @if (towns().length) {
      <section><div class="line"><h2 class="grow">Places</h2><a class="link small all" [oxPlace]="{ page: 'map' }">On the map</a></div>
        <ul class="covers">@for (own of towns(); track own.name) { <li><ox-photos-cover [name]="own.name" [detail]="own.many" [photo]="own.cover" [to]="{ page: 'search', words: own.name }" /></li> }</ul>
      </section>
    }
    <section><h2>Things</h2><ul class="covers">@for (own of things(); track own.name) { <li><ox-photos-cover [name]="own.name" [detail]="own.many" [photo]="own.cover" [to]="{ page: 'search', words: own.name }" /></li> }</ul></section>
    <section><h2>Kinds</h2><ul class="kinds">@for (own of kinds(); track own.words) { <li><a [oxPlace]="{ page: 'search', words: own.words }"><i [class]="own.icon" aria-hidden="true"></i><span class="grow">{{ own.name }}</span><span class="muted small number">{{ own.many }}</span></a></li> }</ul></section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; padding-block: 0.5rem 1rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875rem; }
    h2 { font-size: 1.125rem; }
    .all { color: var(--p-text-muted-color); }
    .faces { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.75rem, 1fr)); gap: 1rem 0.75rem; }
    .faces a { display: grid; justify-items: center; gap: 0.5rem; color: inherit; font-size: 0.9375rem; text-align: center; text-decoration: none; border-radius: var(--p-content-border-radius); }
    .faces a:hover { color: var(--p-primary-color); }
    .faces ox-photos-face { --size: 5.5rem; }
    .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(9.5rem, 40%), 1fr)); gap: 1.25rem 1rem; }
    .kinds { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); gap: 0 1.5rem; }
    .kinds a { display: flex; align-items: center; gap: 0.75rem; padding: 0.625rem 0.5rem; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    .kinds a:hover { background: var(--p-content-hover-background); }
    .kinds i { color: var(--p-text-muted-color); }
    @media (max-width: 40rem) { .faces { grid-template-columns: repeat(4, minmax(0, 1fr)); } .faces ox-photos-face { --size: 4rem; } }
  `],
})
export class Explore {
  protected readonly people = inject(People);
  private readonly finder = inject(Finder);
  private readonly library = inject(Library);
  private readonly cards = (all: readonly { readonly name: string; readonly photos: readonly Photo[] }[]) => all.slice(0, MOST).map(({ name, photos }) => ({ name: upper(name), many: count(photos.length, 'photo'), cover: nice(photos) }));
  protected readonly towns = computed(() => this.cards(this.finder.many().towns));
  /** Words that say little about a picture are left to the search itself. */
  protected readonly things = computed(() => { const seen = new Set<Photo>(); return this.cards(this.finder.many().things.filter(({ name }) => !['portrait', 'group', 'table', 'text', 'phone', 'paper', 'water', 'houses'].includes(name)).filter(({ photos }) => { const own = nice(photos); return !seen.has(own) && !!seen.add(own); })); });
  protected readonly kinds = computed(() => {
    const live = this.library.live();
    const many = (which: (photo: Photo) => boolean): string => number(live.filter(which).length);
    return [
      { name: 'Videos', words: 'videos', icon: 'pi pi-video', many: many(({ kind }) => kind === 'video') },
      { name: 'Moving pictures', words: 'moving pictures', icon: 'pi pi-bullseye', many: many(({ kind }) => kind === 'moving') },
      { name: 'Panoramas', words: 'panoramas', icon: 'pi pi-arrows-h', many: many(({ width, height }) => width > height * 2) },
      { name: 'Screenshots', words: 'screenshots', icon: 'pi pi-mobile', many: many(({ things }) => things.includes('screenshot')) },
      { name: 'Papers and tickets', words: 'documents', icon: 'pi pi-file', many: many(({ things }) => things.includes('document')) },
    ];
  });
}
