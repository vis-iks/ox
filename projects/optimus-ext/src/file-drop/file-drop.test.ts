import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OxFileDrop } from './file-drop';
import { type RefusedFile, fitsAccept, sizeLimitText, sortFiles } from './file-drop-model';
import { OxFileTarget } from './file-target';

const file = (name: string, type = '', size = 1) => new File([new Uint8Array(size)], name, { type });
const names = (files: readonly File[]) => files.map(({ name }) => name);

@Component({
  imports: [OxFileDrop, OxFileTarget],
  template: `
    <div id="outer" oxFileTarget #outer="oxFileTarget" multiple dropLabel="Drop it on the page" [pasteAnywhere]="anywhere()" [disabled]="closed()" (onFiles)="outside.push(...$event)">
      <button type="button" (click)="outer.choose()">Add</button>
      <input id="words" />
      <ox-file-drop inputId="paper" [accept]="accept()" [multiple]="multiple()" [maxSize]="maxSize()" [disabled]="disabled()" [label]="label()" (onFiles)="got.push(...$event)" (onRefused)="refused = $event" />
    </div>
  `,
})
class Host {
  readonly accept = signal('');
  readonly multiple = signal(false);
  readonly maxSize = signal<number | null>(null);
  readonly disabled = signal(false);
  readonly label = signal('');
  readonly anywhere = signal(false);
  readonly closed = signal(false);
  readonly got: File[] = [];
  readonly outside: File[] = [];
  refused: readonly RefusedFile[] = [];
}

async function open() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const box = host.querySelector<HTMLElement>('.ox-file-drop-box')!;
  const outer = host.querySelector<HTMLElement>('#outer')!;
  const carry = (...files: File[]) => {
    const data = new DataTransfer();
    for (const own of files) data.items.add(own);
    return data;
  };
  const drag = async (kind: string, on: HTMLElement, data = carry(file('a.txt')), more: DragEventInit = {}) => {
    const event = new DragEvent(kind, { dataTransfer: data, bubbles: true, cancelable: true, ...more });
    on.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  const paste = async (on: Element | Document, data: DataTransfer) => {
    const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
    on.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };
  return { fixture, page: fixture.componentInstance, host, box, outer, carry, drag, paste, said: () => [...host.querySelectorAll('[role=alert] p')].map((own) => own.textContent) };
}

describe('the rules for files', () => {
  it('reads accept as a browser does', () => {
    expect(fitsAccept(file('a.png', 'image/png'), 'image/*')).toBe(true);
    expect(fitsAccept(file('a.png', 'image/png'), 'image/jpeg, image/png')).toBe(true);
    expect(fitsAccept(file('Rows.CSV'), '.csv,text/csv')).toBe(true);
    expect(fitsAccept(file('image', ''), 'image/*')).toBe(false);
    expect(fitsAccept(file('a.csvx', 'text/plain'), '.csv')).toBe(false);
    expect([fitsAccept(file('a')), fitsAccept(file('a'), ' , '), fitsAccept(file('a'), '*')]).toEqual([true, true, true]);
  });

  it('gives each file that does not fit one reason', () => {
    const [good, large, wrong, folder, second] = [file('a.png', 'image/png', 5), file('b.png', 'image/png', 11), file('c.txt', 'text/plain', 99), file('pictures'), file('d.png', 'image/png', 10)];
    const sorted = sortFiles([good, large, wrong, folder, second], { accept: 'image/*', maxSize: 10 }, new Set([folder]));
    expect(names(sorted.files)).toEqual(['a.png']);
    expect(sorted.refused.map(({ file: own, reason }) => [own.name, reason])).toEqual([['b.png', 'size'], ['c.txt', 'type'], ['pictures', 'folder'], ['d.png', 'count']]);
    expect(names(sortFiles([good, second], { multiple: true }).files)).toEqual(['a.png', 'd.png']);
  });

  it('names a limit the way it was written', () => {
    expect([5_000_000, 5 * 1024 * 1024, 200_000, 1_500_000_000, 1].map((bytes) => sizeLimitText(bytes, 'en'))).toEqual(['5 MB', '5 MB', '200 kB', '1.5 GB', '1 byte']);
  });
});

