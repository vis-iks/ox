import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxComposerEnd, OxComposerField, OxComposerStart, OxComposerTools, OxMessageComposer, type OxComposerReply, type OxComposerSubmit } from 'optimus-ext/message-composer';

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace', description: '@ada' },
  { value: 'bo', label: 'Bo Jansen', description: '@bo' },
];

/**
 * Chat composer
 * Enter sends and Shift+Enter breaks the line; the field grows to eight lines. `@` completes people, and files come from the button, a paste or a drop.
 */
@Component({
  selector: 'ox-demo-message-composer-basic',
  imports: [OxMessageComposer],
  template: `
    <ox-message-composer [people]="people" (onSend)="last.set($event)" />
    @if (last(); as message) {
      <p role="status">Sent: "{{ message.text }}" with {{ message.files.length }} files.</p>
    }
  `,
})
export class MessageComposerBasicDemo {
  readonly people = PEOPLE;
  readonly last = signal<OxComposerSubmit | null>(null);
}

/**
 * Replying
 * `replyTo` shows the answered message above the field and Escape cancels it. With `enterSends` off Ctrl or Command with Enter sends.
 */
@Component({
  selector: 'ox-demo-message-composer-reply',
  imports: [OxMessageComposer],
  template: `<ox-message-composer [people]="people" [replyTo]="reply()" [enterSends]="false" (onSend)="reply.set(null)" (onCancelReply)="reply.set(null)" />`,
})
export class MessageComposerReplyDemo {
  readonly people = PEOPLE;
  readonly reply = signal<OxComposerReply | null>({ id: 'm4', author: 'Bo Jansen', text: 'The rollback note is missing the cache flush.' });
}

/**
 * Tools
 * `oxComposerTools`, `oxComposerStart` and `oxComposerEnd` draw buttons of your own and get an editor that inserts or wraps text at the cursor.
 */
@Component({
  selector: 'ox-demo-message-composer-tools',
  imports: [Button, OxMessageComposer, OxComposerTools, OxComposerStart, OxComposerEnd],
  template: `
    <ox-message-composer [(value)]="draft">
      <ng-template oxComposerStart let-editor><p-button size="small" severity="secondary" [text]="true" icon="pi pi-angle-right" ariaLabel="Quote" (onClick)="editor.prefixLines('> ')" /></ng-template>
      <ng-template oxComposerTools let-editor>
        <p-button size="small" severity="secondary" [text]="true" label="Bold" (onClick)="editor.wrap('**')" />
        <p-button size="small" severity="secondary" [text]="true" label="Italic" (onClick)="editor.wrap('*')" />
        <p-button size="small" severity="secondary" [text]="true" label="List" (onClick)="editor.prefixLines('- ')" />
      </ng-template>
      <ng-template oxComposerEnd let-editor><p-button size="small" severity="secondary" [text]="true" label="🙂" ariaLabel="Smile" (onClick)="editor.insert('🙂')" /></ng-template>
    </ox-message-composer>
  `,
})
export class MessageComposerToolsDemo {
  readonly draft = signal('');
}

/**
 * Own field
 * `oxComposerField` replaces the plain text area with a field of your own (a rich-text editor). It gets the value, `setValue`, `send` and `register` for its editor; paste, drop, files, the reply banner and sending stay the composer's.
 */
@Component({
  selector: 'ox-demo-message-composer-field',
  imports: [OxMessageComposer, OxComposerField],
  template: `
    <ox-message-composer [(value)]="draft">
      <ng-template oxComposerField let-field>
        <input style="width: 100%" [value]="field.value" [attr.aria-label]="field.label" [attr.placeholder]="field.placeholder" (input)="field.setValue($any($event.target).value)" (keydown.enter)="field.send()" />
      </ng-template>
    </ox-message-composer>
  `,
})
export class MessageComposerFieldDemo {
  readonly draft = signal('');
}
