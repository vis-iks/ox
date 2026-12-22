import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxWordBank, type WordBankTile } from 'optimus-ext/word-bank';

const TILES: readonly WordBankTile[] = [
  { id: 'a', text: 'I' },
  { id: 'b', text: 'would' },
  { id: 'c', text: 'like' },
  { id: 'd', text: 'a' },
  { id: 'e', text: 'coffee' },
  { id: 'f', text: 'banana' },
];

/**
 * Basic
 * Tap a tile to put it in the answer, tap it there to send it back, or drag tiles around. The value is the tile ids in order.
 */
@Component({
  selector: 'ox-demo-word-bank-basic',
  imports: [OxWordBank, FormsModule],
  template: `<ox-word-bank [tiles]="tiles" [(ngModel)]="answer" lang="en" />`,
})
export class WordBankBasicDemo {
  readonly tiles = TILES;
  readonly answer = signal<readonly string[]>(['a', 'b']);
}

/**
 * Checked
 * Checking the answer is the page's; `status` only marks the line as right or wrong.
 */
@Component({
  selector: 'ox-demo-word-bank-checked',
  imports: [OxWordBank, FormsModule],
  template: `<ox-word-bank [tiles]="tiles" [(ngModel)]="answer" [status]="answer().join('') === 'abcde' ? 'success' : 'danger'" />`,
})
export class WordBankCheckedDemo {
  readonly tiles = TILES;
  readonly answer = signal<readonly string[]>(['a', 'b', 'c', 'd', 'f']);
}
