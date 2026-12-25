import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxRichText } from './rich-text';
import { type RichTextTrigger, checkRichTextTask, isRichTextEmpty, linkAddress, plainToRichText, richTextTasks, richTextToPlain } from './rich-text-model';
import { OxRichTextToolbar } from './rich-text-toolbar';
import { OxRichTextView, type RichTextMention } from './rich-text-view';

describe('rich text model', () => {
  it('gives the words, a line per paragraph and list item', () => {
    expect(richTextToPlain('<p>Hello <strong>Ada</strong></p><ul><li><p>one</p></li><li><p>two</p></li></ul>')).toBe('Hello Ada\none\ntwo');
    expect(richTextToPlain('')).toBe('');
  });

  it('knows what is empty', () => {
    expect(['', '<p></p>', '<p> </p><p></p>', '<p>x</p>', '<p></p><img src="a.png">'].map(isRichTextEmpty)).toEqual([true, true, true, false, false]);
  });

  it('makes plain text safe, a paragraph per line', () => {
    expect(plainToRichText('a < b\n"c"')).toBe('<p>a &lt; b</p><p>&quot;c&quot;</p>');
  });

  it('completes an address, and refuses what runs a script', () => {
    expect(['optimus.dev/docs', 'ada@example.org', 'https://a.b', 'localhost:4200', '/here', 'javascript:alert(1)', 'two words', ''].map(linkAddress)).toEqual(['https://optimus.dev/docs', 'mailto:ada@example.org', 'https://a.b', 'https://localhost:4200', '/here', null, null, null]);
  });
});

@Component({
  imports: [FormsModule, OxRichText, OxRichTextToolbar, OxRichTextView],
  template: `
    <ox-rich-text [(ngModel)]="text" ariaLabel="Answer" placeholder="Write" [enterSends]="enterSends()" [disabled]="disabled()" [triggers]="triggers" (onSubmit)="sent = sent + 1" (onFiles)="files.push(...$event)">
      <ox-rich-text-toolbar />
      <p class="under">Under</p>
    </ox-rich-text>
    <ox-rich-text-view [html]="text()" />
  `,
})
class Host {
  readonly text = signal('<p>Hello Ada</p>');
  readonly enterSends = signal(false);
  readonly disabled = signal(false);
  readonly triggers: readonly RichTextTrigger[] = [
    { char: '@', options: [{ value: 'ada', label: 'Ada Vermeer' }, { value: 'bo', label: 'Bo Janssen' }] },
    { char: ':', options: [{ value: '🎉', label: 'party' }], asText: true },
  ];
  readonly field = viewChild.required(OxRichText);
  readonly files: File[] = [];
  sent = 0;
}

