import { Component, computed, effect, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { GalleriaModule } from '@openng/optimus-ui/galleria';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxStoryPaging, STORY_PAGING_PT } from 'optimus-ext/story-paging';

interface Slide {
  readonly text: string;
  readonly background: string;
}
interface Story {
  readonly id: string;
  readonly name: string;
  readonly when: string;
  readonly slides: readonly Slide[];
}

const slide = (text: string, hue: number): Slide => ({ text, background: `linear-gradient(160deg, hsl(${hue} 55% 42%), hsl(${hue + 50} 55% 24%))` });
const STORIES: readonly Story[] = [
  { id: 'ada', name: 'Ada Vermeer', when: '2 hours ago', slides: [slide('The new office has a view', 210), slide('First coffee from the new machine', 30), slide('Desks are up', 150)] },
  { id: 'bo', name: 'Bo Janssen', when: '5 hours ago', slides: [slide('Packing the last boxes', 280), slide('Keys handed in', 340)] },
  { id: 'cleo', name: 'Cleo de Wit', when: 'Yesterday', slides: [slide('Sunrise on the way to work', 10)] },
];
/** How long a slide stays. */
const SLIDE_MS = 5000;

/**
 * Stories: people in a row, and one person's slides that move on by themselves, page by a tap or the
 * arrow keys, and go on to the next person. It waits while it is paused or a pointer rests on it, and
 * does not start by itself for someone who asked for less motion. Replace `STORIES` with your own data.
 */
@Component({
  selector: 'ox-story-player-page',
  imports: [Avatar, Button, GalleriaModule, OxNameColor, OxStoryPaging],
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: 1rem; height: 100%; overflow: auto; padding: 1rem; box-sizing: border-box; }
    ul { display: flex; gap: 0.75rem; max-width: 100%; margin: 0; padding: 0.25rem; overflow-x: auto; list-style: none; }
    .person { display: grid; gap: 0.25rem; justify-items: center; width: 4.75rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 0.75rem; cursor: pointer; }
    .ring { padding: 3px; border-radius: 50%; box-shadow: 0 0 0 2px var(--p-primary-color); }
    .seen .ring { box-shadow: 0 0 0 2px var(--p-content-border-color); }
    .person[aria-current] { font-weight: 600; }
    .stage { width: min(22rem, 100%); }
    .slide { display: grid; place-items: center; width: 100%; height: 30rem; padding: 2rem; box-sizing: border-box; color: #fff; font-size: 1.375rem; font-weight: 600; text-align: center; text-wrap: balance; }
    .about { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; }
    .about span { flex: 1 1 auto; min-width: 0; }
    .about strong { margin-inline-end: 0.5rem; }
    .about small { color: var(--p-text-muted-color); }
  `,
  template: `
    <ul aria-label="Stories">
      @for (story of stories; track story.id; let i = $index) {
        <li>
          <button type="button" class="person" [class.seen]="seen().has(story.id)" [attr.aria-current]="i === person() ? 'true' : null" (click)="show(i)">
            <span class="ring"><p-avatar shape="circle" size="large" [label]="story.name[0]" [oxNameColor]="story.name" /></span>
            {{ story.name.split(' ')[0] }}
          </button>
        </li>
      }
    </ul>
    <section class="stage" [attr.aria-label]="'Story of ' + story().name" (pointerenter)="held.set(true)" (pointerleave)="held.set(false)">
      <div class="about">
        <span><strong>{{ story().name }}</strong> <small>{{ story().when }}</small></span>
        <p-button severity="secondary" [text]="true" [rounded]="true" [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="playing() ? 'Pause' : 'Play'" (onClick)="playing.set(!playing())" />
        <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-step-forward" ariaLabel="Next person" [disabled]="person() === stories.length - 1" (onClick)="show(person() + 1)" />
      </div>
      <p-galleria oxStoryPaging [pt]="pt" [value]="slides()" [activeIndex]="index()" (activeIndexChange)="index.set($event)">
        <ng-template #item let-slide><div class="slide" [style.background]="slide.background">{{ slide.text }}</div></ng-template>
      </p-galleria>
    </section>
  `,
})
export class StoryPlayerPage {
  readonly pt = STORY_PAGING_PT;
  readonly stories = STORIES;
  readonly person = signal(0);
  readonly index = signal(0);
  readonly held = signal(false);
  readonly playing = signal(typeof matchMedia !== 'function' || !matchMedia('(prefers-reduced-motion: reduce)').matches);
  readonly seen = signal<ReadonlySet<string>>(new Set());

  readonly story = computed(() => this.stories[this.person()]);
  readonly slides = computed(() => [...this.story().slides]);

  constructor() {
    effect((onCleanup) => {
      if (!this.playing() || this.held()) return;
      const last = this.index() >= this.story().slides.length - 1;
      const timer = setTimeout(() => (last ? this.finish() : this.index.update((index) => index + 1)), SLIDE_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  show(person: number): void {
    this.seen.update((seen) => new Set([...seen, this.story().id]));
    this.person.set(person);
    this.index.set(0);
  }

  /** After the last slide the next person follows; after the last person it stops. */
  private finish(): void {
    if (this.person() < this.stories.length - 1) this.show(this.person() + 1);
    else {
      this.seen.update((seen) => new Set([...seen, this.story().id]));
      this.playing.set(false);
    }
  }
}
