import { Component, signal } from '@angular/core';
import { OxReactionPicker, OxReactions, type Reaction, type ReactionEvent, withReaction } from 'optimus-ext/reactions';

const START: readonly Reaction[] = [
  { emoji: '👍', count: 4, mine: true, people: ['You', 'Ada', 'Bo', 'Cy'] },
  { emoji: '🎉', count: 2, mine: false, people: ['Ada', 'Bo'] },
  { emoji: '👀', count: 1, mine: false, people: ['Cy'] },
];

/**
 * Basic
 * Press a reaction to give it or take it back. `onReact` reports the press and `withReaction` gives the new list.
 */
@Component({
  selector: 'ox-demo-reactions-basic',
  imports: [OxReactions],
  template: `<ox-reactions [reactions]="reactions()" (onReact)="react($event)" />`,
})
export class ReactionsBasicDemo {
  readonly reactions = signal(START);

  react(event: ReactionEvent): void {
    this.reactions.update((list) => withReaction(list, event));
  }
}

/**
 * With a picker
 * `ox-reaction-picker` opens a few emoji to add one that is not there yet. `options` are the ones it offers.
 */
@Component({
  selector: 'ox-demo-reactions-picker',
  imports: [OxReactionPicker, OxReactions],
  template: `
    <div style="display: flex; align-items: center; gap: 0.25rem">
      <ox-reactions [reactions]="reactions()" (onReact)="react($event)" />
      <ox-reaction-picker [reactions]="reactions()" [options]="options" (onReact)="react($event)" />
    </div>
  `,
})
export class ReactionsPickerDemo {
  readonly options = ['👍', '🎉', '👀', '❤️', '🚀'];
  readonly reactions = signal(START);

  react(event: ReactionEvent): void {
    this.reactions.update((list) => withReaction(list, event));
  }
}
