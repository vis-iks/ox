import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';
import { OxReactions } from 'optimus-ext/reactions';

/**
 * Basic
 * A message on the left, or on the right with `mine`. `first` and `last` join the bubbles of one author; the avatar and the name show at the start of a run.
 */
@Component({
  selector: 'ox-demo-message-bubble-basic',
  imports: [OxMessageBubble, OxPersonAvatar],
  template: `
    <div style="display: grid; gap: 0.125rem">
      <ox-message-bubble text="The release branch is cut." author="Ada" meta="16:05" [last]="false">
        <ox-person-avatar oxBubbleAvatar decorative name="Ada Vermeer" />
      </ox-message-bubble>
      <ox-message-bubble text="Can someone check the changelog?" author="Ada" meta="16:06" [first]="false">
        <ox-person-avatar oxBubbleAvatar decorative name="Ada Vermeer" />
      </ox-message-bubble>
      <ox-message-bubble mine text="On it." meta="edited 16:20" style="margin-top: 0.75rem" />
    </div>
  `,
})
export class MessageBubbleBasicDemo {}

/**
 * Parts
 * What you put inside stands above the text. `oxBubbleActions` stands beside the bubble on hover and keyboard focus, `oxBubbleFooter` under it.
 */
@Component({
  selector: 'ox-demo-message-bubble-parts',
  imports: [Button, OxMessageBubble, OxReactions],
  template: `
    <ox-message-bubble text="Here is the export." author="Ada" meta="10:05">
      <p-button label="changelog.pdf" icon="pi pi-file" severity="secondary" size="small" [outlined]="true" />
      <p-button oxBubbleActions icon="pi pi-reply" severity="secondary" size="small" [text]="true" [rounded]="true" ariaLabel="Reply" />
      <ox-reactions oxBubbleFooter [reactions]="reactions" />
    </ox-message-bubble>
  `,
})
export class MessageBubblePartsDemo {
  readonly reactions = [{ emoji: '👍', count: 2, mine: true }];
}

/**
 * Outlined
 * `variant="outlined"` has no ground and muted text: a message that was removed, or one that is still being sent.
 */
@Component({
  selector: 'ox-demo-message-bubble-outlined',
  imports: [OxMessageBubble],
  template: `
    <div style="display: grid; gap: 0.75rem">
      <ox-message-bubble variant="outlined" text="This message was removed" meta="10:00" />
      <ox-message-bubble mine variant="outlined" text="On my way" meta="Sending…" />
    </div>
  `,
})
export class MessageBubbleOutlinedDemo {}
