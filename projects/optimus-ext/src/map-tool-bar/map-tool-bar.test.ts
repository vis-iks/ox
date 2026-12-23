import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMapToolBar, OxMapToolBarHint, OxMapToolBarTitle } from './map-tool-bar';
import { type MapToolBarKeyState, toolBarKeyAction } from './map-tool-bar-model';

const key = (init: KeyboardEventInit & { key: string }, target?: EventTarget): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  if (target) Object.defineProperty(event, 'target', { value: target });
  return event;
};
const STATE: MapToolBarKeyState = { cancelable: false, history: true, canUndo: true, canRedo: true };

describe('map tool bar keys', () => {
  it('reads Esc as done, or as cancel while something is drawn, and Enter as done only then', () => {
    expect(toolBarKeyAction(key({ key: 'Escape' }), STATE)).toBe('done');
    expect(toolBarKeyAction(key({ key: 'Escape' }), { ...STATE, cancelable: true })).toBe('cancel');
    expect(toolBarKeyAction(key({ key: 'Enter' }), STATE)).toBeNull();
    expect(toolBarKeyAction(key({ key: 'Enter' }), { ...STATE, cancelable: true })).toBe('done');
  });

  it('reads Ctrl or Cmd+Z as undo and with Shift, or Ctrl+Y, as redo, when they would do something', () => {
    expect(toolBarKeyAction(key({ key: 'z', ctrlKey: true }), STATE)).toBe('undo');
    expect(toolBarKeyAction(key({ key: 'Z', metaKey: true }), STATE)).toBe('undo');
    expect(toolBarKeyAction(key({ key: 'z', ctrlKey: true, shiftKey: true }), STATE)).toBe('redo');
    expect(toolBarKeyAction(key({ key: 'y', ctrlKey: true }), STATE)).toBe('redo');
    expect(toolBarKeyAction(key({ key: 'z', ctrlKey: true }), { ...STATE, canUndo: false })).toBeNull();
    expect(toolBarKeyAction(key({ key: 'z', ctrlKey: true }), { ...STATE, history: false })).toBeNull();
  });

  it('leaves typing, modifiers, handled keys, buttons and dialogs alone', () => {
    const field = document.createElement('input');
    const button = document.createElement('button');
    expect(toolBarKeyAction(key({ key: 'Escape' }, field), STATE)).toBeNull();
    expect(toolBarKeyAction(key({ key: 'z', ctrlKey: true }, field), STATE)).toBeNull();
    expect(toolBarKeyAction(key({ key: 'Escape', shiftKey: true }), STATE)).toBeNull();
    expect(toolBarKeyAction(key({ key: 'Enter' }, button), { ...STATE, cancelable: true })).toBeNull();
    const handled = key({ key: 'Escape' });
    handled.preventDefault();
    expect(toolBarKeyAction(handled, STATE)).toBeNull();
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.appendChild(dialog);
    expect(toolBarKeyAction(key({ key: 'Escape' }), STATE)).toBeNull();
    dialog.remove();
  });
});

@Component({
  imports: [OxMapToolBar, OxMapToolBarTitle, OxMapToolBarHint],
  template: `
    <ox-map-tool-bar [title]="name" icon="pi-ruler" [hint]="hint()" [cancelable]="drawing()" [history]="true" [canUndo]="canUndo()" [keys]="keys()" (onDone)="log.push('done')" (onCancel)="log.push('cancel')" (onUndo)="log.push('undo')" (onRedo)="log.push('redo')">
      <span class="option">{{ option }}</span>
      @if (own()) {
        <ng-template oxMapToolBarTitle let-t><u class="own-title">{{ t.title }}</u></ng-template>
        <ng-template oxMapToolBarHint let-text><i class="own-hint">{{ text }}</i></ng-template>
      }
    </ox-map-tool-bar>
  `,
})
class Host {
  readonly name = 'Measure';
  readonly option = 'snap';
  readonly hint = signal<string | null>('Click to add a point');
  readonly drawing = signal(false);
  readonly canUndo = signal(false);
  readonly keys = signal(true);
  readonly own = signal(false);
  readonly log: string[] = [];
}

describe('map tool bar', () => {
  const start = () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const button = (action: string) => root.querySelector<HTMLButtonElement>(`[data-action="${action}"] button, button[data-action="${action}"]`);
    return { fixture, host: fixture.componentInstance, root, button };
  };

  it('names the tool, shows its options and hint in a polite live region, and reports Done', async () => {
    const { fixture, host, root, button } = start();
    await vi.waitFor(() => expect(button('done')).toBeTruthy());
    expect(root.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('Measure');
    expect(root.querySelector('.ox-map-tool-bar-options')?.textContent).toBe('snap');
    expect(root.querySelector('.ox-map-tool-bar-hint')?.getAttribute('aria-live')).toBe('polite');
    expect(root.querySelector('.ox-map-tool-bar-hint')?.textContent?.trim()).toBe('Click to add a point');
    expect(root.querySelector('.ox-map-tool-bar-heading')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Measure Click to add a point');
    expect(button('cancel')).toBeNull();
    button('done')?.click();
    expect(host.log).toEqual(['done']);
    host.hint.set(null);
    await vi.waitFor(() => expect(root.querySelector('.ox-map-tool-bar-hint')).toBeNull());
    fixture.destroy();
  });

  it('enables undo only when there is something to undo, and shows Cancel while drawing', async () => {
    const { host, button } = start();
    await vi.waitFor(() => expect(button('undo')).toBeTruthy());
    expect(button('undo')?.disabled).toBe(true);
    host.canUndo.set(true);
    host.drawing.set(true);
    await vi.waitFor(() => expect(button('undo')?.disabled).toBe(false));
    button('undo')?.click();
    button('cancel')?.click();
    expect(host.log).toEqual(['undo', 'cancel']);
  });

  it('answers the keys on the page, and not when asked not to', async () => {
    const { fixture, host, button } = start();
    await vi.waitFor(() => expect(button('done')).toBeTruthy());
    document.body.dispatchEvent(key({ key: 'Escape' }));
    host.drawing.set(true);
    host.canUndo.set(true);
    await vi.waitFor(() => expect(button('cancel')).toBeTruthy());
    document.body.dispatchEvent(key({ key: 'Escape' }));
    document.body.dispatchEvent(key({ key: 'Enter' }));
    document.body.dispatchEvent(key({ key: 'z', ctrlKey: true }));
    expect(host.log).toEqual(['done', 'cancel', 'done', 'undo']);
    host.keys.set(false);
    await fixture.whenStable();
    document.body.dispatchEvent(key({ key: 'Escape' }));
    expect(host.log).toHaveLength(4);
  });

  it('draws the title and the hint the page gives', async () => {
    const { host, root } = start();
    host.own.set(true);
    await vi.waitFor(() => expect(root.querySelector('.own-title')?.textContent).toBe('Measure'));
    expect(root.querySelector('.own-hint')?.textContent).toBe('Click to add a point');
  });
});
