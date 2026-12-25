import { Component, ElementRef, afterRenderEffect, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { AlbumDialog } from './photos/album-dialog';
import { AlbumPage } from './photos/album-page';
import { Albums } from './photos/albums';
import { AlbumsPage } from './photos/albums-page';
import { BinPage } from './photos/bin-page';
import { DateDialog } from './photos/date-dialog';
import { Desk } from './photos/desk';
import { Editor } from './photos/editor';
import { FillDialog } from './photos/fill-dialog';
import { Finder } from './photos/finder';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './photos/jump';
import { Keyboard } from './photos/keyboard';
import { Library, PLAN } from './photos/library';
import { Links } from './photos/links';
import { LockedPage } from './photos/locked-page';
import { MapPage } from './photos/map-page';
import type { Page } from './photos/model';
import { NameDialog } from './photos/name-dialog';
import { People } from './photos/people';
import { PeoplePage } from './photos/people-page';
import { PersonPage } from './photos/person-page';
import { Picked } from './photos/picked';
import { PickedBar } from './photos/picked-bar';
import { PlaceDialog } from './photos/place-dialog';
import { Player } from './photos/player';
import { SearchBox } from './photos/search-box';
import { SearchPage } from './photos/search-page';
import { ShareDialog } from './photos/share-dialog';
import { SharingPage } from './photos/sharing-page';
import { ShelfPage } from './photos/shelf-page';
import { TidyPage } from './photos/tidy-page';
import { TimelinePage } from './photos/timeline-page';
import { UploadPanel } from './photos/upload-panel';
import { Uploads } from './photos/uploads';
import { Vault } from './photos/vault';
import { Viewer } from './photos/viewer';
import { Visitor } from './photos/visitor';
import { size } from './photos/words';

/**
 * Seven years of a family's photos and videos, as Immich and Google Photos show them, with everything working: a timeline
 * you can zoom out to years, memories, a viewer and an editor that keeps the original, albums with others, people, a map,
 * a search in plain words, links, a locked folder and tidying up. This file only puts the pages together. What they show
 * and change is in the stores (`library`, `albums`, `people`, `links`, `uploads`, `finder` and `vault`): put your API
 * there, and `Desk.place` in your router. The pictures are drawn; put your own address in `pictures.ts`.
 */
@Component({
  selector: 'ox-photos-page',
  imports: [AlbumDialog, AlbumPage, AlbumsPage, BinPage, Button, ConfirmDialog, DateDialog, Editor, FillDialog, JumpPalette, LockedPage, MapPage, NameDialog, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFileTarget, OxShortcuts, OxSnackbar, PeoplePage, PersonPage, PickedBar, PlaceDialog, Player, ProgressBar, SearchBox, SearchPage, ShareDialog, SharingPage, ShelfPage, TidyPage, TimelinePage, UploadPanel, Viewer, Visitor],
  providers: [Albums, ConfirmationService, Desk, Finder, Keyboard, Library, Links, People, Picked, Uploads, Vault],
  template: `
    @let place = desk.place();
    <div class="page" oxFileTarget multiple [dropLabel]="dropLabel()" [disabled]="desk.covered()" (onFiles)="uploads.add($event, album()?.id)">
      <ox-app-shell content="bleed">
        <ox-nav-rail oxAppShellNav label="Photos">
          <a oxNavRailBrand href="#/photos" (click)="$event.preventDefault(); desk.show('photos')"><i class="pi pi-images" aria-hidden="true"></i><span class="ox-nav-rail-hide">Photos</span></a>
          @for (page of pages; track page.id) { <a oxNavItem [class.first]="page.id === 'favourites'" [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [active]="place.page === page.id" (click)="$event.preventDefault(); desk.show(page.id)"></a> }
          <button type="button" oxNavRailFoot class="storage" (click)="desk.show('tidy')"><span>{{ used() }} of {{ plan }}</span><p-progressbar [value]="share()" [showValue]="false" aria-label="Storage used" /></button>
        </ox-nav-rail>
        <ox-app-bar oxAppShellBar>
          <div oxAppBarTitle>
            @if (inside()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" [ariaLabel]="'Back to ' + page().name" [title]="'Back to ' + page().name" (onClick)="desk.back()" /> } @else { <i [class]="page().icon" aria-hidden="true"></i> }
            <h1>{{ page().name }}</h1>
          </div>
          @if (!screen.phone()) { <div oxAppBarActions class="find"><ox-photos-search-box /></div> }
          @if (screen.phone()) { <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search" (click)="desk.show('search')"></button> }
          <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-upload" [badge]="uploads.busy()" aria-label="Upload photos" title="Upload photos (U)" (click)="uploads.open.set(true)"></button>
          <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
        </ox-app-bar>
        <div #main class="view" tabindex="-1">
          @switch (place.page) {
            @case ('photos') { <ox-photos-timeline /> }
            @case ('search') { <ox-photos-search /> }
            @case ('map') { <ox-photos-map /> }
            @case ('people') { @if (place.person) { <ox-photos-person /> } @else { <ox-photos-people /> } }
            @case ('albums') { @if (place.album) { <ox-photos-album /> } @else { <ox-photos-albums /> } }
            @case ('sharing') { <ox-photos-sharing /> }
            @case ('locked') { <ox-photos-locked /> }
            @case ('bin') { <ox-photos-bin /> }
            @case ('tidy') { <ox-photos-tidy /> }
            @default { <ox-photos-shelf /> }
          }
          <ox-photos-picked-bar [album]="place.album" />
        </div>
      </ox-app-shell>
      <ox-photos-visitor />
      <ox-photos-viewer />
      <ox-photos-editor />
      <ox-photos-player />
      <ox-photos-album-dialog />
      <ox-photos-fill-dialog />
      <ox-photos-date-dialog />
      <ox-photos-place-dialog />
      <ox-photos-name-dialog />
      <ox-photos-share-dialog />
      <ox-photos-upload-panel />
      <ox-photos-jump />
      <p-confirmdialog [pt]="named" (onHide)="keyboard.back()" />
      <ox-snackbar [(message)]="desk.message" />
    </div>
  `,
  styles: `
    /* Never higher than the window: without an end the timeline would draw every photo at once. */
    :host { position: relative; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); height: 100%; min-height: 0; max-height: 100dvh; overflow: clip; --ox-app-height: 100%; }
    /* Files dropped anywhere go to the library, over all that is open. */
    .page { position: relative; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; overflow: clip; --p-oxfiledrop-veil-z-index: 1400; }
    ox-app-shell { height: 100%; min-width: 0; }
    p-confirmdialog { display: contents; }
    .view { position: relative; container-type: inline-size; height: 100%; min-width: 0; overflow: hidden; outline: none; }
    .find { flex: 1; justify-content: center; }
    ox-photos-search-box { width: min(34rem, 100%); }
    .first { margin-top: 0.75rem; }
    .storage { display: grid; gap: 0.5rem; width: 100%; padding: 0.625rem 0.75rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; text-align: start; cursor: pointer; }
    .storage:hover { background: var(--p-content-hover-background); }
    .storage:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); }
    p-progressbar { --p-progressbar-height: 0.25rem; }
    ox-snackbar { z-index: 1300; }
    @media (max-width: 40rem) { .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class PhotosPage {
  protected readonly desk = inject(Desk);
  private readonly albums = inject(Albums);
  private readonly library = inject(Library);
  private readonly picked = inject(Picked);
  protected readonly uploads = inject(Uploads);
  protected readonly keyboard = inject(Keyboard);
  protected readonly screen = injectScreen();
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  protected readonly plan = size(PLAN);
  /** Gives the button that closes a question its name; the dialog has no other way to say it. */
  protected readonly named = { pcCloseButton: { root: { 'aria-label': 'Close' } } };
  protected readonly used = computed(() => size(this.library.used()));
  protected readonly share = computed(() => Math.min(100, Math.round((this.library.used() / PLAN) * 100)));
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.desk.place().page) ?? PAGES[0]);
  /** An album or a person is open. */
  protected readonly inside = computed(() => !!(this.desk.place().album || this.desk.place().person));
  /** In an open album, what you drop goes there too. */
  protected readonly album = computed(() => { const own = this.albums.album(this.desk.place().album); return own && this.albums.mayAdd(own) ? own : undefined; });
  protected readonly dropLabel = computed(() => (this.album() ? `Drop to add to ${this.album()!.name}` : 'Drop to add to your library'));
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly box = viewChild(SearchBox);

  /** What the maps are drawn on: a style address, or `null` for a plain ground. */
  readonly basemap = this.desk.basemap;

  constructor() {
    // Another page starts with nothing picked.
    effect(() => { this.desk.place(); untracked(() => this.picked.clear()); });
    let before = '';
    afterRenderEffect(() => {
      const { page, album, person } = this.desk.place();
      const now = [page, album, person].join('/');
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      before = now;
    });
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !this.desk.covered()) {
      event.preventDefault();
      return this.desk.jumping.set(true);
    }
    if (this.desk.covered() || !isForPage(event)) return;
    const page = PAGES.find((own) => own.key === event.key);
    // The letter after `g` may mean something else to the bar below, so it is only forgotten after everybody has seen it.
    if (this.desk.isLed() && page) { this.desk.show(page.id as Page); setTimeout(() => this.desk.lead(false)); }
    else if (event.key === 'g') this.desk.lead();
    else if (this.picked.ids().length) return;
    else if (event.key === 'u') this.uploads.open.set(true);
    else if (event.key === '/') { if (this.box()) this.box()!.focus(); else this.desk.show('search'); }
    else if (this.inside() && event.key === 'Escape') this.desk.back();
    else return;
    event.preventDefault();
  }
}
