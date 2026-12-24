import { Component, computed, effect, inject, viewChild } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { type LightboxItem, OxLightbox } from 'optimus-ext/lightbox';
import { OxMapSearch, OxMapSearchRow } from 'optimus-ext/map-search';
import { OxMapShell, OxShellSidebarHead, type ShellRailItem } from 'optimus-ext/map-shell';
import { DirectionsPanel } from './explore/directions-panel';
import { ListsPanel } from './explore/lists-panel';
import { MapView } from './explore/map-view';
import { NoticeArea, Notices } from './explore/notice';
import { PinPanel } from './explore/pin-panel';
import { PlaceForm } from './explore/place-form';
import { PlacePanel } from './explore/place-panel';
import { Places } from './explore/places';
import { Results } from './explore/results';
import { ShareDialog } from './explore/share';
import { Timeline } from './explore/timeline';
import { TimelinePanel } from './explore/timeline-panel';
import { Trip } from './explore/trip';

/**
 * Finding places and remembering them, as in Google Maps: search and filter, read and write reviews, keep
 * lists, get directions past several stops, and look back at your days. `Places`, `Trip` and `Timeline`
 * in `explore/` hold everything in memory: put your search, your route service and your history there.
 */
@Component({
  selector: 'ox-explore-page',
  imports: [DirectionsPanel, ListsPanel, MapView, NoticeArea, OxLightbox, OxMapSearch, OxMapSearchRow, OxMapShell, OxShellSidebarHead, PinPanel, PlaceForm, PlacePanel, Results, ShareDialog, TimelinePanel],
  providers: [MessageService, Notices, Places, Timeline, Trip],
  template: `
    <ox-map-shell railLabels [items]="items" [(panel)]="places.panel" [sidebarTitle]="title()" [sidebarView]="view()">
      @if (places.panel() === 'explore') {
        <ng-template oxShellSidebarHead>
          <ox-map-search
            placeholder="Places, streets, coordinates" [(value)]="places.text" [map]="places.map()?.controller ?? null" [loading]="places.looking()" [results]="places.suggestions()" [recent]="places.recent()" [flyOnSelect]="false"
            (onSearch)="places.suggest($event)" (onSelect)="places.choose($event)" (onClear)="places.reset()" (keydown.enter)="enter()"
          >
            <ng-template oxMapSearchRow let-it let-parts="parts">
              <i [class]="it.icon" [style.color]="it.color" aria-hidden="true"></i>
              <span class="found"><span>@for (part of parts; track $index) {@if (part.match) {<strong>{{ part.text }}</strong>} @else {{{ part.text }}}}</span><small>{{ it.subtitle }}{{ it.address ? ' · ' + it.address : '' }}</small></span>
            </ng-template>
          </ox-map-search>
        </ng-template>
      }
      <div oxShellSidebar>
        @switch (places.panel()) {
          @case ('explore') {
            @if (places.place(); as place) { <ox-explore-place [spot]="place" /> }
            @else if (places.pin(); as pin) { <ox-explore-pin [pin]="pin" /> }
            @else { <ox-explore-results /> }
          }
          @case ('saved') { <ox-explore-lists /> }
          @case ('directions') { <ox-explore-directions /> }
          @case ('timeline') { <ox-explore-timeline /> }
        }
      </div>
      <ox-explore-map [basemap]="basemap" />
    </ox-map-shell>
    <ox-lightbox [items]="photos()" [open]="!!places.viewing()" (openChange)="$event || places.viewing.set(null)" [index]="places.viewing()?.index ?? 0" />
    <ox-explore-share />
    <ox-explore-place-form />
    <ox-explore-notices />
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-map-shell { flex: 1; min-height: 0; }
    .found { display: grid; min-width: 0; }
    .found strong { font-weight: 600; }
    .found small { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.8125rem; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class ExplorePage {
  readonly basemap: string | null = 'https://tiles.openfreemap.org/styles/liberty';
  readonly places = inject(Places);
  readonly items: readonly ShellRailItem[] = [
    { id: 'explore', label: 'Explore', icon: 'pi pi-search' },
    { id: 'saved', label: 'Saved', icon: 'pi pi-bookmark' },
    { id: 'directions', label: 'Directions', icon: 'pi pi-directions' },
    { id: 'timeline', label: 'Timeline', icon: 'pi pi-history' },
  ];
  readonly title = computed(() => this.items.find((item) => item.id === this.places.panel())?.label ?? '');
  /** What the panel shows; a new view starts at its top. */
  readonly view = computed(() => ({ explore: this.places.selected() ?? this.places.pin()?.position.join() ?? null, saved: this.places.openList() })[this.places.panel() as string] ?? null);
  readonly photos = computed<readonly LightboxItem[]>(() => {
    const viewing = this.places.viewing();
    return (viewing?.photos ?? []).map((photo) => ({ id: photo.id, title: viewing!.title, src: photo.src, width: 1280, height: 800, details: [{ label: 'By', value: photo.by }, { label: 'Date', value: new Date(photo.at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }) }] }));
  });
  private readonly shell = viewChild.required(OxMapShell);

  constructor() {
    effect(() => this.places.shell.set(this.shell()));
  }

  /** Enter without a suggestion picked lists everything that fits. */
  enter(): void {
    const text = this.places.text().trim();
    if (text && text !== this.places.place()?.title) this.places.search(text);
  }
}
