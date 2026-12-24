import { Component, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { GalleriaModule } from '@openng/optimus-ui/galleria';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxNameColor } from 'optimus-ext/name-color';
import { plainToRichText } from 'optimus-ext/rich-text';
import { OxStoryPaging, STORY_PAGING_PT } from 'optimus-ext/story-paging';
import { PhotoPerson } from './person';
import { PhotoStore } from './store';
import { type Slide, since } from './types';

const SLIDE_MS = 5000;

/** The people with a story in a row; yours first, with a button to add to it. */
@Component({
  selector: 'ox-photo-stories',
  imports: [Avatar, OxNameColor],
  template: `
    <ul aria-label="Stories">
      <li><button type="button" (click)="store.creating.set('story')"><span class="add"><i class="pi pi-plus" aria-hidden="true"></i></span>Add</button></li>
      @for (story of store.row(); track story.by) {
        @let person = store.person(story.by);
        <li>
          <button type="button" [class.seen]="store.isSeen(story)" [attr.aria-label]="'Story of ' + person.name" (click)="store.play(story.by)">
            <span class="ring"><p-avatar shape="circle" size="large" [label]="person.name.charAt(0)" [oxNameColor]="person.name" /></span>{{ story.by === store.me ? 'You' : person.name.split(' ')[0] }}
          </button>
        </li>
      }
    </ul>
  `,
  styles: `
    ul { display: flex; gap: 0.75rem; margin: 0; padding: 0.25rem; overflow-x: auto; scrollbar-width: none; list-style: none; }
    button { display: grid; gap: 0.375rem; justify-items: center; min-width: 4.25rem; padding: 0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .ring, .add { display: grid; box-sizing: border-box; place-items: center; width: 3.625rem; height: 3.625rem; border: 2px solid var(--p-primary-color); border-radius: 50%; }
    .seen .ring { border-color: var(--p-content-border-color); }
    .add { border: 1px dashed var(--p-text-muted-color); color: var(--p-text-muted-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); }
  `,
})
export class PhotoStories {
  protected readonly store = inject(PhotoStore);
}

