import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MenuItem } from '@openng/optimus-ui/api';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_CONTEXT_MENU_IMPORTS, OxContextMenuTrigger, type OxContextMenuTarget } from './context-menu-trigger';

@Component({
  imports: [OX_CONTEXT_MENU_IMPORTS],
  template: `
    <p-contextmenu #menu [model]="items" appendTo="body" />
    <div class="row" style="height: 30px" tabindex="0" [oxContextMenuTrigger]="menu" [oxContextMenuTriggerDisabled]="disabled()"></div>
  `,
})
class Host {
  readonly items: MenuItem[] = [{ label: 'Open' }, { label: 'Delete' }];
  readonly disabled = signal(false);
}

@Component({
  imports: [OxContextMenuTrigger],
  template: `<div class="row" style="height: 30px" tabindex="0" [oxContextMenuTrigger]="target"></div>`,
})
class FakeHost {
  readonly calls: MouseEvent[] = [];
  result: boolean | void = undefined;
  readonly target: OxContextMenuTarget = {
    show: (event) => {
      this.calls.push(event);
      return this.result;
    },
  };
}

function key(row: HTMLElement, init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  row.dispatchEvent(event);
  return event;
}

describe('[oxContextMenuTrigger]', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => document.querySelectorAll('.p-contextmenu').forEach((el) => el.remove()));

  function renderReal() {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    return { fixture, row: (fixture.nativeElement as HTMLElement).querySelector('.row') as HTMLElement };
  }

  function renderFake() {
    const fixture = TestBed.createComponent(FakeHost);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    return { fixture, row: (fixture.nativeElement as HTMLElement).querySelector('.row') as HTMLElement };
  }

  it('opens the menu on a right click', () => {
    const { fixture, row } = renderReal();
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 40 }));
    fixture.detectChanges();
    expect(document.querySelector('.p-contextmenu')).not.toBeNull();
    expect(row.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('opens from Shift+F10 and from the Menu key, at the element, and swallows the key', () => {
    for (const init of [{ key: 'F10', shiftKey: true }, { key: 'ContextMenu' }]) {
      const { fixture, row } = renderFake();
      const event = key(row, init);
      expect(event.defaultPrevented).toBe(true);
      const call = fixture.componentInstance.calls[0];
      const rect = row.getBoundingClientRect();
      expect(Math.round(call.pageX - window.scrollX - rect.left)).toBe(8);
      expect(Math.round(call.pageY - window.scrollY - rect.top)).toBe(24);
      fixture.destroy();
    }
  });

  it('opens a real menu from the keyboard and moves focus into it', async () => {
    const { fixture, row } = renderReal();
    row.focus();
    key(row, { key: 'F10', shiftKey: true });
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();
    const menu = document.querySelector('.p-contextmenu') as HTMLElement;
    expect(menu).not.toBeNull();
    expect(menu.contains(document.activeElement)).toBe(true);
  });

  it('ignores other keys', () => {
    const { fixture, row } = renderFake();
    expect(key(row, { key: 'F10' }).defaultPrevented).toBe(false);
    expect(key(row, { key: 'a', shiftKey: true }).defaultPrevented).toBe(false);
    expect(fixture.componentInstance.calls.length).toBe(0);
  });

  it('leaves the browser alone when disabled or when the target did not open', () => {
    const { fixture, row } = renderReal();
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(row.getAttribute('aria-haspopup')).toBeNull();
    expect(key(row, { key: 'ContextMenu' }).defaultPrevented).toBe(false);
    const click = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    row.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);

    const fake = renderFake();
    fake.fixture.componentInstance.result = false;
    expect(key(fake.row, { key: 'ContextMenu' }).defaultPrevented).toBe(false);
  });
});
