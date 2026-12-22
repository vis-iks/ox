import { Component, signal } from '@angular/core';
import { type OxMatchPair, OxMatchPairs } from 'optimus-ext/match-pairs';

const PAIRS: readonly OxMatchPair[] = [
  { id: 'huis', left: 'huis', right: 'house' },
  { id: 'boom', left: 'boom', right: 'tree' },
  { id: 'fiets', left: 'fiets', right: 'bicycle' },
  { id: 'water', left: 'water', right: 'water' },
];

/**
 * Basic
 * Pick an item on each side in either order; a right pair turns both green, a wrong one flashes and lets go.
 */
@Component({
  selector: 'ox-demo-match-pairs-basic',
  imports: [OxMatchPairs],
  template: `<ox-match-pairs [pairs]="pairs" [rightOrder]="order" leftLabel="Dutch" rightLabel="English" leftLang="nl" rightLang="en" />`,
})
export class MatchPairsBasicDemo {
  readonly pairs = PAIRS;
  readonly order = ['water', 'house', 'bicycle', 'tree'].map((word) => PAIRS.find((pair) => pair.right === word)?.id ?? '');
}

/**
 * Scoring
 * It scores nothing: `onMiss` and `onComplete` tell the page, and `numbered` lets the keys 1 to 9 and 0 pick.
 */
@Component({
  selector: 'ox-demo-match-pairs-scoring',
  imports: [OxMatchPairs],
  template: `
    <ox-match-pairs [pairs]="pairs" numbered leftLabel="Dutch" rightLabel="English" [(mistakes)]="mistakes" (onComplete)="done.set(true)" />
    <p>{{ mistakes() }} wrong tries{{ done() ? ', all matched' : '' }}</p>
  `,
})
export class MatchPairsScoringDemo {
  readonly pairs = PAIRS;
  readonly mistakes = signal(0);
  readonly done = signal(false);
}
