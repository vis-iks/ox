import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxMention, type OxMentionOption } from 'optimus-ext/mention';

const PEOPLE: readonly OxMentionOption[] = [
  { value: 'anouk', label: 'Anouk de Vries', description: '@anouk' },
  { value: 'bram', label: 'Bram Jansen', description: '@bram' },
  { value: 'chloe', label: 'Chloë Smit', description: '@chloe' },
];
const TAGS: readonly OxMentionOption[] = [{ value: 'urgent', label: 'Urgent' }, { value: 'release', label: 'Release' }];

/**
 * Basic
 * Typing a trigger character opens a list of matches; Up and Down choose, Enter or Tab insert. The value is the text, in `ngModel`.
 */
@Component({
  selector: 'ox-demo-mention-basic',
  imports: [OxMention, FormsModule],
  template: `<ox-mention ariaLabel="Comment" placeholder="Write a comment, @ to mention" [triggers]="[{ char: '@', options: people }, { char: '#', options: tags }]" [(ngModel)]="text" />`,
})
export class MentionBasicDemo {
  readonly people = PEOPLE;
  readonly tags = TAGS;
  readonly text = signal('Thanks @');
}

/**
 * Chat
 * `enterSends` makes Enter alone emit `onSubmit` (Shift+Enter is a new line), and the field grows with its text up to `maxRows`.
 */
@Component({
  selector: 'ox-demo-mention-chat',
  imports: [OxMention, FormsModule],
  template: `
    <ox-mention ariaLabel="Message" enterSends autoResize [rows]="1" [maxRows]="5" [triggers]="[{ char: '@', options: people }]" [(ngModel)]="text" (onSubmit)="send()" />
    <p>{{ sent().length }} sent</p>
  `,
})
export class MentionChatDemo {
  readonly people = PEOPLE;
  readonly text = signal('');
  readonly sent = signal<readonly string[]>([]);
  send(): void {
    this.sent.update((all) => [...all, this.text()]);
    this.text.set('');
  }
}

/**
 * Template
 * `option` draws each suggestion your way (an avatar, a role) in place of its label and description.
 */
@Component({
  selector: 'ox-demo-mention-template',
  imports: [OxMention, FormsModule],
  template: `
    <ox-mention ariaLabel="Comment" [triggers]="[{ char: '@', options: people }]" [(ngModel)]="text">
      <ng-template #option let-option let-active="active"><strong>{{ option.label }}</strong> <small>{{ option.description }}{{ active ? ' (Enter)' : '' }}</small></ng-template>
    </ox-mention>
  `,
})
export class MentionTemplateDemo {
  readonly people = PEOPLE;
  readonly text = signal('@a');
}
