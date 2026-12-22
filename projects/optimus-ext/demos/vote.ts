import { Component, signal } from '@angular/core';
import { OxVote, type VoteValue } from 'optimus-ext/vote';

/**
 * Basic
 * Shows the score with the viewer's vote already in it. The page stores the vote the arrow asks for and passes the new score back, so the number moves on the click.
 */
@Component({
  selector: 'ox-demo-vote-basic',
  imports: [OxVote],
  template: `<ox-vote [score]="score()" [vote]="vote()" (onVote)="cast($event.vote)" />`,
})
export class VoteBasicDemo {
  private readonly others = 1_240;
  readonly vote = signal<VoteValue>(0);
  readonly score = signal(this.others);

  cast(vote: VoteValue): void {
    this.vote.set(vote);
    this.score.set(this.others + vote);
  }
}

/**
 * Horizontal
 * The arrows side by side, for a comment line; `disabled` turns them off for a viewer who may not vote.
 */
@Component({
  selector: 'ox-demo-vote-horizontal',
  imports: [OxVote],
  template: `
    <ox-vote [score]="12" [vote]="1" orientation="horizontal" />
    <ox-vote [score]="12" orientation="horizontal" disabled />
  `,
})
export class VoteHorizontalDemo {}
