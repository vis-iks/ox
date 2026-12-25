import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSavedViews, type SavedView, type SavedViewRename } from './saved-views';

interface State {
  readonly q: string;
}

const VIEWS: readonly SavedView<State>[] = [
  { id: 'all', name: 'All', state: { q: '' }, builtIn: true },
  { id: 'mine', name: 'Mine', state: { q: 'me' } },
];

@Component({
  imports: [OxSavedViews],
  template: `
    <ox-saved-views
      [views]="views()"
      [activeId]="activeId()"
      [modified]="modified()"
      (onSelect)="log.push('select ' + $event.id)"
      (onSave)="log.push('save ' + $event)"
      (onRename)="renamed.push($event)"
      (onDelete)="log.push('delete ' + $event)"
      (onRestore)="log.push('restore')"
    />
  `,
})
class Host {
  readonly views = signal(VIEWS);
  readonly activeId = signal<string | null>('mine');
  readonly modified = signal(false);
  readonly log: string[] = [];
  readonly renamed: SavedViewRename[] = [];
}

function render() {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

async function open(fixture: ReturnType<typeof render>['fixture'], host: HTMLElement) {
  (host.querySelector('button') as HTMLButtonElement).click();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return document.body.querySelector('.ox-saved-views-panel') as HTMLElement;
}

describe('OxSavedViews', () => {
  it('names the active view on its button, and flags a modified one', () => {
    const { fixture, host } = render();
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('Mine');
    expect(button.getAttribute('aria-label')).toBe('Saved views, current: Mine');
    expect([button.getAttribute('aria-haspopup'), button.getAttribute('aria-expanded')]).toEqual(['dialog', 'false']);
    fixture.componentInstance.activeId.set(null);
    fixture.componentInstance.modified.set(true);
    fixture.detectChanges();
    expect(button.textContent).toContain('Unsaved view');
    expect(button.textContent).toContain('modified');
  });

  it('lists the views, picks one and gives built-in views no rename or delete', async () => {
    const { fixture, host } = render();
    const panel = await open(fixture, host);
    const items = panel.querySelectorAll('.ox-saved-views-item');
    expect(items).toHaveLength(2);
    expect(items[1].classList).toContain('ox-saved-views-item-active');
    expect(items[0].querySelector('.ox-saved-views-builtin')?.textContent).toBe('default');
    expect(items[0].querySelectorAll('p-button')).toHaveLength(0);
    expect(items[1].querySelector('button[aria-label="Rename Mine"]')).not.toBeNull();
    (items[0].querySelector('.ox-saved-views-pick') as HTMLButtonElement).click();
    expect(fixture.componentInstance.log).toEqual(['select all']);
  });

  it('deletes and renames your own view', async () => {
    const { fixture, host } = render();
    const panel = await open(fixture, host);
    const item = panel.querySelectorAll('.ox-saved-views-item')[1];
    (item.querySelector('button[aria-label="Rename Mine"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const field = panel.querySelector('input[aria-label="New name"]') as HTMLInputElement;
    field.value = '  Team  ';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fixture.componentInstance.renamed).toEqual([{ id: 'mine', name: 'Team' }]);
    fixture.detectChanges();
    (panel.querySelector('button[aria-label="Delete Mine"]') as HTMLButtonElement).click();
    expect(fixture.componentInstance.log).toEqual(['delete mine']);
  });

  it('saves the current state under a new name, refusing an empty or duplicate one', async () => {
    const { fixture, host } = render();
    const panel = await open(fixture, host);
    const field = panel.querySelector('.ox-saved-views-save input') as HTMLInputElement;
    const save = panel.querySelector('.ox-saved-views-save button[type="submit"]') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    field.value = 'mine';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(save.disabled).toBe(true);
    expect(panel.querySelector('.ox-saved-views-hint')?.textContent).toBe('A view with this name exists.');
    field.value = ' Weekly ';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(save.disabled).toBe(false);
    panel.querySelector('.ox-saved-views-save')?.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(fixture.componentInstance.log).toEqual(['save Weekly']);
  });

  it('has a small button for a toolbar', () => {
    const fixture = TestBed.createComponent(OxSavedViews);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.classList).not.toContain('p-button-sm');
    fixture.componentRef.setInput('size', 'small');
    fixture.detectChanges();
    expect(button.classList).toContain('p-button-sm');
  });

  it('asks to restore the default view', async () => {
    const { fixture, host } = render();
    const panel = await open(fixture, host);
    const restore = Array.from(panel.querySelectorAll('button')).find((button) => button.textContent?.includes('Restore default view')) as HTMLButtonElement;
    restore.click();
    expect(fixture.componentInstance.log).toEqual(['restore']);
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({ oxSavedViewsNone: 'Niet-opgeslagen weergave' } as never);
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.activeId.set(null);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button')?.textContent).toContain('Niet-opgeslagen weergave');
  });
});
