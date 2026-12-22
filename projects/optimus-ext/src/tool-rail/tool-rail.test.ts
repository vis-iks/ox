import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxToolRail } from './tool-rail';
import { type OxToolRailItem, toolForKey, toolRailGroups, toolRailKeyTarget, toolRailName } from './tool-rail-model';

const TOOLS: readonly OxToolRailItem[] = [
  { id: 'select', icon: 'pi pi-arrow-up-left', label: 'Select', shortcut: 'V', group: 'pick' },
  { id: 'hand', icon: 'pi pi-arrows-alt', label: 'Hand', shortcut: 'H', group: 'pick' },
  { id: 'pin', icon: 'pi pi-map-marker', label: 'Pin', shortcut: 'P', group: 'draw' },
  { id: 'line', icon: 'pi pi-share-alt', label: 'Line', group: 'draw', disabled: true },
];

describe('tool rail model', () => {
  it('splits the tools into groups and names them with their key', () => {
    expect(toolRailGroups(TOOLS).map((group) => group.map((tool) => tool.id))).toEqual([['select', 'hand'], ['pin', 'line']]);
    expect(toolRailName(TOOLS[0])).toBe('Select (V)');
    expect(toolRailName(TOOLS[3])).toBe('Line');
  });

  it('finds the tool of a key, not while typing, with a modifier or for a disabled tool', () => {
    const press = (init: KeyboardEventInit, target?: HTMLElement) => {
      const event = new KeyboardEvent('keydown', init);
      if (target) Object.defineProperty(event, 'target', { value: target });
      return toolForKey(TOOLS, event)?.id ?? null;
    };
    expect(press({ key: 'v' })).toBe('select');
    expect(press({ key: 'H' })).toBe('hand');
    expect(press({ key: 'v', ctrlKey: true })).toBeNull();
    expect(press({ key: 'v', shiftKey: true })).toBeNull();
    expect(press({ key: 'v' }, document.createElement('input'))).toBeNull();
    expect(press({ key: 'x' })).toBeNull();
    expect(toolForKey([{ shortcut: 'L', disabled: true }], new KeyboardEvent('keydown', { key: 'l' }))).toBeNull();
  });

  it('walks by the arrows of the direction, wrapping, and by Home and End', () => {
    expect(toolRailKeyTarget('ArrowDown', 'vertical', 2, 3)).toBe(0);
    expect(toolRailKeyTarget('ArrowUp', 'vertical', 0, 3)).toBe(2);
    expect(toolRailKeyTarget('ArrowRight', 'vertical', 0, 3)).toBeNull();
    expect(toolRailKeyTarget('ArrowRight', 'horizontal', 0, 3)).toBe(1);
    expect(toolRailKeyTarget('End', 'horizontal', 0, 3)).toBe(2);
    expect(toolRailKeyTarget('Home', 'vertical', 2, 3)).toBe(0);
    expect(toolRailKeyTarget('ArrowDown', 'vertical', -1, 3)).toBe(0);
  });
});

@Component({
  imports: [OxToolRail],
  template: `<ox-tool-rail [tools]="tools" [(active)]="active" [orientation]="orientation()" ariaLabel="Tools" />`,
})
class Host {
  readonly tools = TOOLS;
  readonly active = signal<string | null>('hand');
  readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
}

describe('OxToolRail', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const button = (id: string) => root.querySelector<HTMLButtonElement>(`button[data-tool="${id}"]`)!;
    return { fixture, host: fixture.componentInstance, root, button };
  };

  it('is a toolbar of named buttons with the active one pressed and groups divided', async () => {
    const { root, button } = await setup();
    const bar = root.querySelector('ox-tool-rail')!;
    expect(bar.getAttribute('role')).toBe('toolbar');
    expect(bar.getAttribute('aria-label')).toBe('Tools');
    expect(bar.getAttribute('aria-orientation')).toBe('vertical');
    expect(button('select').getAttribute('aria-label')).toBe('Select (V)');
    expect(button('hand').getAttribute('aria-pressed')).toBe('true');
    expect(button('select').getAttribute('aria-pressed')).toBe('false');
    expect(button('line').disabled).toBe(true);
    expect(root.querySelectorAll('[role="separator"]')).toHaveLength(1);
  });

  it('picks a tool by a press, two-way', async () => {
    const { fixture, host, button } = await setup();
    button('pin').click();
    await fixture.whenStable();
    expect(host.active()).toBe('pin');
    expect(button('pin').getAttribute('aria-pressed')).toBe('true');
  });

  it('is one tab stop, the active tool, and the arrows move focus without picking', async () => {
    const { fixture, host, root, button } = await setup();
    expect(root.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
    expect(button('hand').tabIndex).toBe(0);
    button('hand').focus();
    button('hand').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(button('pin'));
    expect(button('pin').tabIndex).toBe(0);
    expect(button('hand').tabIndex).toBe(-1);
    expect(host.active()).toBe('hand');
    button('pin').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(button('select'));
  });

  it('uses the other arrows when horizontal', async () => {
    const { fixture, host, button } = await setup();
    host.orientation.set('horizontal');
    await fixture.whenStable();
    button('select').focus();
    button('select').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(button('hand'));
  });
});