describe('ox-file-drop', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('is one field that says what to do and how large a file may be', async () => {
    const { fixture, page, host, box } = await open();
    const field = host.querySelector<HTMLInputElement>('#paper')!;
    const said = () => [...box.querySelectorAll('.ox-file-drop-text > span')].map((own) => own.textContent);
    expect(field.labels![0]).toBe(box);
    expect(said()).toEqual(['Choose a file or drop it here']);
    page.multiple.set(true);
    page.maxSize.set(5_000_000);
    page.accept.set('image/*');
    await fixture.whenStable();
    expect(said()).toEqual(['Choose files or drop them here', 'Up to 5 MB']);
    expect([field.multiple, field.accept]).toEqual([true, 'image/*']);
    page.label.set('Choose photos');
    await fixture.whenStable();
    expect(said()[0]).toBe('Choose photos or drop them here');
  });

  it('hands over what is chosen, and can take the same file again', async () => {
    const { fixture, page, host, carry } = await open();
    const field = host.querySelector<HTMLInputElement>('#paper')!;
    for (let i = 0; i < 2; i++) {
      field.files = carry(file('a.txt')).files;
      field.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();
      expect(field.value).toBe('');
    }
    expect(names(page.got)).toEqual(['a.txt', 'a.txt']);
  });

  it('shows that it takes a file while one is held over it', async () => {
    const { box, outer, carry, drag } = await open();
    const over = await drag('dragover', box);
    expect(over.defaultPrevented).toBe(true);
    expect([box.classList.contains('ox-file-target-over'), outer.classList.contains('ox-file-target-over')]).toEqual([true, false]);
    await drag('dragleave', box, carry(file('a')), { relatedTarget: box.querySelector('span') });
    expect(box.classList.contains('ox-file-target-over')).toBe(true);
    await drag('dragleave', box, carry(file('a')), { relatedTarget: outer });
    expect(box.classList.contains('ox-file-target-over')).toBe(false);
  });

  it('says once per reason what it left out, until the next files', async () => {
    const { fixture, page, box, carry, drag, said } = await open();
    page.accept.set('.csv');
    page.multiple.set(true);
    page.maxSize.set(1000);
    await fixture.whenStable();
    await drag('drop', box, carry(file('rows.csv'), file('a.txt'), file('b.txt'), file('all.csv', '', 1001)));
    expect(names(page.got)).toEqual(['rows.csv']);
    expect(said()).toEqual(['2 files are the wrong kind', 'all.csv is larger than 1 kB']);
    expect(page.refused.map(({ reason }) => reason)).toEqual(['type', 'type', 'size']);
    await drag('drop', box, carry(file('more.csv')));
    expect(said()).toEqual([]);
  });

  it('takes one file when it is for one', async () => {
    const { page, box, carry, drag, said } = await open();
    await drag('drop', box, carry(file('a.txt'), file('b.txt')));
    expect(names(page.got)).toEqual(['a.txt']);
    expect(said()).toEqual(['Only one file fits here, so b.txt is left out']);
  });

  it('takes nothing when disabled, and keeps the browser from opening the file', async () => {
    const { fixture, page, host, box, drag } = await open();
    page.disabled.set(true);
    page.closed.set(true);
    await fixture.whenStable();
    expect(host.querySelector<HTMLInputElement>('#paper')!.disabled).toBe(true);
    expect((await drag('dragover', box)).defaultPrevented).toBe(true);
    await drag('drop', box);
    expect([page.got.length, page.outside.length, box.classList.contains('ox-file-target-over')]).toEqual([0, 0, false]);
  });
});

describe('oxFileTarget', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('takes what is dropped on it, except on a target inside it', async () => {
    const { page, box, outer, carry, drag } = await open();
    await drag('dragover', outer);
    expect([outer.classList.contains('ox-file-target-over'), outer.getAttribute('data-ox-drop-label')]).toEqual([true, 'Drop it on the page']);
    await drag('drop', outer, carry(file('a.txt'), file('b.txt')));
    await drag('drop', box, carry(file('c.txt')));
    expect([names(page.outside), names(page.got)]).toEqual([['a.txt', 'b.txt'], ['c.txt']]);
    expect(outer.classList.contains('ox-file-target-over')).toBe(false);
  });

  it('leaves words and what comes from the page itself alone', async () => {
    const { page, outer, drag } = await open();
    const words = new DataTransfer();
    words.setData('text/plain', 'hello');
    expect((await drag('dragover', outer, words)).defaultPrevented).toBe(false);
    document.dispatchEvent(new DragEvent('dragstart'));
    expect((await drag('dragover', outer)).defaultPrevented).toBe(false);
    await drag('drop', outer);
    expect(page.outside).toEqual([]);
    document.dispatchEvent(new DragEvent('dragend'));
    await drag('drop', outer);
    expect(page.outside).toHaveLength(1);
  });

  it('takes a pasted file where the focus is, or from the whole page', async () => {
    const { fixture, page, host, carry, paste } = await open();
    const words = host.querySelector('#words')!;
    await paste(words, carry(file('shot.png', 'image/png')));
    await paste(document, carry(file('lost.png', 'image/png')));
    expect(names(page.outside)).toEqual(['shot.png']);
    page.anywhere.set(true);
    await fixture.whenStable();
    await paste(document, carry(file('found.png', 'image/png')));
    await paste(words, carry(file('once.png', 'image/png')));
    expect(names(page.outside)).toEqual(['shot.png', 'found.png', 'once.png']);
  });

  it('leaves copied cells to the field, although they bring a picture', async () => {
    const { page, host, carry, paste } = await open();
    const cells = carry(file('cells.png', 'image/png'));
    cells.setData('text/plain', '1\t2');
    cells.setData('text/html', '<table></table>');
    expect((await paste(host.querySelector('#words')!, cells)).defaultPrevented).toBe(false);
    expect(page.outside).toEqual([]);
  });

  it('opens the dialog of the browser with its own rules', async () => {
    const { fixture, page, host, carry } = await open();
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    host.querySelector('button')!.click();
    const field = click.mock.contexts[0] as HTMLInputElement;
    expect([field.type, field.multiple, field.isConnected]).toEqual(['file', true, true]);
    field.files = carry(file('a.txt')).files;
    field.dispatchEvent(new Event('change'));
    expect([names(page.outside), field.isConnected]).toEqual([['a.txt'], false]);
    host.querySelector('button')!.click();
    fixture.destroy();
    expect((click.mock.contexts[1] as HTMLInputElement).isConnected).toBe(false);
    click.mockRestore();
  });
});
