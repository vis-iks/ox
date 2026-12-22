import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxDockHandle, OxDockSplitter } from './dock-splitter';
import { type DockSplitterChange, type DockSplitterState, dragChange, keyChange } from './dock-splitter-model';

const STATE: DockSplitterState = { axis: 'x', grow: 'end', size: 260, min: 200, max: 400, collapsible: true };

describe('dock splitter model', () => {
  it('moves a drag by the pointer, the right way round for grow, kept in bounds', () => {
    expect(dragChange(STATE, 260, 40)).toEqual({ size: 300, collapsed: false });
    expect(dragChange({ ...STATE, grow: 'start' }, 260, 40)).toEqual({ size: 220, collapsed: false });
    expect(dragChange(STATE, 260, 900)).toEqual({ size: 400, collapsed: false });
    expect(dragChange(STATE, 260, -120)).toEqual({ size: 200, collapsed: false });
  });

  it('folds a collapsible panel dragged under half its minimum, and not one that is not', () => {
    expect(dragChange(STATE, 260, -200)).toEqual({ size: 260, collapsed: true });
    expect(dragChange({ ...STATE, collapsible: false }, 260, -200)).toEqual({ size: 200, collapsed: false });
  });

  it('turns arrows, Shift and Home and End into sizes', () => {
    expect(keyChange(STATE, 'ArrowRight', false)).toEqual({ size: 268, collapsed: false });
    expect(keyChange(STATE, 'ArrowLeft', true)).toEqual({ size: 220, collapsed: false });
    expect(keyChange({ ...STATE, grow: 'start' }, 'ArrowLeft', false)).toEqual({ size: 268, collapsed: false });
    expect(keyChange({ ...STATE, axis: 'y' }, 'ArrowDown', false)).toEqual({ size: 268, collapsed: false });
    expect(keyChange(STATE, 'Home', false)?.size).toBe(200);
    expect(keyChange(STATE, 'End', false)?.size).toBe(400);
    expect(keyChange(STATE, 'a', false)).toBeNull();
  });
});

@Component({
  imports: [OxDockSplitter, OxDockHandle],
  template: `
    <ox-dock-splitter [size]="size()" [min]="200" [max]="400" [collapsed]="collapsed()" [label]="'Resize the left panel'" [valueText]="size() + ' pixels'" (onChange)="changes.push($event)" (onCommit)="commits = commits + 1">
      @if (own()) {
        <ng-template oxDockHandle let-view><i class="own-grip">{{ view.size }}</i></ng-template>
      }
    </ox-dock-splitter>
  `,
})
class Host {
  readonly size = signal(260);
  readonly collapsed = signal(false);
  readonly own = signal(false);
  changes: DockSplitterChange[] = [];
  commits = 0;
}

describe('OxDockSplitter', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let splitter: HTMLElement;
  const key = (name: string, shiftKey = false): void => {
    splitter.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }));
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    splitter = (fixture.nativeElement as HTMLElement).querySelector('ox-dock-splitter') as HTMLElement;
  });

  it('is a focusable separator with its value in words', () => {
    expect(splitter.getAttribute('role')).toBe('separator');
    expect(splitter.tabIndex).toBe(0);
    expect(splitter.getAttribute('aria-orientation')).toBe('vertical');
    expect(splitter.getAttribute('aria-label')).toBe('Resize the left panel');
    expect(splitter.getAttribute('aria-valuenow')).toBe('260');
    expect(splitter.getAttribute('aria-valuemin')).toBe('0');
    expect(splitter.getAttribute('aria-valuetext')).toBe('260 pixels');
  });

  it('moves with the arrow keys, folds with Enter or a double click, and says when to keep the size', () => {
    key('ArrowRight');
    key('Enter');
    splitter.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(fixture.componentInstance.changes).toEqual([
      { size: 268, collapsed: false },
      { size: 260, collapsed: true },
      { size: 260, collapsed: true },
    ]);
    expect(fixture.componentInstance.commits).toBe(3);
    key('x');
    expect(fixture.componentInstance.commits).toBe(3);
  });

  it('reads 0 when folded', () => {
    fixture.componentInstance.collapsed.set(true);
    fixture.detectChanges();
    expect(splitter.getAttribute('aria-valuenow')).toBe('0');
  });

  it('draws a handle you give it and keeps the role and the keys', () => {
    fixture.componentInstance.own.set(true);
    fixture.detectChanges();
    expect(splitter.querySelector('.ox-dock-splitter-handle .own-grip')?.textContent).toBe('260');
    expect(splitter.getAttribute('role')).toBe('separator');
    key('End');
    expect(fixture.componentInstance.changes.at(-1)).toEqual({ size: 400, collapsed: false });
  });
});