describe('OxRichText', () => {
  const setup = async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    const root = fixture.nativeElement as HTMLElement;
    document.body.append(root);
    await fixture.whenStable();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const editor = host.field().editor()!;
    const area = root.querySelector<HTMLElement>('.ProseMirror')!;
    const key = (init: KeyboardEventInit) => area.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    const tool = (name: string) => root.querySelector<HTMLButtonElement>(`.ox-rich-text-tool[aria-label="${name}"]`)!;
    return { fixture, host, root, editor, area, key, tool };
  };

  it('is a named text box whose value is HTML, and empty when nothing is written', async () => {
    const { fixture, host, root, editor, area } = await setup();
    expect([area.getAttribute('role'), area.getAttribute('aria-label'), area.getAttribute('aria-multiline')]).toEqual(['textbox', 'Answer', 'true']);
    expect(root.querySelector('.under')!.previousElementSibling).toBe(root.querySelector('.ox-rich-text-field'));
    editor.commands.insertContentAt(editor.state.doc.content.size, '<p>Bye</p>');
    expect(host.text()).toBe('<p>Hello Ada</p><p>Bye</p>');
    host.field().clear();
    expect(host.text()).toBe('');
    host.text.set('<h2>New</h2>');
    await fixture.whenStable();
    expect(area.querySelector('h2')?.textContent).toBe('New');
    fixture.destroy();
  });

  it('shows in the toolbar what the selection is, and changes it', async () => {
    const { fixture, host, editor, tool } = await setup();
    editor.commands.selectAll();
    tool('Bold').click();
    await fixture.whenStable();
    expect(host.text()).toBe('<p><strong>Hello Ada</strong></p>');
    expect(tool('Bold').getAttribute('aria-pressed')).toBe('true');
    tool('Bulleted list').click();
    await fixture.whenStable();
    expect(tool('Bulleted list').getAttribute('aria-pressed')).toBe('true');
    expect(host.text()).toContain('<ul><li><p><strong>');
    fixture.destroy();
  });

  it('is one Tab stop, with the arrow keys through the buttons', async () => {
    const { fixture, root } = await setup();
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('.ox-rich-text-tool')];
    expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(buttons.at(-1));
    expect(buttons.at(-1)!.tabIndex).toBe(0);
    fixture.destroy();
  });

  it('makes a link of the selection, and refuses a script', async () => {
    const { fixture, host, editor, tool } = await setup();
    editor.commands.setTextSelection({ from: 1, to: 6 });
    tool('Link').click();
    await fixture.whenStable();
    const field = await vi.waitFor(() => {
      const input = document.querySelector<HTMLInputElement>('.ox-rich-text-link input');
      expect(input).not.toBeNull();
      return input!;
    });
    const apply = () => field.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    field.value = 'javascript:alert(1)';
    apply();
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    field.value = 'optimus.dev';
    apply();
    expect(host.text()).toMatch(/<a [^>]*href="https:\/\/optimus\.dev"[^>]*>Hello<\/a> Ada/);
    fixture.destroy();
  });

  it('submits on Ctrl and Enter, on Enter in a chat, and not in a list', async () => {
    const { fixture, host, editor, key } = await setup();
    key({ key: 'Enter' });
    expect(host.sent).toBe(0);
    key({ key: 'Enter', ctrlKey: true });
    expect(host.sent).toBe(1);
    host.enterSends.set(true);
    await fixture.whenStable();
    key({ key: 'Enter' });
    expect(host.sent).toBe(2);
    editor.commands.toggleBulletList();
    key({ key: 'Enter' });
    expect(host.sent).toBe(2);
    fixture.destroy();
  });

  it('completes a person as one unit and an emoji as text', async () => {
    const { fixture, host, editor, area, key } = await setup();
    host.field().clear();
    editor.commands.focus();
    editor.view.dispatch(editor.state.tr.insertText('@bo'));
    await vi.waitFor(() => expect(document.querySelector('.ox-rich-text-option')?.textContent).toContain('Bo Janssen'));
    await fixture.whenStable();
    expect(area.getAttribute('aria-activedescendant')).toBe(document.querySelector('.ox-rich-text-option')!.id);
    key({ key: 'Enter' });
    expect(richTextToPlain(host.text())).toBe('@Bo Janssen');
    expect(host.sent).toBe(0);
    editor.view.dispatch(editor.state.tr.insertText(':par'));
    await vi.waitFor(() => expect(document.querySelector('.ox-rich-text-option')?.textContent).toContain('party'));
    key({ key: 'Tab' });
    expect(richTextToPlain(host.text())).toBe('@Bo Janssen 🎉');
    await fixture.whenStable();
    expect(document.querySelector('.ox-rich-text-list')).toBeNull();
    fixture.destroy();
  });

  it('hands over pasted files, and takes nothing when disabled', async () => {
    const { fixture, host, area } = await setup();
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File(['x'], 'photo.png', { type: 'image/png' }));
    const paste = () => area.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    paste();
    expect(host.files.map((file) => file.name)).toEqual(['photo.png']);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(area.getAttribute('contenteditable')).toBe('false');
    paste();
    expect(host.files).toHaveLength(1);
    fixture.destroy();
  });

  it('makes the mentions in the view pressable', async () => {
    const fixture = TestBed.createComponent(OxRichTextView);
    const pressed: RichTextMention[] = [];
    fixture.componentInstance.onMention.subscribe((mention) => pressed.push(mention));
    const mention = (id: string, label: string) => `<span class="ox-rich-text-mention" data-type="mention" data-id="${id}" data-label="${label}" data-mention-suggestion-char="@">@${label}</span>`;
    fixture.componentRef.setInput('html', `<p>${mention('ada', 'Ada Vermeer')} and ${mention('bo', 'Bo Janssen')}</p>`);
    fixture.componentRef.setInput('mentionLinks', true);
    await fixture.whenStable();
    const [, bo] = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="link"]');
    expect(bo.tabIndex).toBe(0);
    bo.click();
    bo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(pressed).toEqual([{ char: '@', id: 'bo', label: 'Bo Janssen', element: bo }, { char: '@', id: 'bo', label: 'Bo Janssen', element: bo }]);
  });

  it('shows tasks and mentions in the view, and leaves scripts out', async () => {
    const { fixture, host, root, editor } = await setup();
    const warn = vi.spyOn(console, 'warn');
    editor.commands.setContent('<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Done</p></li><li data-type="taskItem" data-checked="false"><p>To do</p></li></ul>', { emitUpdate: true });
    await fixture.whenStable();
    const view = root.querySelector('ox-rich-text-view')!;
    expect(view.querySelectorAll('.ox-rich-text-tasks > li')).toHaveLength(2);
    expect(view.querySelector('.ox-rich-text-done')?.textContent).toBe('Done');
    expect(view.querySelector('input')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    host.text.set('<p>Safe<img src="x" onerror="alert(1)"></p>');
    await fixture.whenStable();
    expect(view.innerHTML).not.toContain('onerror');
    warn.mockRestore();
    fixture.destroy();
  });
});

