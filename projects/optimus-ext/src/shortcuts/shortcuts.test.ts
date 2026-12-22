import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxShortcuts, OxShortcutsList, OxShortcutsRow, OxShortcutsTrigger } from './shortcuts';
import { isLongList, shortcutKeyLabel, shortcutSections, shortcutText, type Shortcut } from './shortcuts-model';

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['v'], label: 'Select', group: 'Tools' },
  { keys: ['b'], label: 'Brush', group: 'Tools' },
  { keys: ['Mod', 'Z'], label: 'Undo', group: 'Edit' },
];

describe('shortcuts model', () => {
  it('groups consecutive shortcuts and searches name, group and keys', () => {
    expect(shortcutSections(SHORTCUTS).map((section) => [section.title, section.rows.length])).toEqual([['Tools', 2], ['Edit', 1]]);
    expect(shortcutSections(SHORTCUTS, 'brush').flatMap((section) => section.rows.map((row) => row.label))).toEqual(['Brush']);
    expect(shortcutSections(SHORTCUTS, 'edit').map((section) => section.title)).toEqual(['Edit']);
    expect(shortcutSections(SHORTCUTS, 'ctrl+z').length + shortcutSections(SHORTCUTS, '⌘z').length).toBe(1);
    expect(shortcutSections(SHORTCUTS, 'nothing')).toEqual([]);
  });

  it('spells keys and long lists', () => {
    expect(shortcutKeyLabel('Enter')).toBe('↵');
    expect(shortcutKeyLabel('x')).toBe('x');
    expect(shortcutText(['Shift', 'G'])).toMatch(/^(Shift\+G|⇧G)$/);
    expect(isLongList(new Array(12))).toBe(false);
    expect(isLongList(new Array(13))).toBe(true);
  });
});

@Component({
  imports: [OxShortcuts],
  template: `<input id="field" /><ox-shortcuts [shortcuts]="shortcuts" [common]="common" [actions]="actions" [keyboard]="keyboard()" (onAction)="picked.push($event)" />`,
})
class Host {
  readonly shortcuts: readonly Shortcut[] = SHORTCUTS;
  readonly common: readonly Shortcut[] = [{ keys: ['Esc'], label: 'Close', group: 'Everywhere' }];
  readonly keyboard = signal(true);
  actions: readonly { id: string; label: string; icon?: string }[] = [];
  readonly picked: string[] = [];
}

const press = (target: EventTarget, init: KeyboardEventInit = {}): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true, ...init }));
};

describe('OxShortcuts', () => {
  const setup = async (actions: Host['actions'] = []) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.actions = actions;
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const panel = (): HTMLElement | null => document.querySelector('.ox-shortcuts-panel');
    const opened = async (): Promise<HTMLElement | null> => {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 50));
      return panel();
    };
    return { fixture, panel, opened, root: fixture.nativeElement as HTMLElement };
  };

  it('is a button named after the keys, and ? opens the panel with the groups and the common keys', async () => {
    const { root, opened } = await setup();
    expect(root.querySelector('button')?.getAttribute('aria-label')).toBe('Keyboard shortcuts');
    press(document.body);
    const panel = await opened();
    expect(panel).not.toBeNull();
    expect([...panel!.querySelectorAll('.ox-shortcuts-group')].map((group) => group.textContent)).toEqual(['Tools', 'Edit', 'Everywhere']);
    expect(panel!.querySelectorAll('kbd').length).toBe(5);
    press(document.body);
    // The panel leaves with an animation.
    await vi.waitFor(() => expect(document.querySelector('.ox-shortcuts-panel')).toBeNull());
  });

  it('ignores ? while typing, under a modifier, under a dialog and when turned off', async () => {
    const { fixture, root, opened } = await setup();
    press(root.querySelector('input')!);
    expect(await opened()).toBeNull();
    press(document.body, { ctrlKey: true });
    expect(await opened()).toBeNull();
    const mask = document.createElement('div');
    mask.className = 'p-dialog-mask';
    document.body.append(mask);
    press(document.body);
    expect(await opened()).toBeNull();
    mask.remove();
    fixture.componentInstance.keyboard.set(false);
    await fixture.whenStable();
    press(document.body);
    expect(await opened()).toBeNull();
  });

  it('is a help button when it has actions, and reports the one picked', async () => {
    const { fixture, root, opened } = await setup([{ id: 'tour', label: 'Take the tour', icon: 'pi-compass' }]);
    expect(root.querySelector('button')?.getAttribute('aria-label')).toBe('Help');
    root.querySelector('button')!.click();
    const panel = await opened();
    const action = panel!.querySelector<HTMLElement>('.ox-shortcuts-actions button')!;
    expect(action.textContent).toContain('Take the tour');
    action.click();
    expect(fixture.componentInstance.picked).toEqual(['tour']);
  });
});

@Component({
  imports: [OxShortcutsList, OxShortcutsRow],
  template: `<ox-shortcuts-list [shortcuts]="shortcuts"><ng-template oxShortcutsRow let-shortcut><dt>{{ shortcut.keys.join('') }}</dt><dd class="mine">{{ shortcut.label }}</dd></ng-template></ox-shortcuts-list>`,
})
class ListHost {
  readonly shortcuts: readonly Shortcut[] = Array.from({ length: 14 }, (_, index) => ({ keys: [String.fromCharCode(97 + index)], label: `Thing ${index}`, group: index < 7 ? 'First' : 'Second' }));
}

describe('OxShortcutsList', () => {
  it('searches a long list, empties with Escape, and draws rows from the slot', async () => {
    const fixture = TestBed.createComponent(ListHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.mine')).toHaveLength(14);
    const field = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    field.value = 'thing 3';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect([...root.querySelectorAll('.mine')].map((row) => row.textContent)).toEqual(['Thing 3']);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelectorAll('.mine')).toHaveLength(14);
    field.value = 'zzz';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(root.querySelector('.ox-shortcuts-empty')?.textContent).toBe('No shortcut matches.');
  });
});

@Component({
  imports: [OxShortcuts, OxShortcutsTrigger],
  template: `<ox-shortcuts [shortcuts]="shortcuts"><ng-template oxShortcutsTrigger let-view><button id="mine" type="button" (click)="view.toggle()">{{ view.label }}</button></ng-template></ox-shortcuts>`,
})
class TriggerHost {
  readonly shortcuts: readonly Shortcut[] = SHORTCUTS;
}

describe('OxShortcuts trigger slot', () => {
  it('draws the button itself', async () => {
    const fixture = TestBed.createComponent(TriggerHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#mine')!;
    expect(button.textContent).toBe('Keyboard shortcuts');
    button.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.querySelector('.ox-shortcuts-panel')).not.toBeNull();
  });
});
