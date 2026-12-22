import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { ACTION_BAR_TRANSLATION_KEYS, OxActionBar, type ActionBarActionEvent, type OxAction } from './action-bar';

const ACTIONS: OxAction[] = [
  { id: 'new', label: 'New', icon: 'pi pi-plus', filled: true, group: 'a' },
  { id: 'edit', label: 'Edit', icon: 'pi pi-pencil', group: 'b' },
  { id: 'export', label: 'Export', icon: 'pi pi-download', group: 'b' },
  { id: 'delete', label: 'Delete', icon: 'pi pi-trash', severity: 'danger', group: 'c', disabled: true, disabledReason: 'Needs a selection' },
];

@Component({
  imports: [OxActionBar],
  template: `<div [style.width.px]="width()"><ox-action-bar [actions]="actions()" ariaLabel="Ticket actions" (onAction)="events.push($event)" /></div>`,
})
class Host {
  readonly actions = signal<OxAction[]>(ACTIONS);
  readonly width = signal(800);
  readonly events: ActionBarActionEvent[] = [];
}

function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const bar = el.querySelector('ox-action-bar') as HTMLElement;
  const shown = () =>
    Array.from(bar.querySelectorAll(':scope > [data-id]'))
      .filter((item) => !item.closest('.ox-action-bar-measure'))
      .map((item) => (item as HTMLElement).dataset['id']);
  return { fixture, el, bar, shown };
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
async function settle(fixture: { detectChanges(): void }): Promise<void> {
  for (let i = 0; i < 6; i++) {
    await frame();
    fixture.detectChanges();
  }
}

describe('OxActionBar', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => document.body.querySelectorAll('.p-menu, ox-action-bar').forEach((node) => node.remove()));

  it('is a toolbar with a name, the actions, and dividers between groups', async () => {
    const { fixture, bar, shown } = render();
    await settle(fixture);
    expect(bar.getAttribute('role')).toBe('toolbar');
    expect(bar.getAttribute('aria-label')).toBe('Ticket actions');
    expect(shown()).toEqual(['new', 'edit', 'export', 'delete']);
    expect(bar.querySelectorAll(':scope > .ox-action-bar-divider').length).toBe(2);
    expect(bar.querySelector(':scope > [data-id="__more"]')).toBeNull();
  });

  it('emits the action that was pressed', async () => {
    const { fixture, bar } = render();
    await settle(fixture);
    (bar.querySelector(':scope > [data-id="edit"] button') as HTMLElement).click();
    expect(fixture.componentInstance.events.map((event) => event.id)).toEqual(['edit']);
  });

  it('keeps a disabled action focusable, with its reason as its name, and does not emit it', async () => {
    const { fixture, bar } = render();
    await settle(fixture);
    const disabled = bar.querySelector(':scope > [data-id="delete"]') as HTMLElement;
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    expect(disabled.getAttribute('aria-label')).toBe('Delete - Needs a selection');
    disabled.click();
    expect(fixture.componentInstance.events).toEqual([]);
  });

  it('has one tab stop; the arrow keys, Home and End move between the buttons', async () => {
    const { fixture, bar } = render();
    await settle(fixture);
    const stops = () =>
      Array.from(bar.querySelectorAll<HTMLElement>(':scope > [data-id]'))
        .filter((item) => !item.closest('.ox-action-bar-measure'))
        .filter((item) => (item.matches('[role="button"]') ? item : item.querySelector('button'))?.getAttribute('tabindex') !== '-1');
    expect(stops().map((item) => item.dataset['id'])).toEqual(['new']);
    const key = (name: string) => {
      bar.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
      fixture.detectChanges();
    };
    (bar.querySelector('[data-id="new"] button') as HTMLElement).focus();
    key('ArrowRight');
    expect((document.activeElement as HTMLElement).closest('[data-id]')?.getAttribute('data-id')).toBe('edit');
    key('End');
    expect((document.activeElement as HTMLElement).closest('[data-id]')?.getAttribute('data-id')).toBe('delete');
    key('ArrowRight');
    expect((document.activeElement as HTMLElement).closest('[data-id]')?.getAttribute('data-id')).toBe('new');
    key('Home');
    expect((document.activeElement as HTMLElement).closest('[data-id]')?.getAttribute('data-id')).toBe('new');
    // the last one focused is the tab stop
    (bar.querySelector('[data-id="export"] button') as HTMLElement).focus();
    fixture.detectChanges();
    expect(stops().map((item) => item.dataset['id'])).toEqual(['export']);
  });

  it('moves the actions that do not fit, from the end, into a More actions menu', async () => {
    const { fixture, bar, shown } = render();
    fixture.componentInstance.width.set(210);
    fixture.detectChanges();
    await settle(fixture);
    const ids = shown();
    expect(ids.at(-1)).toBe('__more');
    expect(ids.length).toBeLessThan(5);
    const more = bar.querySelector('[data-id="__more"] button') as HTMLElement;
    expect(more.getAttribute('aria-label')).toBe('More actions');
    more.click();
    fixture.detectChanges();
    const labels = Array.from(document.querySelectorAll('.p-menu .p-menu-item-label')).map((node) => node.textContent?.trim());
    expect(labels).toContain('Delete');
    expect(labels).not.toContain('New');
    (Array.from(document.querySelectorAll('.p-menu .p-menu-item-label')).find((node) => node.textContent?.trim() === 'Export') as HTMLElement | undefined)?.click();
    expect(fixture.componentInstance.events.map((event) => event.id)).toContain('export');
  });

  it('brings the actions back when the bar is wide again', async () => {
    const { fixture, shown } = render();
    fixture.componentInstance.width.set(210);
    fixture.detectChanges();
    await settle(fixture);
    expect(shown()).toContain('__more');
    fixture.componentInstance.width.set(800);
    fixture.detectChanges();
    await settle(fixture);
    expect(shown()).toEqual(['new', 'edit', 'export', 'delete']);
  });

  it("takes its texts from Optimus's translation, and follows a change", async () => {
    const { fixture, el } = render();
    fixture.componentInstance.width.set(120);
    fixture.detectChanges();
    await settle(fixture);
    TestBed.inject(Optimus).setTranslation({ aria: { [ACTION_BAR_TRANSLATION_KEYS.more]: 'Meer acties' } } as never);
    fixture.detectChanges();
    expect((el.querySelector('[data-id="__more"] button') as HTMLElement).getAttribute('aria-label')).toBe('Meer acties');
  });
});
