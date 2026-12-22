import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { type ComposerFieldContext, OxComposerEnd, OxComposerField, OxComposerTools, OxMessageComposer } from './message-composer';
import { type OxComposerRefusal, type OxComposerReply, type OxComposerSubmit, canSendMessage, insertAtSelection, prefixLines, wrapSelection } from './message-composer-model';

describe('message composer model', () => {
  it('wraps a selection, puts a pair around the caret and unwraps what is wrapped', () => {
    expect(wrapSelection('say hello now', 4, 9, '**')).toEqual({ value: 'say **hello** now', start: 6, end: 11 });
    expect(wrapSelection('ab', 1, 1, '`')).toEqual({ value: 'a``b', start: 2, end: 2 });
    expect(wrapSelection('say **hello** now', 6, 11, '**')).toEqual({ value: 'say hello now', start: 4, end: 9 });
    expect(wrapSelection('a', 0, 1, '[', '](url)').value).toBe('[a](url)');
  });

  it('inserts at the selection and puts the caret after it', () => {
    expect(insertAtSelection('ab', 1, 1, '🙂')).toEqual({ value: 'a🙂b', start: 3, end: 3 });
    expect(insertAtSelection('abc', 0, 2, 'X').value).toBe('Xc');
  });

  it('prefixes each line the selection touches, and takes the prefix away again', () => {
    expect(prefixLines('one\ntwo\nthree', 2, 5, '- ').value).toBe('- one\n- two\nthree');
    expect(prefixLines('- one\n- two', 0, 11, '- ').value).toBe('one\ntwo');
  });

  it('can send text or files, not nothing and not when disabled', () => {
    expect(canSendMessage('  ', 0, false)).toBe(false);
    expect(canSendMessage('hi', 0, false)).toBe(true);
    expect(canSendMessage('', 1, false)).toBe(true);
    expect(canSendMessage('hi', 0, true)).toBe(false);
  });
});

@Component({
  imports: [OxMessageComposer, OxComposerTools, OxComposerEnd],
  template: `
    <ox-message-composer
      [(value)]="draft"
      [people]="people"
      [replyTo]="reply()"
      [enterSends]="enterSends()"
      [maxFileBytes]="1000"
      (onSend)="sent.push($event)"
      (onCancelReply)="cancelled = cancelled + 1"
      (onRefuse)="refused.push($event)"
      (onTyping)="typing = typing + 1"
    >
      <ng-template oxComposerTools let-editor><button type="button" class="bold" (click)="editor.wrap('**')">B</button></ng-template>
      <ng-template oxComposerEnd let-editor><button type="button" class="smile" (click)="editor.insert('🙂')">:)</button></ng-template>
    </ox-message-composer>
  `,
})
class Host {
  readonly draft = signal('');
  readonly people = [{ value: 'ada', label: 'Ada Lovelace', description: '@ada' }];
  readonly reply = signal<OxComposerReply | null>(null);
  readonly enterSends = signal(true);
  readonly sent: OxComposerSubmit[] = [];
  readonly refused: OxComposerRefusal[] = [];
  cancelled = 0;
  typing = 0;
}

