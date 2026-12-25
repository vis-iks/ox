import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { type PickerItem, OxItemPicker } from 'optimus-ext/item-picker';
import { ME, type Photo, type Spot } from './data';
import { openState } from './hours';
import { LOOK } from './look';
import { type PlaceTab, scoreOf } from './model';
import { Notices } from './notice';
import { PlaceOverview } from './place-overview';
import { PlaceReviews } from './place-reviews';
import { Places } from './places';
import { Trip } from './trip';

/** A place: its picture and name, what you can do with it, and its tabs. */
@Component({
  selector: 'ox-explore-place',
  host: { '(keydown.escape)': 'places.back()' },
  imports: [Button, DatePipe, Menu, OxEmptyState, OxFileTarget, OxItemPicker, PlaceOverview, PlaceReviews, TabsModule, Tag, Tooltip],
  template: `
    @let it = spot();
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" [label]="places.backTo()" (onClick)="places.back()" />
    @if (it.data.photos[0]; as photo) {
      <button type="button" class="photo" [attr.aria-label]="'Look at the photos of ' + it.title" (click)="view(0)"><img [src]="photo.src" alt="" /><span><i class="pi pi-images" aria-hidden="true"></i>{{ it.data.photos.length }}</span></button>
    }
    <header>
      <h2>{{ it.title }}</h2>
      <span class="line muted">
        @if (score().count) {
          <button type="button" class="stars" (click)="places.tab.set('reviews')"><strong>{{ score().mean.toFixed(1) }}</strong><i class="pi pi-star-fill star" aria-hidden="true"></i>({{ score().count.toLocaleString('en') }})</button><span aria-hidden="true">·</span>
        }
        <span>{{ it.data.kind }}{{ it.data.price ? ' · ' + '€'.repeat(it.data.price) : '' }}</span>
      </span>
      <span class="muted"><span [class]="state().soon ? 'soon' : state().open ? 'open' : 'shut'">{{ state().text }}</span>@if (state().detail) {<span> · {{ state().detail }}</span>}</span>
      @if (places.suggested().has(it.id) && it.id.startsWith('own-')) { <p-tag severity="info" value="Only you see this until it is checked" /> }
    </header>
    <div class="line">
      <p-button size="small" icon="pi pi-directions" label="Directions" (onClick)="trip.to(it.title, it.position)" />
      <ox-item-picker label="Save" [icon]="places.kept().length ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" multiple creatable [items]="lists()" [selected]="places.kept()" (selectedChange)="places.keep(it.id, $event)" (onCreate)="places.keep(it.id, [...places.kept(), places.addList($event)])" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bullseye" ariaLabel="What is near here" pTooltip="Nearby" tooltipPosition="bottom" (onClick)="places.near(it.position)" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-share-alt" ariaLabel="Share" pTooltip="Share" tooltipPosition="bottom" (onClick)="places.share(it.title, it.address ?? '', 'place/' + it.id)" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More" (onClick)="more.toggle($event)" />
      <p-menu #more popup appendTo="body" [model]="actions()" />
    </div>
    <p-tabs [value]="places.tab()" (valueChange)="places.tab.set($any($event))">
      <p-tablist>
        @for (tab of tabs; track tab.value) { <p-tab [value]="tab.value">{{ tab.label }}</p-tab> }
      </p-tablist>
    </p-tabs>
    @switch (places.tab()) {
      @case ('overview') { <ox-explore-overview [spot]="it" /> }
      @case ('reviews') { <ox-explore-reviews [spot]="it" /> }
      @case ('photos') {
        <div class="photos" oxFileTarget #photos="oxFileTarget" accept="image/*" multiple [dropLabel]="'Drop to add to ' + it.title" (onFiles)="add($event)">
          <div class="line between"><span class="muted">{{ it.data.photos.length }} photos</span><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-camera" label="Add photos" (onClick)="photos.choose()" /></div>
          <div class="grid">
            @for (photo of it.data.photos; track photo.id; let index = $index) {
              <button type="button" [attr.aria-label]="'Photo by ' + photo.by" (click)="view(index)"><img [src]="photo.src" alt="" /><span>{{ photo.by }}, {{ photo.at | date: 'MMM y' }}</span></button>
            } @empty { <ox-empty-state class="all" icon="pi pi-images" title="No photos yet" text="Add the first one." /> }
          </div>
        </div>
      }
      @case ('about') {
        <p>{{ it.data.text || 'Nobody wrote about this place yet.' }}</p>
        <ul class="facts">
          @for (fact of it.data.facilities; track fact) { <li><i class="pi pi-check" aria-hidden="true"></i>{{ fact }}</li> }
        </ul>
        <p-button class="start" size="small" severity="secondary" [text]="true" icon="pi pi-pencil" label="Suggest a change" (onClick)="places.edit(it)" />
      }
    }
  `,
  styles: [LOOK, `
    .photo { position: relative; overflow: hidden; height: 11rem; padding: 0; border: 0; border-radius: var(--p-content-border-radius); cursor: pointer; }
    .photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .photo span { position: absolute; inset: auto 0.5rem 0.5rem auto; display: flex; align-items: center; gap: 0.375rem; padding: 0.25rem 0.5rem; border-radius: var(--p-border-radius-sm); background: rgb(0 0 0 / 60%); color: #fff; font-size: 0.75rem; }
    :is(.photo, .grid button, .stars):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    header { display: grid; justify-items: start; gap: 0.25rem; }
    .line.muted { gap: 0.375rem; }
    .stars { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
    .stars strong { color: var(--p-text-color); font-weight: 600; }
    .stars:hover { text-decoration: underline; }
    p-tabs { --p-tabs-tab-padding: 0.625rem 0.75rem; }
    p-tab { font-size: 0.875rem; }
    .photos { display: grid; gap: 0.75rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.375rem; }
    .grid button { position: relative; overflow: hidden; aspect-ratio: 4 / 3; padding: 0; border: 0; border-radius: var(--p-content-border-radius); cursor: pointer; }
    .grid img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .grid span { position: absolute; inset: auto 0 0; padding: 1rem 0.5rem 0.375rem; background: linear-gradient(transparent, rgb(0 0 0 / 65%)); color: #fff; font-size: 0.75rem; text-align: start; }
    .all { grid-column: 1 / -1; }
    .facts { display: grid; gap: 0.625rem; }
    .facts li { display: flex; align-items: center; gap: 0.75rem; }
    .facts i { color: var(--p-primary-color); }
    .start { justify-self: start; margin-inline-start: -0.5rem; }
  `],
})
export class PlacePanel {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  private readonly notices = inject(Notices);
  readonly spot = input.required<Spot>();
  protected readonly tabs: readonly { readonly value: PlaceTab; readonly label: string }[] = [{ value: 'overview', label: 'Overview' }, { value: 'reviews', label: 'Reviews' }, { value: 'photos', label: 'Photos' }, { value: 'about', label: 'About' }];
  protected readonly score = computed(() => scoreOf(this.spot().data));
  protected readonly state = computed(() => openState(this.spot().data.hours, this.places.now()));
  protected readonly lists = computed<readonly PickerItem[]>(() => this.places.lists().map(({ id, name, icon }) => ({ id, label: name, icon })));
  protected readonly actions = computed(() => {
    const it = this.spot();
    const label = { address: it.address ?? '', position: it.position };
    return [
      { label: 'Start from here', icon: 'pi pi-map-marker', command: () => this.trip.from(it.title, it.position) },
      { label: 'Add as a stop', icon: 'pi pi-plus', command: () => this.trip.via(it.title, it.position) },
      { label: 'Send to your phone', icon: 'pi pi-mobile', command: () => this.notices.say(`${it.title} is on your phone`) },
      { separator: true },
      { label: 'This is my home', icon: 'pi pi-home', command: () => this.label('home', label) },
      { label: 'This is my work', icon: 'pi pi-briefcase', command: () => this.label('work', label) },
      { separator: true },
      { label: 'Suggest a change', icon: 'pi pi-pencil', command: () => this.places.edit(it) },
    ];
  });

  private label(which: 'home' | 'work', to: { readonly address: string; readonly position: Spot['position'] }): void {
    const before = this.places[which]();
    this.places[which].set({ ...before, ...to });
    this.notices.say(`${before.name} is now ${this.spot().title}`, () => this.places[which].set(before));
  }

  protected view(index: number): void {
    this.places.viewing.set({ title: this.spot().title, photos: this.spot().data.photos, index });
  }

  /** The photos stay in this browser; your upload goes here. */
  protected add(files: readonly File[]): void {
    const at = new Date().toISOString();
    const photos = files.map((file, index): Photo => ({ id: `mine-${Date.now()}-${index}`, src: URL.createObjectURL(file), by: ME, at }));
    const before = this.places.spots();
    this.places.change(this.spot().id, (about) => ({ photos: [...photos, ...about.photos] }));
    this.notices.say(photos.length === 1 ? 'Photo added' : `${photos.length} photos added`, () => this.places.spots.set(before));
  }
}
