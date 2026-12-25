import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { OX_DOC_TABS_IMPORTS, OxDocTabs } from './doc-tabs';

interface Doc {
  readonly id: string;
  readonly name: string;
  readonly dirty?: boolean;
  readonly closable?: boolean;
}

@Component({
  imports: [OX_DOC_TABS_IMPORTS],
  template: `
    <div [style.width.px]="width()" [style.display]="shrinking() ? 'flex' : 'block'">
      <p-tabs [style.min-width.px]="0" [value]="active()" (valueChange)="active.set($any($event))" scrollable [showNavigators]="false" [selectOnFocus]="true">
        <p-tablist cdkDropList cdkDropListOrientation="horizontal" oxDocTabs [oxReorderList]="ids()" (onReorder)="move($event)">
          @for (doc of docs(); track doc.id) {
            <p-tab cdkDrag oxDocTab [value]="doc.id" [oxDocTabDirty]="doc.dirty ?? false" [oxDocTabClosable]="doc.closable ?? true" [oxDocTabPanelId]="'panel'" (onClose)="closed.push(doc.id)">
              <span class="ox-doc-tab-label">{{ doc.name }}</span>
            </p-tab>
          }
        </p-tablist>
      </p-tabs>
    </div>
  `,
})
class Host {
  readonly docs = signal<readonly Doc[]>([
    { id: 'a', name: 'orders.sql', dirty: true },
    { id: 'b', name: 'users.sql' },
    { id: 'c', name: 'home', closable: false },
  ]);
  readonly active = signal('a');
  readonly width = signal(600);
  /** The strip is as wide as its tabs, as next to a button for a new one. */
  readonly shrinking = signal(false);
  readonly closed: string[] = [];
  readonly moves: ReorderMove[] = [];
  readonly tabs = viewChild.required(OxDocTabs);
  protected ids = () => this.docs().map((doc) => doc.id);
  protected move(move: ReorderMove): void {
    this.moves.push(move);
    this.docs.update((docs) => applyReorder(docs, move));
  }
}

async function settle(fixture: ReturnType<typeof TestBed.createComponent<Host>>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await settle(fixture);
  const tabs = (): HTMLElement[] => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('p-tab'));
  return { fixture, tabs, host: fixture.componentInstance };
}

function key(target: HTMLElement, init: KeyboardEventInit): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

describe('p-tablist[oxDocTabs] and p-tab[oxDocTab]', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('keeps Optimus tabs and adds the dot, the unsaved word and the close button', async () => {
    const { tabs } = await render();
    const [first, second] = tabs();
    expect(first.getAttribute('role')).toBe('tab');
    expect(first.classList).toContain('ox-doc-tab');
    expect(first.querySelector<HTMLElement>('.ox-doc-tab-dirty')?.hidden).toBe(false);
    expect(second.querySelector<HTMLElement>('.ox-doc-tab-dirty')?.hidden).toBe(true);
    expect(first.querySelector('.p-hidden-accessible')?.textContent).toBe('unsaved changes');
    const close = first.querySelector<HTMLElement>('.ox-doc-tab-close')!;
    expect(close.getAttribute('aria-hidden')).toBe('true');
    expect(close.getAttribute('tabindex')).toBe('-1');
    expect(close.title).toBe('Close orders.sql');
  });

  it('replaces aria-controls with the page panel', async () => {
    const { tabs } = await render();
    expect(tabs()[1].getAttribute('aria-controls')).toBe('panel');
  });

  it('asks to close by the button, a middle click and Delete, but not a pinned tab', async () => {
    const { tabs, host } = await render();
    const [a, b, c] = tabs();
    a.querySelector<HTMLElement>('.ox-doc-tab-close')!.click();
    b.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }));
    key(b, { key: 'Delete' });
    expect(host.closed).toEqual(['a', 'b', 'b']);
    key(c, { key: 'Delete' });
    c.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }));
    expect(host.closed.length).toBe(3);
    expect(c.querySelector<HTMLElement>('.ox-doc-tab-close')?.hidden).toBe(true);
    expect(c.getAttribute('aria-keyshortcuts')).toBeNull();
  });

  it('does not open the tab when its close button is pressed', async () => {
    const { tabs, host } = await render();
    tabs()[1].querySelector<HTMLElement>('.ox-doc-tab-close')!.click();
    expect(host.active()).toBe('a');
  });

  it('moves a tab with Ctrl+Shift+arrow, through oxReorderList, and keeps the focus on it', async () => {
    const { fixture, tabs, host } = await render();
    tabs()[0].focus();
    key(tabs()[0], { key: 'ArrowRight', code: 'ArrowRight', ctrlKey: true, shiftKey: true });
    await settle(fixture);
    expect(host.moves).toEqual([{ id: 'a', fromIndex: 0, toIndex: 1 }]);
    expect(tabs().map((t) => t.querySelector('.ox-doc-tab-label')?.textContent)).toEqual(['users.sql', 'orders.sql', 'home']);
    expect(document.activeElement).toBe(tabs()[1]);
    expect(host.active()).toBe('a');
    // The live region says it.
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(document.querySelector('[role="status"]')?.textContent).toContain('moved to place 2 of 3');
  });

  it('stops at the ends, and leaves a plain arrow to Optimus (focus moves, nothing is reordered)', async () => {
    const { fixture, tabs, host } = await render();
    tabs()[0].focus();
    key(tabs()[0], { key: 'ArrowLeft', code: 'ArrowLeft', ctrlKey: true, shiftKey: true });
    expect(host.moves.length).toBe(0);
    key(tabs()[0], { key: 'ArrowRight', code: 'ArrowRight' });
    await settle(fixture);
    expect(host.moves.length).toBe(0);
    expect(document.activeElement).toBe(tabs()[1]);
    expect(host.active()).toBe('b');
  });

  it('reports when the tabs are wider than the strip', async () => {
    const { fixture, host } = await render();
    expect(host.tabs().overflowing()).toBe(false);
    host.width.set(120);
    await settle(fixture);
    await vi.waitFor(() => expect(host.tabs().overflowing()).toBe(true), 5000);
  });

  it('no longer reports it when the tabs before the open one are closed', async () => {
    const { fixture, host } = await render();
    host.shrinking.set(true);
    host.active.set('c');
    host.width.set(200);
    await settle(fixture);
    await vi.waitFor(() => expect(host.tabs().overflowing()).toBe(true), 5000);
    host.docs.update((docs) => docs.slice(2));
    await settle(fixture);
    await vi.waitFor(() => expect(host.tabs().overflowing()).toBe(false), 2000);
  });
});