describe('OxMessageComposer', () => {
  const setup = async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const area = () => root.querySelector('textarea')!;
    const type = async (text: string) => {
      area().value = text;
      area().dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    const key = (init: KeyboardEventInit) => area().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    const send = () => root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    return { fixture, host: fixture.componentInstance, root, area, type, key, send };
  };

  it('has a named field, a disabled Send until there is something to send, and reports typing', async () => {
    const { fixture, host, area, send, type } = await setup();
    expect(area().getAttribute('aria-label')).toBe('Message');
    expect(area().getAttribute('placeholder')).toBe('Write a message');
    expect(send().disabled).toBe(true);
    await type('hello');
    expect(host.draft()).toBe('hello');
    expect(host.typing).toBeGreaterThan(0);
    expect(send().disabled).toBe(false);
    expect(send().getAttribute('aria-label')).toBe('Send');
    fixture.destroy();
  });

  it('sends on Enter, with the text trimmed and a clear field, but not on Shift+Enter', async () => {
    const { fixture, host, area, type, key } = await setup();
    await type('  hello  ');
    key({ key: 'Enter', shiftKey: true });
    expect(host.sent).toHaveLength(0);
    key({ key: 'Enter' });
    await fixture.whenStable();
    expect(host.sent).toEqual([{ text: 'hello', files: [], replyTo: null }]);
    expect(host.draft()).toBe('');
    expect(area().value).toBe('');
  });

  it('sends on Ctrl+Enter only when Enter does not', async () => {
    const { fixture, host, type, key } = await setup();
    host.enterSends.set(false);
    await fixture.whenStable();
    await type('hello');
    key({ key: 'Enter' });
    expect(host.sent).toHaveLength(0);
    key({ key: 'Enter', ctrlKey: true });
    await fixture.whenStable();
    expect(host.sent.map((sent) => sent.text)).toEqual(['hello']);
  });

  it('shows the reply, sends its id, and cancels it with the button or Escape', async () => {
    const { fixture, host, root, type, key } = await setup();
    host.reply.set({ id: 'm4', author: 'Bo Jansen', text: 'The rollback note is missing.' });
    await fixture.whenStable();
    expect(root.querySelector('.ox-message-composer-reply-author')?.textContent).toBe('Replying to Bo Jansen');
    expect(root.querySelector('.ox-message-composer-reply-quote')?.textContent).toBe('The rollback note is missing.');
    key({ key: 'Escape' });
    expect(host.cancelled).toBe(1);
    root.querySelector<HTMLButtonElement>('.ox-message-composer-reply button')!.click();
    expect(host.cancelled).toBe(2);
    await type('ok');
    key({ key: 'Enter' });
    expect(host.sent[0].replyTo).toBe('m4');
  });

  it('attaches a dropped or pasted file with a preview and a remove button, and refuses a large one', async () => {
    const { fixture, host, root, send } = await setup();
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'note.pdf', { type: 'application/pdf' }));
    transfer.items.add(new File(['y'], 'photo.png', { type: 'image/png' }));
    transfer.items.add(new File([new Uint8Array(2000)], 'big.bin'));
    root.querySelector('ox-message-composer')!.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect([...root.querySelectorAll('.ox-message-composer-file-name')].map((name) => name.textContent)).toEqual(['note.pdf', 'photo.png']);
    expect(root.querySelector('img.ox-message-composer-file-preview')).not.toBeNull();
    expect(root.querySelector('.ox-message-composer-file-icon.pi-file-pdf')).not.toBeNull();
    expect(host.refused).toEqual([{ reason: 'tooLarge', name: 'big.bin' }]);
    expect(send().disabled).toBe(false);
    root.querySelector<HTMLButtonElement>('.ox-message-composer-file button')!.click();
    await fixture.whenStable();
    expect(root.querySelectorAll('.ox-message-composer-file')).toHaveLength(1);
    send().click();
    await fixture.whenStable();
    expect(host.sent[0].files.map((file) => file.name)).toEqual(['photo.png']);
    expect(root.querySelectorAll('.ox-message-composer-file')).toHaveLength(0);
  });

  it('gives its slots a way to edit the text at the cursor', async () => {
    const { fixture, host, root, area, type } = await setup();
    await type('say hello');
    area().setSelectionRange(4, 9);
    root.querySelector<HTMLButtonElement>('.bold')!.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    expect(host.draft()).toBe('say **hello**');
    expect(area().selectionStart).toBe(6);
    area().setSelectionRange(area().value.length, area().value.length);
    root.querySelector<HTMLButtonElement>('.smile')!.click();
    await fixture.whenStable();
    expect(host.draft()).toBe('say **hello**🙂');
  });

  it('completes @ from the people', async () => {
    const { fixture, host, area, type, key } = await setup();
    area().focus();
    await type('hi @ad');
    area().setSelectionRange(6, 6);
    area().dispatchEvent(new Event('click', { bubbles: true }));
    await fixture.whenStable();
    expect(document.querySelector('[role="option"]')?.textContent).toContain('Ada Lovelace');
    key({ key: 'Enter' });
    await fixture.whenStable();
    expect(host.draft()).toBe('hi @ada ');
    expect(host.sent).toHaveLength(0);
  });
});

@Component({
  imports: [OxMessageComposer, OxComposerField, OxComposerEnd],
  template: `
    <ox-message-composer [(value)]="draft" (onSend)="sent.push($event)">
      <ng-template oxComposerField let-field>
        <input class="mine" [value]="field.value" [attr.aria-label]="field.label" [attr.placeholder]="field.placeholder" (input)="field.setValue($any($event.target).value); mount(field)" (keydown.enter)="field.send()" />
      </ng-template>
      <ng-template oxComposerEnd let-editor><button type="button" class="smile" (click)="editor.insert('🙂')">:)</button></ng-template>
    </ox-message-composer>
  `,
})
class FieldHost {
  readonly draft = signal('');
  readonly sent: OxComposerSubmit[] = [];
  private mounted = false;
  mount(field: ComposerFieldContext['$implicit']): void {
    if (this.mounted) return;
    this.mounted = true;
    const input = document.querySelector<HTMLInputElement>('.mine')!;
    field.register({ insert: (text) => field.setValue(input.value + text), clear: () => (input.value = ''), focus: () => input.focus() });
  }
}

describe('OxMessageComposer field slot', () => {
  it('replaces the text area, keeps sending, and routes slot edits to the registered editor', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(FieldHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('textarea')).toBeNull();
    const input = root.querySelector<HTMLInputElement>('.mine')!;
    expect(input.getAttribute('aria-label')).toBe('Message');
    input.value = 'hi';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.draft()).toBe('hi');
    root.querySelector<HTMLButtonElement>('.smile')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.draft()).toBe('hi🙂');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.sent.map((sent) => sent.text)).toEqual(['hi🙂']);
    expect(input.value).toBe('');
  });
});
