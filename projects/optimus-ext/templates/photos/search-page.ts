import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { Desk } from './desk';
import { Explore } from './explore';
import { Finder, iconOf } from './finder';
import { PhotoGrid } from './grid';
import { FILLED, LOOK } from './look';
import { Nothing } from './nothing';
import { Face } from './parts';
import { People } from './people';
import { SearchBox } from './search-box';
import { type Clue, without } from './understand';
import { count, upper } from './words';

/** What was found, with the clues the search was read as. Take one away for more, or add one for less. */
@Component({
  selector: 'ox-photos-search',
  imports: [Button, Explore, Face, Nothing, PhotoGrid, SearchBox],
  template: `
    @if (finder.words()) {
      <div class="head">
        @if (screen.phone()) { <ox-photos-search-box /> }
        <h2 class="hidden">Search</h2>
        <ul class="clues" aria-label="Looking for">@for (clue of finder.clues(); track clue.kind + clue.value) { <li>@if (clue.kind === 'person') { <ox-photos-face class="small" [person]="clue.value" /> } @else { <i [class]="icon(clue)" aria-hidden="true"></i> }<span class="cut">{{ clue.label }}</span><button type="button" [attr.aria-label]="'Without ' + clue.label" (click)="drop(clue)"><i class="pi pi-times" aria-hidden="true"></i></button></li> }</ul>
        <span class="muted small" role="status">{{ many() }}</span>
        @if (finder.found().length) { <p-button class="play" size="small" severity="secondary" [text]="true" icon="pi pi-play" label="Slideshow" (onClick)="play()" /> }
      </div>
      <ox-photos-grid name="What was found" groupBy="month" where [photos]="finder.found()">
        <ng-template #head>
          @if (more().length) { <div class="more"><span class="muted small">Narrow it down</span>@for (own of more(); track own.words) { <button type="button" (click)="finder.search(own.words)">@if (own.face) { <ox-photos-face class="small" [person]="own.face" /> }{{ own.label }}</button> }</div> }
        </ng-template>
        <ox-photos-nothing empty icon="pi pi-search" title="Nothing found" [text]="advice()">
          @if (finder.clues().length > 1) { @for (clue of finder.clues(); track clue.kind + clue.value) { <p-button size="small" severity="secondary" [outlined]="true" [label]="'Without ' + clue.label" (onClick)="drop(clue)" /> } } @else { <p-button size="small" severity="secondary" [outlined]="true" label="Look around" (onClick)="desk.search('')" /> }
        </ox-photos-nothing>
      </ox-photos-grid>
    } @else { <div class="page">@if (screen.phone()) { <ox-photos-search-box class="first" /> }<ox-photos-explore /></div> }
  `,
  styles: [LOOK, FILLED, `
    .first { display: block; margin-bottom: 1rem; }
    .page { flex: 1; min-height: 0; overflow: auto; padding: 1rem 1.5rem 1.5rem; }
    ox-photos-search-box { width: 100%; }
    .clues { display: flex; flex-wrap: wrap; gap: 0.5rem; min-width: 0; }
    .clues li { display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; height: 2rem; padding-inline-start: 0.625rem; border-radius: 1rem; background: var(--p-highlight-background); color: var(--p-highlight-color); font-size: 0.9375rem; }
    .clues ox-photos-face { margin-inline-start: -0.375rem; }
    .clues button { display: grid; place-content: center; width: 1.75rem; height: 2rem; padding: 0; border: 0; border-radius: 1rem; background: none; color: inherit; cursor: pointer; }
    .clues button i { font-size: 0.6875rem; }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -2px; }
    .play { margin-inline-start: auto; }
    .more { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0 0.5rem; overflow-x: auto; scrollbar-width: none; }
    .more > * { flex: none; }
    .more button { display: inline-flex; align-items: center; gap: 0.375rem; height: 2rem; padding: 0 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: 1rem; background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .more button:hover { background: var(--p-content-hover-background); }
    .more ox-photos-face { --size: 1.375rem; margin-inline-start: -0.375rem; }
    @media (max-width: 40rem) { .page { padding: 0.75rem 1rem 1.5rem; } .more { padding-inline: 0.5rem; } }
  `],
})
export class SearchPage {
  protected readonly desk = inject(Desk);
  protected readonly finder = inject(Finder);
  private readonly people = inject(People);
  protected readonly screen = injectScreen();
  protected readonly many = computed(() => count(this.finder.found().length, 'result'));
  protected readonly advice = computed(() => (this.finder.clues().length > 1 ? 'No photo has all of this. Leave something out.' : 'Try the name of a person, a town, a thing, a month or a camera.'));
  protected readonly icon = (clue: Clue): string => iconOf(clue.kind);
  /** People, towns and years that are in some of these photos, but not in all. */
  protected readonly more = computed(() => {
    const [found, words, clues] = [this.finder.found(), this.finder.words(), this.finder.clues()];
    if (found.length < 12) return [];
    const tally = (of: (at: number) => readonly string[]): readonly string[] => {
      const all = new Map<string, number>();
      found.forEach((_, at) => of(at).forEach((key) => all.set(key, (all.get(key) ?? 0) + 1)));
      return [...all].filter(([, many]) => many < found.length && many > 1).sort((a, b) => b[1] - a[1]).map(([key]) => key);
    };
    const known = new Set(clues.map(({ value }) => value));
    const has = (kind: Clue['kind']): boolean => clues.some((clue) => clue.kind === kind);
    const people = tally((at) => found[at].people).flatMap((id) => { const own = this.people.person(id); return own?.name && !own.hidden && !known.has(id) ? [{ label: own.name, words: `${words} ${own.name}`, face: id }] : []; }).slice(0, 4);
    const towns = has('place') ? [] : tally((at) => (found[at].spot ? [found[at].spot!.town] : [])).slice(0, 4).map((name) => ({ label: name, words: `${words} ${name}`, face: '' }));
    const years = has('time') ? [] : tally((at) => [String(found[at].at.getFullYear())]).slice(0, 4).sort().reverse().map((name) => ({ label: name, words: `${words} ${name}`, face: '' }));
    const things = has('thing') ? [] : tally((at) => found[at].things).slice(0, 4).map((name) => ({ label: upper(name), words: `${words} ${name}`, face: '' }));
    return [...people, ...towns, ...things, ...years];
  });

  protected drop(clue: Clue): void {
    this.desk.search(without(this.finder.words(), clue));
  }
  protected play(): void {
    this.desk.playing.set({ id: 'search', title: this.finder.clues().map(({ label }) => label).join(', '), about: '', photos: this.finder.found().map(({ id }) => id) });
  }
}
