import { Injectable, computed, inject, signal } from '@angular/core';
import { MADE } from './data-around';
import { Frame, keep } from './frame';
import { type NameWish, type PasswordWish, type PhraseWish, makeName, makePassword, makePhrase } from './making';
import type { Made } from './model';
import { now } from './words';

export type Way = 'password' | 'phrase' | 'name';
const MOST = 30;

/** How you like your passwords, phrases and user names, and what was made before. */
@Injectable()
export class Maker {
  private readonly frame = inject(Frame);
  readonly password = signal<PasswordWish>({ length: 18, upper: true, lower: true, digits: true, signs: true, leastDigits: 2, leastSigns: 2, clear: true });
  readonly phrase = signal<PhraseWish>({ words: 6, between: '-', capital: false, digit: true });
  readonly name = signal<NameWish>({ way: 'words', email: 'mila.verhoeven@postduif.example', domain: 'verhoeven.example', capital: true, digit: true });
  readonly history = signal<readonly Made[]>(MADE);
  /** The fewest that fit what has to be in it. */
  readonly shortest = computed(() => Math.max(5, [this.password().upper, this.password().lower].filter(Boolean).length + (this.password().digits ? this.password().leastDigits : 0) + (this.password().signs ? this.password().leastSigns : 0)));

  make(way: Way): string {
    return way === 'password' ? makePassword(this.password()) : way === 'phrase' ? makePhrase(this.phrase()) : makeName(this.name());
  }
  /** Keeps one that you copied or used: a page can always lose it. */
  remember(text: string): void {
    if (text && this.history()[0]?.text !== text) this.history.update((all) => [{ text, at: now() }, ...all.filter((own) => own.text !== text)].slice(0, MOST));
  }
  forget(): void {
    const undo = keep(this.history);
    this.history.set([]);
    this.frame.undoable('The history is empty', undo);
  }
}
