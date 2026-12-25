import { Injectable, computed, inject, signal } from '@angular/core';
import { Desk } from './desk';
import { Library } from './library';

/** What is picked, over all pages. Another page starts with nothing. */
@Injectable()
export class Picked {
  private readonly library = inject(Library);
  private readonly desk = inject(Desk);
  readonly ids = signal<readonly string[]>([]);
  readonly photos = computed(() => this.library.of(this.ids()));
  readonly mine = computed(() => this.photos().filter(({ owner }) => owner === 'me').map(({ id }) => id));
  readonly allFavourite = computed(() => this.photos().every(({ favourite }) => favourite));

  clear(): void {
    this.ids.set([]);
  }
  /** Does something with what is picked, and lets go of it. Photos of somebody else are left out, and the page says so. */
  with(act: (ids: readonly string[]) => void): void {
    const [mine, all] = [this.mine(), this.ids().length];
    if (!mine.length) return this.desk.say('These are not yours, so you cannot change them.');
    act(mine);
    if (mine.length < all) this.desk.message.update((own) => own && { ...own, text: `${own.text}. ${all - mine.length} of somebody else stayed as they are` });
    this.clear();
  }
}