/** Plays stories one after the other: hold to pause, answer, like, and for your own who saw it. */
@Component({
  selector: 'ox-photo-player',
  imports: [Button, Dialog, FormsModule, GalleriaModule, InputText, OxItemPicker, OxStoryPaging, PhotoPerson],
  template: `
    <p-dialog [modal]="true" [draggable]="false" [resizable]="false" [showHeader]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 1rem))' }" [contentStyle]="{ padding: 0, borderRadius: 'inherit' }" [visible]="!!store.playing()" (visibleChange)="store.playing.set(null)" appendTo="body">
      @if (story(); as story) {
        <div class="player" (pointerdown)="held.set(true)" (pointerup)="held.set(false)" (pointercancel)="held.set(false)">
          <p-galleria oxStoryPaging [pt]="pt" [value]="slides()" [activeIndex]="at()" (activeIndexChange)="at.set($event)">
            <ng-template #item let-slide><img class="slide" [src]="slide.picture.src" [alt]="slide.picture.alt" [style.filter]="slide.picture.filter || null" /></ng-template>
          </p-galleria>
          <header>
            <ox-photo-person [who]="story.by" [detail]="(story.name ? story.name + ', ' : '') + since(slide()?.at ?? 0)" />
            <p-button size="small" [text]="true" [rounded]="true" severity="secondary" [icon]="paused() ? 'pi pi-play' : 'pi pi-pause'" [ariaLabel]="paused() ? 'Play' : 'Pause'" (onClick)="paused.set(!paused())" />
            <p-button size="small" [text]="true" [rounded]="true" severity="secondary" icon="pi pi-times" ariaLabel="Close" (onClick)="store.playing.set(null)" />
          </header>
        </div>
        <footer>
          @if (story.by === store.me) {
            @if (slide(); as slide) {
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-eye" [label]="(slide.seenBy?.length ?? 0) + ' saw it'" [disabled]="!slide.seenBy?.length" [pt]="{ root: { 'aria-expanded': seers() } }" (onClick)="seers.set(!seers())" />
              @if (!story.name) {
                <ox-item-picker label="Keep on your profile" iconOnly icon="pi pi-star" creatable [items]="names()" [selected]="[]" (selectedChange)="keep($event[0])" (onCreate)="store.keep(slide, $event)" />
                <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" (onClick)="drop()" />
              }
              @if (seers()) {<div class="seers">@for (id of slide.seenBy; track id) {<ox-photo-person [who]="id" />}</div>}
            }
          } @else {
            <form (ngSubmit)="answer(text())">
              <input pInputText name="answer" autocomplete="off" [placeholder]="'Answer ' + store.person(story.by).name.split(' ')[0]" [attr.aria-label]="'Answer ' + store.person(story.by).name" [(ngModel)]="text" (focus)="writing.set(true)" (blur)="writing.set(false)" />
              @if (writing() || text()) {
                <p-button type="submit" [text]="true" label="Send" [disabled]="!text().trim()" />
              } @else {
                @for (emoji of quick; track emoji) {<button type="button" class="emoji" [attr.aria-label]="'Send ' + emoji" (click)="answer(emoji)">{{ emoji }}</button>}
                <p-button [text]="true" [rounded]="true" [severity]="slide()?.liked ? 'danger' : 'secondary'" [icon]="slide()?.liked ? 'pi pi-heart-fill' : 'pi pi-heart'" ariaLabel="Like" (onClick)="store.likeSlide(slide()!)" />
              }
            </form>
          }
        </footer>
      }
    </p-dialog>
  `,
  styles: `
    .player { position: relative; overflow: hidden; border-radius: inherit; }
    .slide { display: block; width: 100%; height: min(38rem, calc(100vh - 9rem)); object-fit: cover; user-select: none; }
    header { position: absolute; z-index: 2; top: 0; right: 0; left: 0; display: flex; align-items: center; gap: 0.25rem; padding: 1.375rem 0.5rem 1.5rem 0.75rem; }
    ox-photo-person { flex: 1; }
    /* Over a picture: white on a shade that is only there behind the words. */
    header { background: linear-gradient(rgb(0 0 0 / 0.5), transparent); color: #fff; }
    header ::ng-deep :is(.muted, .p-button) { color: rgb(255 255 255 / 0.85); }
    header ::ng-deep .p-button:hover { background: rgb(255 255 255 / 0.18); color: #fff; }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; min-height: 2.5rem; padding: 0.625rem 0.75rem; }
    form { display: flex; flex: 1; align-items: center; gap: 0.25rem; min-width: 0; }
    input { flex: 1; min-width: 0; }
    .emoji { padding: 0.25rem; border: 0; border-radius: 50%; background: none; font-size: 1.25rem; line-height: 1; cursor: pointer; }
    .emoji:hover { background: var(--p-content-hover-background); }
    .emoji:focus-visible { outline: 2px solid var(--p-primary-color); }
    .seers { display: grid; flex-basis: 100%; gap: 0.5rem; max-height: 10rem; overflow-y: auto; }
  `,
})
export class PhotoPlayer {
  protected readonly store = inject(PhotoStore);
  protected readonly pt = STORY_PAGING_PT;
  protected readonly since = since;
  protected readonly quick = ['😍', '😂', '👏'];
  protected readonly story = computed(() => {
    const playing = this.store.playing();
    if (!playing) return null;
    const story = playing.stories[playing.at];
    // The newest version: a like or a deleted slide shows at once.
    const live = story.name ? undefined : this.store.stories().find((own) => own.by === story.by);
    return { ...story, slides: live?.slides ?? story.slides };
  });
  protected readonly slides = computed(() => [...(this.story()?.slides ?? [])]);
  /** The first one you did not see yet. */
  protected readonly at = linkedSignal({
    source: this.store.playing,
    computation: (playing) => {
      const slides = playing?.stories[playing.at]?.slides ?? [];
      return Math.max(0, slides.findIndex((slide) => !untracked(this.store.seen).has(slide.id)));
    },
  });
  protected readonly slide = computed<Slide | null>(() => this.slides().at(this.at()) ?? null);
  protected readonly names = computed(() => this.store.highlights().filter((own) => own.by === this.store.me).map((own) => ({ id: own.id, label: own.name })));
  protected readonly held = signal(false);
  protected readonly paused = linkedSignal({ source: this.store.playing, computation: () => false });
  protected readonly writing = signal(false);
  protected readonly seers = linkedSignal({ source: this.store.playing, computation: () => false });
  protected readonly text = linkedSignal({ source: this.store.playing, computation: () => '' });

  constructor() {
    effect(() => {
      const slide = this.slide();
      if (slide) untracked(() => this.store.look(slide));
    });
    // A slide stays a moment, then the next one, then the next person. Not for someone who asked for less motion.
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    effect((onCleanup) => {
      if (!this.slide() || calm || this.held() || this.paused() || this.writing() || this.seers() || this.text()) return;
      const timer = setTimeout(() => this.next(), SLIDE_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected next(): void {
    const playing = this.store.playing();
    if (!playing) return;
    if (this.at() < this.slides().length - 1) this.at.set(this.at() + 1);
    else this.store.playing.set(playing.at < playing.stories.length - 1 ? { ...playing, at: playing.at + 1 } : null);
  }

  protected answer(text: string): void {
    const story = this.story();
    if (!story || !text.trim()) return;
    this.store.send(this.store.chatWith([story.by]), { html: plainToRichText(text.trim()), picture: this.slide()?.picture.src, quote: 'You answered a story' });
    this.text.set('');
    this.store.say(`Sent to ${this.store.person(story.by).name}`);
  }

  protected keep(id: string | undefined): void {
    const name = this.names().find((own) => own.id === id)?.label;
    if (name) this.store.keep(this.slide()!, name);
  }

  protected drop(): void {
    const slide = this.slide()!;
    if (this.slides().length === 1) this.store.playing.set(null);
    else this.at.set(Math.max(0, this.at() - 1));
    this.store.dropSlide(slide);
  }
}
