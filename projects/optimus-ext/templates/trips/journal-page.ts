import { Component, ElementRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { type LightboxItem, OxLightbox } from 'optimus-ext/lightbox';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { Atlas } from './atlas';
import { Desk } from './desk';
import { Journal } from './journal';
import { JournalForm } from './journal-form';
import { LOOK } from './look';
import type { JournalPage as Page, Trip } from './model';
import { Face, PictureView, srcOf } from './parts';
import { Plan } from './plan';
import { TripMap } from './trip-map';
import { Trips } from './trips';
import { count, distance, firstName, listed, shortDay, span, sum, weekdayName } from './words';

/** The trip told again: a page for each day with its text and pictures, and beside it the map of the day you read. */
@Component({
  selector: 'ox-trips-journal-page',
  imports: [Button, Face, JournalForm, OxLightbox, OxRichTextView, PictureView, TripMap],
  template: `
    <div class="scroll" (scroll)="follow()">
      <div class="column">
        <div class="head"><ox-trips-picture [of]="trip().picture" /><div class="on"><h2>{{ trip().name }}</h2><p>{{ head() }}</p></div></div>
        <dl class="sums">@for (own of sums(); track own.name) { <div><dt class="muted small">{{ own.name }}</dt><dd class="number">{{ own.value }}</dd></div> }</dl>
        @for (page of journal.pages(); track page.day) {
          <article [attr.data-day]="page.day">
            <header>
              <span class="mark" [style.background]="trips.color(trip(), page.day)">{{ $index + 1 }}</span>
              <div class="grow"><p class="muted small">{{ weekday(page.day) }} {{ short(page.day) }}{{ page.weather && journal.writing() !== page.day ? ' · ' + page.weather : '' }}</p><h3>{{ page.title || trip().names[page.day] || 'Day ' + ($index + 1) }}</h3></div>
              @if (trips.mayEdit() && journal.writing() !== page.day) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [label]="journal.has(page) ? 'Change' : 'Write'" [ariaLabel]="(journal.has(page) ? 'Change ' : 'Write about ') + short(page.day)" (onClick)="journal.writing.set(page.day)" /> }
            </header>
            @if (journal.writing() === page.day) { <ox-trips-journal-form [page]="page" /> }
            @else {
              @if (page.text) { <ox-rich-text-view class="text" [html]="page.text" /> }
              @if (page.pictures.length) {
                <ul class="pictures" [class.one]="page.pictures.length === 1">
                  @for (own of page.pictures; track own.id) { <li><button type="button" class="plain" [attr.aria-label]="'Open the picture: ' + own.caption" (click)="look(page, own.id)"><ox-trips-picture [of]="own.src" /></button>@if (own.caption) { <span class="muted small">{{ own.caption }}</span> }</li> }
                </ul>
              }
              @if (journal.has(page)) { <p class="line small muted"><ox-trips-face size="small" [id]="page.by" />{{ name(page.by) }}</p> }
              <p class="small muted places">{{ places(page.day) }}</p>
            }
          </article>
        }
      </div>
    </div>
    @if (!screen.phone()) { <div class="map"><ox-trips-map quiet /></div> }
    <ox-lightbox [items]="album()" [open]="viewing() !== null" (openChange)="$event || viewing.set(null)" [index]="viewing() ?? 0" (indexChange)="viewing() !== null && viewing.set($event)" [infoOpen]="false" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); height: 100%; min-height: 0; }
    .scroll { min-height: 0; overflow: auto; overscroll-behavior: contain; }
    .column { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; box-sizing: border-box; max-width: 46rem; margin-inline: auto; padding: 1.5rem 1.5rem 40vh; }
    .head { position: relative; border-radius: var(--p-content-border-radius); overflow: clip; }
    .head ox-trips-picture { height: 14rem; }
    .on { position: absolute; inset: auto 0 0; padding: 3rem 1.25rem 1rem; background: linear-gradient(transparent, rgb(0 0 0 / 65%)); color: #fff; }
    .on h2 { font-size: 1.625rem; }
    .sums { display: flex; flex-wrap: wrap; gap: 0.75rem 2.5rem; }
    dd { font-size: 1.25rem; font-weight: 600; }
    article { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875rem; padding-top: 1.5rem; border-top: 1px solid var(--p-content-border-color); }
    article header { display: flex; align-items: center; gap: 0.875rem; }
    .mark { display: grid; flex: none; place-items: center; width: 2.25rem; height: 2.25rem; border-radius: 50%; color: #fff; font-weight: 700; }
    h3 { font-size: 1.125rem; }
    .text { line-height: 1.65; }
    .pictures { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr)); gap: 0.75rem; }
    .pictures li { display: grid; gap: 0.25rem; }
    .pictures ox-trips-picture { height: 10rem; border-radius: var(--p-content-border-radius); }
    .pictures.one ox-trips-picture { height: 16rem; }
    .pictures .plain { width: 100%; }
    .places { line-height: 1.5; }
    .map { min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    @media (max-width: 40rem) { :host { grid-template-columns: minmax(0, 1fr); } .column { padding: 1rem 1rem 4rem; } }
  `],
})
export class JournalPage {
  private readonly atlas = inject(Atlas);
  private readonly desk = inject(Desk);
  protected readonly journal = inject(Journal);
  private readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  protected readonly screen = injectScreen();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly trip = input.required<Trip>();
  protected readonly weekday = weekdayName;
  protected readonly short = shortDay;
  /** The picture that fills the screen, by its place in the album. */
  protected readonly viewing = signal<number | null>(null);

