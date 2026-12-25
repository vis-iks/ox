import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { type OxComposerSubmit, OxComposerField, OxMessageComposer } from 'optimus-ext/message-composer';
import { OxRichText, OxRichTextToolbar, OxRichTextView, RICH_TEXT_CHAT_TOOLS, type RichTextTrigger, richTextTasks } from 'optimus-ext/rich-text';

const PEOPLE = [
  { value: 'ada', label: 'Ada Vermeer', description: 'Design' },
  { value: 'bo', label: 'Bo Janssen', description: 'Planning' },
  { value: 'mei', label: 'Mei Tanaka', description: 'Development' },
];

/**
 * Basic
 * A form control whose value is HTML. Type `- ` for a list, `**bold**`, `> ` for a quote or `[ ] ` for a task, and `@` for a person.
 */
@Component({
  selector: 'ox-demo-rich-text-basic',
  imports: [FormsModule, OxRichText, OxRichTextToolbar],
  template: `
    <ox-rich-text [(ngModel)]="text" ariaLabel="Notes" placeholder="Write something" [triggers]="triggers">
      <ox-rich-text-toolbar />
    </ox-rich-text>
  `,
})
export class RichTextBasicDemo {
  readonly text = signal(
    '<h2>Open day</h2><p>We start at <strong>ten</strong>. Bring the <a href="https://example.org">floor plan</a>.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Order the chairs</p></li><li data-type="taskItem" data-checked="false"><p>Print the signs</p></li></ul>',
  );
  readonly triggers: readonly RichTextTrigger[] = [{ char: '@', options: PEOPLE }];
}

/**
 * Comment
 * A short set of tools, and a row with buttons under the text. Ctrl or Command with Enter posts too; `ox-rich-text-view` shows what was written.
 */
@Component({
  selector: 'ox-demo-rich-text-comment',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar, OxRichTextView],
  template: `
    <div style="display: grid; gap: 1rem">
      @for (comment of comments(); track $index) {
        <ox-rich-text-view [html]="comment" />
      }
      <ox-rich-text [(ngModel)]="text" ariaLabel="Comment" placeholder="Add a comment" (onSubmit)="post()">
        <ox-rich-text-toolbar [tools]="tools" />
        <div style="display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.5rem">
          <p-button size="small" severity="secondary" [text]="true" label="Cancel" [disabled]="!text()" (onClick)="text.set('')" />
          <p-button size="small" label="Comment" [disabled]="!text()" (onClick)="post()" />
        </div>
      </ox-rich-text>
    </div>
  `,
})
export class RichTextCommentDemo {
  readonly tools = RICH_TEXT_CHAT_TOOLS;
  readonly comments = signal<readonly string[]>(['<p>The search field moves when you scroll. <code>position: sticky</code> fixes it:</p><pre><code>.search { position: sticky; top: 0; }</code></pre>']);
  readonly text = signal('');

  post(): void {
    if (!this.text()) return;
    this.comments.update((list) => [...list, this.text()]);
    this.text.set('');
  }
}

/**
 * In the message composer
 * `ox-message-composer` keeps the files, the reply and Send, and this is its field. `singleLine` starts one line high, `bare` leaves the frame out.
 */
@Component({
  selector: 'ox-demo-rich-text-composer',
  imports: [FormsModule, OxComposerField, OxMessageComposer, OxRichText, OxRichTextView],
  template: `
    @for (message of sent(); track $index) {
      <ox-rich-text-view [html]="message" />
    }
    <ox-message-composer [(value)]="draft" (onSend)="send($event)">
      <ng-template oxComposerField let-field>
        <ox-rich-text singleLine enterSends [ngModel]="draft()" (onChange)="field.setValue($event.value)" [ariaLabel]="field.label" [placeholder]="field.placeholder" [triggers]="triggers" (onSubmit)="field.send()" (onReady)="field.register($event)" />
      </ng-template>
    </ox-message-composer>
  `,
})
export class RichTextComposerDemo {
  readonly draft = signal('');
  readonly sent = signal<readonly string[]>([]);
  readonly triggers: readonly RichTextTrigger[] = [
    { char: '@', options: PEOPLE },
    { char: ':', asText: true, options: [{ value: '🎉', label: 'party' }, { value: '👍', label: 'thumbs up' }, { value: '☕', label: 'coffee' }] },
  ];

  send({ text }: OxComposerSubmit): void {
    this.sent.update((list) => [...list, text]);
  }
}

/**
 * Menu of blocks
 * A trigger with `run` does what you like with what was picked: here `/` opens the blocks, with `icon` and `group`. More kinds of blocks, as a table, come in through `extensions`.
 */
@Component({
  selector: 'ox-demo-rich-text-blocks',
  imports: [FormsModule, OxRichText],
  template: `<ox-rich-text [(ngModel)]="text" ariaLabel="Page" placeholder="Write, or type / for more" [triggers]="triggers" />`,
})
export class RichTextBlocksDemo {
  readonly text = signal('<h2>Open day</h2><p>Type a slash on the next line.</p><p></p>');
  readonly triggers: readonly RichTextTrigger[] = [
    {
      char: '/',
      limit: 20,
      options: [
        { value: 'heading', label: 'Heading', icon: 'pi pi-hashtag', group: 'Text' },
        { value: 'quote', label: 'Quote', icon: 'pi pi-comment', group: 'Text' },
        { value: 'list', label: 'List', icon: 'pi pi-list', group: 'Lists' },
        { value: 'tasks', label: 'Tasks', icon: 'pi pi-check-square', group: 'Lists' },
      ],
      run: ({ value }, editor) => {
        const chain = editor.chain().focus();
        if (value === 'heading') chain.setHeading({ level: 2 }).run();
        else if (value === 'quote') chain.toggleBlockquote().run();
        else if (value === 'list') chain.toggleBulletList().run();
        else chain.toggleTaskList().run();
      },
    },
  ];
}

/**
 * Tasks to tick
 * With `checkable` the tasks can be ticked while reading: `onTask` gives the text to keep. `richTextTasks` counts them.
 */
@Component({
  selector: 'ox-demo-rich-text-tasks',
  imports: [OxRichTextView],
  template: `
    <ox-rich-text-view checkable [html]="text()" (onTask)="text.set($event.html)" />
    <p>{{ done() }} of {{ tasks().length }} done</p>
  `,
})
export class RichTextTasksDemo {
  readonly text = signal('<p>Before the open day:</p><ul data-type="taskList" class="ox-rich-text-tasks"><li data-type="taskItem" data-checked="true" class="ox-rich-text-done"><p>Order the chairs</p></li><li data-type="taskItem" data-checked="false"><p>Print the floor plan</p></li><li data-type="taskItem" data-checked="false"><p>Ask who bakes</p></li></ul>');
  readonly tasks = computed(() => richTextTasks(this.text()));
  readonly done = computed(() => this.tasks().filter(({ checked }) => checked).length);
}
