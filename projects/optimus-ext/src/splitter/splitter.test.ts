import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Splitter } from '@openng/optimus-ui/splitter';
import { OxSplitter, type SplitterCollapseEvent } from './splitter';
import { foldPane, foldReceiver, gutterPane, unfoldPane, withinMax } from './splitter-sizes';

@Component({
  imports: [Splitter, OxSplitter],
  template: `
    <div [style.width.px]="width()" style="height: 200px">
      <p-splitter
        oxCollapsible
        [oxMaxSizes]="[0, 0, 30]"
        [oxStackBelow]="500"
        [panelSizes]="[20, 50, 30]"
        (onCollapse)="events.push($event)"
        style="height: 100%"
      >
        <ng-template #panel><span id="p1">{{ n }}</span></ng-template>
        <ng-template #panel><span id="p2">{{ n }}</span></ng-template>
        <ng-template #panel><span id="p3">{{ n }}</span></ng-template>
      </p-splitter>
    </div>
  `,
})
class Host {
  readonly n = 'pane';
  readonly width = signal(800);
  readonly events: SplitterCollapseEvent[] = [];
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve, 30));
  fixture.detectChanges();
}

const panels = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('[data-pc-section="panel"]')];
const gutters = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('[data-pc-section="gutter"]')];

describe('splitter sizes', () => {
  it('folds a pane into a neighbour and brings it back', () => {
    const { sizes, received } = foldPane([20, 50, 30], 0, 1);
    expect(sizes).toEqual([0, 70, 30]);
    expect(received).toBe(20);
    expect(unfoldPane(sizes, 0, 1, received)).toEqual([20, 50, 30]);
    expect(unfoldPane([0, 10, 90], 0, 1, 20)).toEqual([10, 0, 90]);
  });

  it('picks the receiver, the maximum and the gutter pane', () => {
    expect(foldReceiver(3, 0, new Set())).toBe(1);
    expect(foldReceiver(3, 2, new Set([1]))).toBe(0);
    expect(foldReceiver(1, 0, new Set())).toBe(-1);
    expect(withinMax([40], 0, 40)).toBe(true);
    expect(withinMax([40], 0, 41)).toBe(false);
    expect(withinMax([0, 40], 0, 99)).toBe(true);
    expect(gutterPane(0, 3, new Set([1]), new Set())).toBe(1);
    expect(gutterPane(0, 3, new Set([0, 1]), new Set([1]))).toBe(1);
    expect(gutterPane(1, 3, new Set(), new Set())).toBe(-1);
  });
});

describe('OxSplitter', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('folds the pane next to a gutter on a double click and brings it back at its size', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    gutters(host)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await stable(fixture);
    expect(panels(host)[0].style.display).toBe('none');
    expect(panels(host)[1].style.flexBasis).toContain('70%');
    expect(host.querySelector('[data-pc-section="gutterhandle"]')?.getAttribute('aria-valuetext')).toBe('Pane 1 folded away. Press Enter to bring it back.');
    expect(fixture.componentInstance.events.map((e) => [e.index, e.collapsed])).toEqual([[0, true]]);
    gutters(host)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await stable(fixture);
    expect(panels(host)[0].style.display).toBe('');
    expect(panels(host)[0].style.flexBasis).toContain('20%');
    expect(panels(host)[1].style.flexBasis).toContain('50%');
    expect(host.querySelector('[data-pc-section="gutterhandle"]')?.hasAttribute('aria-valuetext')).toBe(false);
  });

  it('toggles with Enter on the handle and from code', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const handle = host.querySelectorAll<HTMLElement>('[data-pc-section="gutterhandle"]')[1];
    const enter = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true });
    handle.dispatchEvent(enter);
    await stable(fixture);
    expect(enter.defaultPrevented).toBe(true);
    expect(panels(host)[1].style.display).toBe('none');
    const splitter = fixture.debugElement.query((d) => d.name === 'p-splitter').injector.get(OxSplitter);
    splitter.toggle(1);
    await stable(fixture);
    expect(panels(host)[1].style.display).toBe('');
    expect(splitter.collapsed()).toEqual([]);
  });

  it('refuses a size past a pane maximum during a resize', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const optimus = fixture.debugElement.query((d) => d.name === 'p-splitter').injector.get(Splitter);
    optimus.prevPanelIndex = 1;
    expect(optimus.validateResize(40, 31)).toBe(false);
    expect(optimus.validateResize(41, 29)).toBe(true);
  });

  it('stacks the panes below the breakpoint and restores them above it', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.width.set(400);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const root = host.querySelector<HTMLElement>('p-splitter')!;
    await vi.waitFor(() => expect(root.style.flexDirection).toBe('column'));
    expect(gutters(host).every((g) => g.style.display === 'none')).toBe(true);
    fixture.componentInstance.width.set(800);
    await stable(fixture);
    await vi.waitFor(() => expect(root.style.flexDirection).toBe(''));
    expect(gutters(host)[0].style.display).toBe('');
    expect(panels(host)[0].style.flexGrow).toBe('');
  });
});
