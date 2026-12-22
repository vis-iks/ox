import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxInlineEdit, OxInlineEditEditor, type InlineEditType, type InlineEditValue } from './inline-edit';
import { inlineText, isInlineChange, parseInlineNumber } from './inline-edit-model';

describe('inline edit model', () => {
  it('reads a number, with a comma too, and says when it is not one', () => {
    expect([parseInlineNumber('12'), parseInlineNumber(' 1,5 '), parseInlineNumber(''), parseInlineNumber('abc'), parseInlineNumber('1e999')]).toEqual([12, 1.5, null, undefined, undefined]);
  });

  it('counts an empty text over nothing as no change', () => {
    expect([isInlineChange('a', 'a'), isInlineChange('', null), isInlineChange('', undefined), isInlineChange('', 'a'), isInlineChange(null, 3), isInlineChange(3, 3)]).toEqual([false, false, false, true, true, false]);
    expect([inlineText(null), inlineText(undefined), inlineText(0)]).toEqual(['', '', '0']);
  });
});

@Component({
  imports: [OxInlineEdit, OxInlineEditEditor],
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
    <div (keydown)="outer.push($event.key)" (click)="outer.push('click')">
      <ox-inline-edit
        [value]="value()"
        [type]="type()"
        [options]="options"
        ariaLabel="Price"
        [isolatePointer]="isolate()"
        [(editing)]="editing"
        (onCommit)="commits.push($event)"
        (onCancel)="cancels = cancels + 1"
        (onClose)="closes = closes + 1"
      >
        @if (custom()) {
          <ng-template oxInlineEditEditor let-commit="commit" let-cancel="cancel">
            <button type="button" class="pick" (click)="commit('picked')">pick</button>
            <button type="button" class="nope" (click)="cancel()">nope</button>
          </ng-template>
        }
      </ox-inline-edit>
    </div>
  `,
})
class Host {
  readonly value = signal<unknown>(5);
  readonly type = signal<InlineEditType>('number');
  readonly custom = signal(false);
  readonly isolate = signal(false);
  readonly editing = signal(false);
  readonly options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  readonly commits: InlineEditValue[] = [];
  readonly outer: string[] = [];
  cancels = 0;
  closes = 0;
}

describe('OxInlineEdit', () => {
  const setup = async (configure?: (host: Host) => void) => {
    const fixture = TestBed.createComponent(Host);
    configure?.(fixture.componentInstance);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const display = () => root.querySelector<HTMLElement>('.ox-inline-edit-display');
    const input = () => root.querySelector<HTMLInputElement>('input');
    const open = async () => {
      display()!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await fixture.whenStable();
    };
    const key = async (target: HTMLElement, name: string) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, root, display, input, open, key };
  };

  it('shows the value as a button with a name, and opens on double-click with the text selected', async () => {
    const { root, display, input, open } = await setup();
    expect(display()!.textContent!.trim()).toBe('5');
    expect(display()!.getAttribute('role')).toBe('button');
    expect(display()!.getAttribute('aria-label')).toBe('Price: 5. Press Enter to edit');
    expect(display()!.classList).toContain('ox-inline-edit-display-end');
    await open();
    expect(input()!.value).toBe('5');
    expect(document.activeElement).toBe(input());
    expect(root.querySelector('.ox-inline-edit-display')).toBeNull();
  });

  it('opens on F2', async () => {
    const { display, input, key } = await setup();
    await key(display()!, 'F2');
    expect(input()).not.toBeNull();
  });

  it('commits a number on Enter and keeps the key from the list around it', async () => {
    const { host, input, open, key } = await setup();
    await open();
    input()!.value = '7,5';
    input()!.dispatchEvent(new Event('input'));
    await key(input()!, 'Enter');
    expect(host.commits).toEqual([7.5]);
    expect(host.closes).toBe(1);
    expect(host.editing()).toBe(false);
    expect(host.outer).toEqual([]);
  });

  it('refuses a number that does not parse, then cancels on blur', async () => {
    const { fixture, host, root, input, open, key } = await setup();
    await open();
    input()!.value = 'abc';
    input()!.dispatchEvent(new Event('input'));
    await key(input()!, 'Enter');
    expect(host.commits).toEqual([]);
    expect(root.querySelector('[role="alert"]')!.textContent).toBe('Enter a number');
    expect(input()!.getAttribute('aria-invalid')).toBe('true');
    input()!.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(host.commits).toEqual([]);
    expect(host.cancels).toBe(1);
    expect(root.querySelector('input')).toBeNull();
  });

  it('commits on blur and cancels on Escape; an unchanged value is a cancel', async () => {
    const { fixture, host, input, open, key } = await setup();
    await open();
    input()!.value = '9';
    input()!.dispatchEvent(new Event('input'));
    input()!.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(host.commits).toEqual([9]);
    host.value.set(9);
    await open();
    await key(input()!, 'Escape');
    expect(host.cancels).toBe(1);
    await open();
    await key(input()!, 'Enter');
    expect(host.commits).toEqual([9]);
    expect(host.cancels).toBe(2);
    expect(host.closes).toBe(3);
  });

  it('clears a number to null', async () => {
    const { host, input, open, key } = await setup();
    await open();
    input()!.value = '';
    input()!.dispatchEvent(new Event('input'));
    await key(input()!, 'Enter');
    expect(host.commits).toEqual([null]);
  });

  it('edits a choice, committing on change and cancelling on blur', async () => {
    const { fixture, host, root, open } = await setup((host) => {
      host.type.set('select');
      host.value.set('a');
    });
    await open();
    const select = root.querySelector('select')!;
    expect(select.value).toBe('a');
    select.value = 'b';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(host.commits).toEqual(['b']);
    await open();
    root.querySelector('select')!.dispatchEvent(new FocusEvent('blur'));
    await fixture.whenStable();
    expect(host.cancels).toBe(1);
  });

  it('can be opened from outside and isolates the pointer on request', async () => {
    const { fixture, host, root, input } = await setup((host) => host.isolate.set(true));
    host.editing.set(true);
    await fixture.whenStable();
    expect(input()).not.toBeNull();
    input()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(host.outer).toEqual([]);
    expect(root.querySelector('.ox-inline-edit-pencil')).toBeNull();
  });

  it('lets a slot build the editor, which focuses its first control and cancels on Escape', async () => {
    const { fixture, host, root, open, key } = await setup((host) => host.custom.set(true));
    await open();
    const pick = root.querySelector<HTMLElement>('.pick')!;
    expect(document.activeElement).toBe(pick);
    await key(pick, 'Escape');
    expect(host.cancels).toBe(1);
    expect(host.outer).toEqual([]);
    await open();
    root.querySelector<HTMLElement>('.pick')!.click();
    await fixture.whenStable();
    expect(host.commits).toEqual(['picked']);
  });
});
