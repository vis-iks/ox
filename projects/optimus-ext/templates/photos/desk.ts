import { Injectable, type WritableSignal, computed, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import type { Page, Place } from './model';

/** What the viewer goes through, and where it was opened: that decides what you can do there. */
export interface Viewing {
  readonly ids: readonly string[];
  readonly id: string;
  readonly from: Page | 'link';
  readonly album?: string;
}
/** A row of photos that plays by itself: a memory, or a slideshow. */
export interface Show {
  readonly id: string;
  readonly title: string;
  readonly about: string;
  readonly photos: readonly string[];
}

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Where you are, what is open on top of it, and what the page says. Your router goes here. */
@Injectable()
export class Desk {
  readonly place = signal<Place>({ page: 'photos' });
  readonly viewing = signal<Viewing | null>(null);
  readonly playing = signal<Show | null>(null);
  /** The photo in the editor. */
  readonly editing = signal<string | null>(null);

  /** Photos that wait for an album, another date, another place, or a link. */
  readonly collecting = signal<readonly string[] | null>(null);
  readonly dating = signal<readonly string[] | null>(null);
  readonly placing = signal<readonly string[] | null>(null);
  readonly sharing = signal<{ readonly album?: string; readonly photos: readonly string[] } | null>(null);
  readonly naming = signal<string | null>(null);
  /** The album that gets photos from the library. */
  readonly filling = signal<string | null>(null);
  readonly jumping = signal(false);
  /** A day the timeline should go to. */
  readonly going = signal<Date | null>(null);

  /** What the maps are drawn on. `null` is a plain ground. */
  readonly basemap = signal<string | null>('https://tiles.openfreemap.org/styles/liberty');

  readonly message = signal<SnackbarMessage | null>(null);
  /** When `g` was pressed: the next letter says where to go, and means nothing else. */
  private readonly led = signal(0);
  readonly lead = (on = true): void => { this.led.set(on ? Date.now() : 0); };
  readonly isLed = (): boolean => Date.now() - this.led() < 1200;
  /** Something covers the page, so its keys are asleep. */
  readonly covered = computed(() => !!(this.viewing() || this.playing() || this.editing() || this.place().link));

  show(page: Page): void {
    this.go({ page });
  }
  go(place: Place): void {
    this.viewing.set(null);
    this.place.set(place);
  }
  back(): void {
    this.place.update(({ page }) => ({ page: page === 'search' ? 'photos' : page }));
  }
  search(words: string): void {
    this.go({ page: 'search', words });
  }
  view(ids: readonly string[], id: string, album?: string): void {
    this.viewing.set({ ids, id, from: this.place().link ? 'link' : this.place().page, album });
  }
  /** Closes the viewer and goes to this day in the timeline. */
  toDay(day: Date): void {
    this.go({ page: 'photos' });
    this.going.set(day);
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
}