const TASKS = '<ul data-type="taskList" class="ox-rich-text-tasks"><li data-type="taskItem" data-checked="true" class="ox-rich-text-done"><p>One</p></li><li data-type="taskItem" data-checked="false"><p>Two</p></li></ul>';

describe('tasks of a rich text', () => {
  it('reads and ticks them', () => {
    expect(richTextTasks(TASKS)).toEqual([{ text: 'One', checked: true }, { text: 'Two', checked: false }]);
    expect(richTextTasks('<p>none</p>')).toEqual([]);
    const both = checkRichTextTask(TASKS, 1, true);
    expect(richTextTasks(both).every(({ checked }) => checked)).toBe(true);
    expect(checkRichTextTask(both, 1, false)).toBe(TASKS);
    expect(checkRichTextTask(TASKS, 9, true)).toBe(TASKS);
  });
});

@Component({
  imports: [FormsModule, OxRichText, OxRichTextView],
  template: `
    <ox-rich-text [(ngModel)]="text" ariaLabel="Page" [triggers]="triggers" />
    <ox-rich-text-view [checkable]="checkable()" [html]="tasks()" (onTask)="tasks.set($event.html)" />
  `,
})
class PageHost {
  readonly text = signal('<p></p>');
  readonly tasks = signal(TASKS);
  readonly checkable = signal(true);
  readonly field = viewChild.required(OxRichText);
  readonly triggers: readonly RichTextTrigger[] = [
    { char: '/', limit: 9, options: [{ value: 'quote', label: 'Quote', icon: 'pi pi-comment', group: 'Text' }, { value: 'heading', label: 'Heading', group: 'Text' }, { value: 'list', label: 'List', group: 'Lists' }], run: ({ value }, editor) => void (value === 'quote' && editor.chain().focus().toggleBlockquote().run()) },
    { char: '@', options: [{ value: 'ada', label: 'Ada' }], run: () => false },
  ];
}

describe('OxRichText as a page', () => {
  const setup = async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(PageHost);
    const root = fixture.nativeElement as HTMLElement;
    document.body.append(root);
    await fixture.whenStable();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const type = async (text: string) => {
      host.field().editor()!.chain().focus('end').insertContent(text).run();
      await vi.waitFor(() => expect(document.querySelector('.ox-rich-text-list')).not.toBeNull());
      await fixture.whenStable();
    };
    return { fixture, root, host, type };
  };

  it('opens a menu with icons under headings, and runs what is picked', async () => {
    const { host, type } = await setup();
    await type('/');
    const list = document.querySelector('.ox-rich-text-list')!;
    expect([...list.children].map((item) => item.textContent!.trim())).toEqual(['Text', 'Quote', 'Heading', 'Lists', 'List']);
    expect(list.querySelectorAll('[role=option]')).toHaveLength(3);
    expect(list.querySelector('.ox-rich-text-option-icon.pi-comment')).not.toBeNull();
    list.querySelector('[role=option]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(host.field().editor()!.getHTML()).toBe('<blockquote><p></p></blockquote>');
  });

  it('has no headings once something is typed', async () => {
    const { type } = await setup();
    await type('/l');
    expect(document.querySelectorAll('.ox-rich-text-option-group')).toHaveLength(0);
  });

  it('still puts in the mention when `run` says no', async () => {
    const { host, type } = await setup();
    await type('@a');
    document.querySelector('.ox-rich-text-list [role=option]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(host.field().editor()!.getHTML()).toContain('data-id="ada"');
  });

  it('ticks a task while reading, by keyboard too, and keeps the focus', async () => {
    const { fixture, root, host } = await setup();
    const boxes = () => [...root.querySelectorAll<HTMLElement>('ox-rich-text-view [role=checkbox]')];
    expect(boxes().map((box) => [box.getAttribute('aria-label'), box.getAttribute('aria-checked')])).toEqual([['One', 'true'], ['Two', 'false']]);
    boxes()[1].focus();
    boxes()[1].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(richTextTasks(host.tasks()).map(({ checked }) => checked)).toEqual([true, true]);
    expect(document.activeElement).toBe(boxes()[1]);
    host.checkable.set(false);
    await fixture.whenStable();
    expect(boxes()).toEqual([]);
  });
});