  private readonly gone = computed(() => this.plan.days().filter(({ day }) => day <= this.desk.today()));
  protected readonly head = computed(() => { const { from, to } = this.trip(); return `${from && to ? span(from, to) : ''}, with ${listed(this.trips.travellers(this.trip()).filter((id) => id !== this.desk.viewer()).map((id) => this.name(id)))}`; });
  protected readonly sums = computed(() => {
    const [metres, walked] = [sum(this.gone().map(({ totals }) => totals.metres)), sum(this.gone().map(({ totals }) => totals.walked))];
    const pictures = sum(this.journal.pages().map((own) => own.pictures.length));
    return [
      { name: 'Days', value: String(this.gone().length) }, { name: 'Places', value: String(new Set(this.gone().flatMap(({ slots }) => slots.flatMap(({ place }) => place?.id ?? []))).size) },
      { name: 'Travelled', value: distance(metres) }, { name: 'On foot', value: distance(walked) }, ...(pictures ? [{ name: 'Pictures', value: String(pictures) }] : []),
    ];
  });
  protected readonly album = computed<readonly LightboxItem[]>(() => this.journal.pages().flatMap(({ day, pictures }) => pictures.map(({ id, src, caption }) => ({ id: `${day} ${id}`, title: caption || shortDay(day), src: srcOf(src), width: 640, height: 400, details: [{ label: 'Day', value: shortDay(day) }] }))));

  constructor() {
    // Comes in at the day that is being written, or that the plan was about.
    let done = false;
    effect(() => {
      const day = this.journal.writing() ?? this.atlas.focus();
      if (done) return;
      done = true;
      if (day) untracked(() => setTimeout(() => { const [own, scroll] = [this.host.querySelector(`[data-day="${day}"]`), this.host.querySelector('.scroll')]; if (own && scroll) scroll.scrollTop += own.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 16; }));
    });
    // The button that opened a page for writing comes back when it closes, and the keyboard with it.
    let before: string | null = null;
    effect(() => {
      const [day, now] = [before, this.journal.writing()];
      before = now;
      if (day && !now) setTimeout(() => this.host.querySelector<HTMLElement>(`[data-day="${day}"] header button`)?.focus({ preventScroll: true }));
    });
  }

  protected name(id: string): string {
    return firstName(this.desk.person(id).name);
  }
  protected places(day: string): string {
    const slots = this.gone().find((own) => own.day === day)?.slots ?? [];
    const names = [...new Set(slots.filter(({ place, booking }) => place && booking?.kind !== 'plane').map(({ title }) => title))];
    return names.length ? `${count(names.length, 'stop')}: ${names.join(', ')}` : '';
  }
  protected look(page: Page, id: string): void {
    this.viewing.set(this.album().findIndex((own) => own.id === `${page.day} ${id}`));
  }

  /** The map goes along with the page that you read. */
  protected follow(): void {
    const scroll = this.host.querySelector<HTMLElement>('.scroll')!;
    const line = scroll.getBoundingClientRect().top + scroll.clientHeight / 3;
    const own = [...this.host.querySelectorAll<HTMLElement>('[data-day]')].filter((page) => page.getBoundingClientRect().top < line).at(-1);
    this.atlas.focus.set(own?.dataset['day'] ?? null);
  }
}
