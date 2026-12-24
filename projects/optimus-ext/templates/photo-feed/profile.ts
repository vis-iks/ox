import { Component, computed, inject, linkedSignal, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { PhotoTiles } from './explore';
import { PhotoAvatar, PhotoFollow, PhotoPerson } from './person';
import { PhotoStore } from './store';
import { copy } from './talk';
import { short } from './types';

/** Who follows somebody, or whom they follow. */
@Component({
  selector: 'ox-photo-people',
  imports: [Button, Dialog, FormsModule, InputText, PhotoFollow, PhotoPerson],
  template: `
    <p-dialog [header]="show() === 'followers' ? 'Followers' : 'Following'" [modal]="true" [draggable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!show()" (visibleChange)="show.set(null)" appendTo="body">
      <input pInputText type="search" [fluid]="true" placeholder="Search" aria-label="Search" [(ngModel)]="text" />
      <ul>
        @for (id of people(); track id) {
          <li><ox-photo-person [who]="id"><ox-photo-follow [who]="id" />
            @if (show() === 'followers' && mine()) {<p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Remove ' + store.person(id).name" (onClick)="store.removeFollower(id)" />}
          </ox-photo-person></li>
        } @empty {<li class="muted">Nobody by that name.</li>}
      </ul>
    </p-dialog>
  `,
  styles: `
    ul { display: grid; gap: 0.75rem; min-height: 14rem; max-height: 24rem; margin: 1rem 0 0; padding: 0; align-content: start; overflow-y: auto; list-style: none; }
    .muted { color: var(--p-text-muted-color); }
  `,
})
export class PhotoPeople {
  protected readonly store = inject(PhotoStore);
  readonly show = model<'followers' | 'following' | null>(null);
  protected readonly text = linkedSignal({ source: this.show, computation: () => '' });
  protected readonly mine = computed(() => this.store.place().id === this.store.me);
  protected readonly people = computed(() => {
    const id = this.store.place().id;
    const { store } = this;
    // Of others the app only knows those you both know.
    const ids = this.mine() ? (this.show() === 'followers' ? store.followers() : store.following()) : store.people().map((person) => person.id).filter((own) => own !== id && (own !== store.me || (this.show() === 'followers' ? store.following() : store.followers()).includes(id!)));
    return ids.filter((own) => store.person(own).name.toLowerCase().includes(this.text().trim().toLowerCase()));
  });
}

/** A profile: who it is, the stories that stay, and the photos. Your own also has what you saved and put away. */
@Component({
  selector: 'ox-photo-profile',
  imports: [Avatar, Button, Dialog, FormsModule, InputText, Menu, OxEmptyState, OxNameColor, PhotoAvatar, PhotoFollow, PhotoPeople, PhotoTiles, SelectButton, Textarea, ToggleSwitch],
  template: `
    @let own = person();
    @let mine = own.id === store.me;
    <div class="about">
      <ox-photo-avatar size="xlarge" [who]="own.id" />
      <div class="text">
        <div class="name">
          <h1>{{ own.name }}@if (own.verified) {<i class="pi pi-verified" role="img" aria-label="Verified"></i>}</h1>
          @if (mine) {
            <p-button size="small" severity="secondary" label="Edit your profile" (onClick)="edit()" />
          } @else {
            <ox-photo-follow [who]="own.id" />
            <p-button size="small" severity="secondary" label="Message" (onClick)="store.talkTo(own.id)" />
          }
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-h" ariaLabel="More" (onClick)="menu.toggle($event)" />
          <p-menu #menu [popup]="true" [model]="actions()" appendTo="body" />
        </div>
        <span class="muted">{{ own.handle }}</span>
        <div class="counts">
          <span><strong>{{ photos().length }}</strong> {{ photos().length === 1 ? 'photo' : 'photos' }}</span>
          <button type="button" [disabled]="!store.canSee(own.id)" (click)="people.set('followers')"><strong>{{ short(own.followers) }}</strong> followers</button>
          <button type="button" [disabled]="!store.canSee(own.id)" (click)="people.set('following')"><strong>{{ short(own.follows) }}</strong> following</button>
        </div>
        @if (own.about) {<p>{{ own.about }}</p>}
        @if (own.link) {<a [href]="'https://' + own.link" target="_blank" rel="noopener">{{ own.link }}</a>}
      </div>
    </div>
    @if (store.canSee(own.id)) {
      @if (highlights().length || mine) {
        <ul class="highlights" aria-label="Kept stories">
          @for (one of highlights(); track one.id) {
            <li><button type="button" (click)="store.playHighlight(one)"><img [src]="one.slides[0].picture.src" alt="" />{{ one.name }}</button></li>
          }
          @if (mine) {<li><button type="button" (click)="store.creating.set('story')"><span class="plus"><i class="pi pi-plus" aria-hidden="true"></i></span>New</button></li>}
        </ul>
      }
      <div class="tabs">
        <p-selectbutton size="small" [options]="tabs()" optionLabel="label" optionValue="id" [allowEmpty]="false" [(ngModel)]="tab" aria-label="Which photos" />
        @if (tab() === 'saved' && collection()) {<p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All that is saved" (onClick)="collection.set(null)" />}
      </div>
      @if (tab() === 'saved' && !collection() && store.collections().length) {
        <ul class="collections" aria-label="Collections">
          @for (one of store.collections(); track one.id) {
            <li><button type="button" (click)="collection.set(one.id)"><span class="four">@for (id of one.posts.slice(0, 4); track id) {<img [src]="pictureOf(id)" alt="" />}</span><strong>{{ one.name }}</strong><span class="muted">{{ one.posts.length }}</span></button></li>
          }
        </ul>
      }
      @if (shown().length) {<ox-photo-tiles [posts]="shown()" />} @else {<ox-empty-state [icon]="empty()[0]" [title]="empty()[1]" [text]="empty()[2]" />}
    } @else {
      <ox-empty-state icon="pi pi-lock" title="Only for followers" [text]="'Follow ' + own.name + ' to see the photos.'" />
    }

    <ox-photo-people [(show)]="people" />
    <p-dialog header="Edit your profile" [modal]="true" [draggable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [(visible)]="editing" appendTo="body">
      <form (ngSubmit)="save()">
        <div class="face"><p-avatar shape="circle" size="xlarge" [label]="draft().name.charAt(0) || '?'" [oxNameColor]="draft().name" /><span class="muted">The letter and its colour follow your name.</span></div>
        <label for="photo-name">Name</label><input id="photo-name" pInputText name="name" required [ngModel]="draft().name" (ngModelChange)="set({ name: $event })" />
        <label for="photo-handle">Handle</label><input id="photo-handle" pInputText name="handle" [invalid]="taken()" [ngModel]="draft().handle" (ngModelChange)="set({ handle: $event.toLowerCase().trim() })" />
        @if (taken()) {<small role="alert">Somebody else has that one.</small>}
        <label for="photo-about">About you</label><textarea id="photo-about" pTextarea name="about" rows="3" maxlength="150" [ngModel]="draft().about" (ngModelChange)="set({ about: $event })"></textarea>
        <label for="photo-link">Link</label><input id="photo-link" pInputText name="link" [ngModel]="draft().link" (ngModelChange)="set({ link: $event.trim() })" />
        <div class="closed"><label for="photo-closed">Only followers see my photos</label><p-toggleswitch inputId="photo-closed" name="closed" [ngModel]="draft().closed ?? false" (ngModelChange)="set({ closed: $event })" /></div>
        <div class="end"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="editing.set(false)" /><p-button type="submit" label="Save" [disabled]="!draft().name.trim() || !draft().handle || taken()" /></div>
      </form>
    </p-dialog>
  `,
  styles: `
    :host { display: grid; gap: 1.5rem; max-width: 58rem; margin: 0 auto; padding: 1.75rem 1.25rem; }
    .about { display: flex; align-items: flex-start; gap: 2rem; }
    .text { display: grid; gap: 0.375rem; min-width: 0; line-height: 1.5; }
    .name { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    h1 { margin: 0 0.5rem 0 0; font-size: 1.375rem; font-weight: 600; }
    h1 i { margin-inline-start: 0.375rem; color: var(--p-primary-color); font-size: 1rem; }
    p { margin: 0; }
    a { justify-self: start; color: var(--p-primary-color); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .counts { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
    .counts button { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    .counts button:hover:enabled { text-decoration: underline; }
    .counts button:disabled { cursor: default; }
    :is(button, a):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .highlights, .collections { display: flex; gap: 1.25rem; margin: 0; padding: 0.25rem; overflow-x: auto; list-style: none; }
    .highlights button { display: grid; justify-items: center; gap: 0.375rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .highlights :is(img, .plus) { box-sizing: border-box; width: 4rem; height: 4rem; padding: 3px; border: 1px solid var(--p-content-border-color); border-radius: 50%; object-fit: cover; }
    .plus { display: grid; place-items: center; color: var(--p-text-muted-color); }
    .tabs { display: flex; justify-content: center; gap: 0.5rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }
    .collections button { display: grid; justify-items: start; width: 9rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    .four { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 2px; width: 100%; margin-bottom: 0.5rem; overflow: hidden; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); aspect-ratio: 1; }
    .four img { width: 100%; height: 100%; min-height: 0; object-fit: cover; }
    .four img:only-child { grid-area: span 2 / span 2; }
    form { display: grid; gap: 0.375rem; }
    form label { font-weight: 500; }
    form :is(input, textarea) { margin-bottom: 0.625rem; }
    .face, .closed { display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem; }
    .closed { justify-content: space-between; }
    small { margin-top: -0.5rem; color: var(--p-red-500); font-size: 0.875rem; }
    .end { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
    @media (max-width: 40rem) { :host { padding: 1.25rem 0; } .about, .highlights, .collections { padding-inline: 1rem; } .about { gap: 1rem; } }
  `,
})
export class PhotoProfile {
  protected readonly store = inject(PhotoStore);
  protected readonly short = short;
  protected readonly person = computed(() => this.store.person(this.store.place().id ?? this.store.me));
  protected readonly people = signal<'followers' | 'following' | null>(null);
  protected readonly tab = linkedSignal<string, string>({ source: () => this.person().id, computation: () => 'photos' });
  protected readonly collection = linkedSignal<string, string | null>({ source: this.tab, computation: () => null });
  protected readonly highlights = computed(() => this.store.highlights().filter((one) => one.by === this.person().id));
  private readonly all = computed(() => this.store.posts().filter((post) => post.by === this.person().id));
  protected readonly photos = computed(() => this.all().filter((post) => !post.archived));
  protected readonly tabs = computed(() => [
    { id: 'photos', label: 'Photos' },
    ...(this.photos().some((post) => post.reel) ? [{ id: 'reels', label: 'Reels' }] : []),
    { id: 'tagged', label: 'With them' },
    ...(this.person().id === this.store.me ? [{ id: 'saved', label: 'Saved' }, { id: 'archive', label: 'Archive' }] : []),
  ].map((tab) => (tab.id === 'tagged' && this.person().id === this.store.me ? { ...tab, label: 'With you' } : tab)));
  protected readonly shown = computed(() => {
    const { store } = this;
    const tab = this.tab();
    if (tab === 'reels') return this.photos().filter((post) => post.reel);
    if (tab === 'tagged') return store.visible().filter((post) => post.people.includes(this.person().id));
    if (tab === 'archive') return this.all().filter((post) => post.archived);
    const saved = this.collection() ? (store.collections().find((one) => one.id === this.collection())?.posts ?? []) : store.saved();
    return tab === 'saved' ? saved.flatMap((id) => store.posts().find((post) => post.id === id) ?? []) : this.photos();
  });
  protected readonly empty = computed(() => ({ saved: ['pi pi-bookmark', 'Nothing saved yet', 'Save a photo from the feed, only you can see it.'], archive: ['pi pi-inbox', 'Nothing put away', 'What you archive is kept here, for you alone.'], tagged: ['pi pi-user', 'Nobody named them yet', 'Photos with this person come here.'] })[this.tab()] ?? ['pi pi-images', 'No photos yet', '']);
  protected readonly actions = computed<MenuItem[]>(() => {
    const person = this.person();
    const { store } = this;
    return [
      { label: 'Copy the link', icon: 'pi pi-link', command: () => void copy(`https://photos.example/${person.handle}`).then((done) => store.say(done ? 'Link copied' : 'Could not copy the link')) },
      ...(person.id === store.me
        ? []
        : [
            ...(store.followers().includes(person.id) ? [{ label: 'Remove as a follower', icon: 'pi pi-user-minus', command: () => store.removeFollower(person.id) }] : []),
            { label: 'Report', icon: 'pi pi-flag', command: () => store.say('Thank you, somebody looks at it') },
            { label: 'Block', icon: 'pi pi-ban', command: () => store.block(person.id) },
          ]),
    ];
  });

  protected readonly editing = signal(false);
  protected readonly draft = signal(this.store.person(this.store.me));
  protected readonly taken = computed(() => this.store.people().some((person) => person.id !== this.store.me && person.handle === this.draft().handle));

  protected edit(): void {
    this.draft.set(this.store.person(this.store.me));
    this.editing.set(true);
  }

  protected set(change: object): void {
    this.draft.update((draft) => ({ ...draft, ...change }));
  }

  protected save(): void {
    if (this.taken()) return;
    const { name, handle, about, link, closed } = this.draft();
    this.store.setProfile({ name: name.trim(), handle, about, link, closed });
    this.editing.set(false);
  }

  protected pictureOf(id: string): string {
    return this.store.posts().find((post) => post.id === id)?.pictures[0].src ?? '';
  }
}
