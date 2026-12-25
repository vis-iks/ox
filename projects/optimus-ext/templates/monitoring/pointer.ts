import { Injectable, signal } from '@angular/core';

export interface TipRow {
  readonly id: string;
  readonly name: string;
  readonly colour: string;
  readonly text: string;
}
/** What the card at the pointer says. */
export interface Tip {
  readonly at: number;
  readonly left: number;
  readonly top: number;
  readonly rows: readonly TipRow[];
  /** Marks at this moment. */
  readonly marks: readonly { readonly icon: string; readonly text: string }[];
  /** It stays, and says what you can do here. */
  readonly pinned: boolean;
  /** The board and what is asked, for the way to the log. */
  readonly service: string | null;
}

/** Where the pointer is in time: all charts draw a line there. */
@Injectable()
export class Pointer {
  readonly at = signal<number | null>(null);
  readonly tip = signal<Tip | null>(null);

  leave(): void {
    this.at.set(null);
    if (!this.tip()?.pinned) this.tip.set(null);
  }
  unpin(): void {
    this.at.set(null);
    this.tip.set(null);
  }
}
