import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type HexSelection, OxHexByte, OxHexOffset, OxHexView } from './hex-view';
import { asciiChar, hexByte, hexOffset, hexRows, hexText, moveCursor, selectionRange, toBytes } from './hex-view-model';

const BYTES = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0x7f, 0x57, 0x6f, 0x72, 0x6c, 0x64]);

describe('hex view model', () => {
  it('encodes text as UTF-8', () => {
    expect(Array.from(toBytes('é'))).toEqual([0xc3, 0xa9]);
  });

  it('splits bytes into rows with offsets, up to a limit', () => {
    expect(hexRows(new Uint8Array(40), 16).map((row) => [row.offset, row.bytes.length])).toEqual([
      [0, 16],
      [16, 16],
      [32, 8],
    ]);
    expect(hexRows(new Uint8Array(40), 16, 20).map((row) => row.bytes.length)).toEqual([16, 4]);
  });

  it('formats bytes, offsets and printable characters', () => {
    expect(hexByte(10)).toBe('0A');
    expect(hexOffset(26)).toBe('0000001A');
    expect([0x41, 0x0a, 0x7f].map(asciiChar)).toEqual(['A', '.', '.']);
  });

  it('orders a selection either way and writes it as hex', () => {
    expect(selectionRange(9, 3)).toEqual([3, 9]);
    expect(selectionRange(null, 3)).toBeNull();
    expect(hexText(BYTES, [0, 2])).toBe('48 65 6C');
    expect(hexText(BYTES, null)).toBe('');
  });

  it('moves the cursor by byte, row, row ends and corners', () => {
    expect(moveCursor('ArrowRight', 3, 8, 11)).toBe(4);
    expect(moveCursor('ArrowDown', 9, 8, 11)).toBe(11);
    expect(moveCursor('ArrowUp', 3, 8, 11)).toBe(0);
    expect(moveCursor('Home', 10, 8, 11)).toBe(8);
    expect(moveCursor('End', 2, 8, 11)).toBe(7);
    expect(moveCursor('End', 2, 8, 11, true)).toBe(11);
    expect(moveCursor('q', 2, 8, 11)).toBeNull();
  });
});

@Component({
  imports: [OxHexView, OxHexByte, OxHexOffset],
  template: `
    <ox-hex-view [data]="data">
      <ng-template oxHexByte let-view><b class="mine">{{ view.char }}</b></ng-template>
      <ng-template oxHexOffset let-offset><i class="off">@{{ offset }}</i></ng-template>
    </ox-hex-view>
  `,
})
class Slots {
  readonly data = BYTES;
}

@Component({ imports: [OxHexView], template: `<ox-hex-view [data]="data" [bytesPerRow]="8" [(selection)]="selection" />` })
class Selecting {
  readonly data = BYTES;
  readonly selection = signal<HexSelection | null>(null);
}

describe('OxHexView', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxHexView);
    for (const [name, value] of Object.entries({ data: BYTES, bytesPerRow: 8, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }

  it('shows offsets, hex and ASCII side by side', () => {
    const host = render({ pt: { root: { 'data-x': 'y' } } }).nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe('Hex dump');
    expect(host.querySelector('.ox-hex-view-size')?.textContent).toBe('12 bytes');
    expect([...host.querySelectorAll('[role="rowheader"]')].map((e) => e.textContent?.trim())).toEqual(['00000000', '00000008']);
    expect([...host.querySelectorAll('.ox-hex-view-byte')].slice(0, 3).map((e) => e.textContent?.trim())).toEqual(['48', '65', '6C']);
    expect([...host.querySelectorAll('.ox-hex-view-ascii')].slice(1, 2).map((e) => e.textContent?.trim())).toEqual(['Hello..W']);
    expect(host.querySelector('.ox-hex-view-char-dot')?.textContent).toBe('.');
  });

  it('truncates a large input and says so', () => {
    const host = render({ limit: 8 }).nativeElement as HTMLElement;
    expect(host.querySelectorAll('.ox-hex-view-byte')).toHaveLength(8);
    expect(host.querySelector('.ox-hex-view-note')?.textContent).toBe('Showing the first 8 of 12 bytes.');
  });

  it('selects in both columns by click and Shift+click and says what is selected', () => {
    const fixture = TestBed.createComponent(Selecting);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelectorAll<HTMLElement>('.ox-hex-view-byte')[1].click();
    host.querySelectorAll<HTMLElement>('.ox-hex-view-char')[3].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.selection()).toEqual({ anchor: 1, cursor: 3 });
    expect(host.querySelectorAll('.ox-hex-view-byte.ox-hex-view-selected')).toHaveLength(3);
    expect(host.querySelectorAll('.ox-hex-view-char.ox-hex-view-selected')).toHaveLength(3);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('00000001–00000003 · 3 bytes selected');
    expect(host.querySelector('[aria-selected="true"]')?.getAttribute('aria-label')).toBeNull();
    expect(host.querySelector('.ox-hex-view-cursor')?.getAttribute('aria-label')).toBe('Offset 00000003: 6C, l');
  });

  it('moves with the arrow keys, extends with Shift and clears with Escape', () => {
    const fixture = TestBed.createComponent(Selecting);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const grid = host.querySelector<HTMLElement>('[role="grid"]')!;
    const key = (init: KeyboardEventInit) => grid.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    key({ key: 'ArrowRight' });
    key({ key: 'ArrowRight' });
    key({ key: 'ArrowDown', shiftKey: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.selection()).toEqual({ anchor: 2, cursor: 10 });
    expect(grid.getAttribute('aria-activedescendant')).toBe(host.querySelector('.ox-hex-view-cursor')?.id);
    key({ key: 'Escape' });
    fixture.detectChanges();
    expect(fixture.componentInstance.selection()).toBeNull();
    expect(host.querySelector('.ox-hex-view-hint')).not.toBeNull();
  });

  it('copies the selection as hex and reports it', async () => {
    const fixture = render({ selection: { anchor: 0, cursor: 2 } });
    const written: string[] = [];
    const reports: unknown[] = [];
    fixture.componentInstance.onCopy.subscribe((event) => reports.push(event));
    const original = navigator.clipboard.writeText.bind(navigator.clipboard);
    Object.defineProperty(navigator.clipboard, 'writeText', { value: (text: string) => (written.push(text), Promise.resolve()), configurable: true });
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.ox-hex-view-copy button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    Object.defineProperty(navigator.clipboard, 'writeText', { value: original, configurable: true });
    expect(written).toEqual(['48 65 6C']);
    expect(reports).toEqual([{ text: '48 65 6C', copied: true }]);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')?.textContent).toContain('Copied');
  });

  it('draws the byte and offset you give it and keeps the cells and the selection', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].slice(0, 5).map((e) => e.textContent)).toEqual(['H', 'e', 'l', 'l', 'o']);
    expect([...host.querySelectorAll('.off')].map((e) => e.textContent)).toEqual(['@0']);
    host.querySelector<HTMLElement>('.ox-hex-view-byte')!.click();
    fixture.detectChanges();
    expect(host.querySelector('.ox-hex-view-byte')?.classList.contains('ox-hex-view-selected')).toBe(true);
  });

  it('takes its words from the translation, also when it changes', () => {
    const fixture = render({ data: new Uint8Array() });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-hex-view-note')?.textContent).toBe('No bytes.');
    TestBed.inject(Optimus).setTranslation({ oxHexViewEmpty: 'Geen bytes.', aria: { oxHexViewLabel: 'Hexdump' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-hex-view-note')?.textContent).toBe('Geen bytes.');
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe('Hexdump');
  });
});
