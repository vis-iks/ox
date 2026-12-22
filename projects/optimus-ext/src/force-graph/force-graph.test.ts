import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';
import { OxForceGraph, OxForceGraphGroup, OxForceGraphNode, OxForceGraphOverview, OxForceGraphState } from './force-graph';
import { type ForceGraphLink, type ForceGraphNode, groupsOf, linkGeometry, linkShapes, nearestNode, shortCaption } from './force-graph-model';

const NODES: readonly ForceGraphNode[] = [
  { id: 'platform', caption: 'Platform', group: 'Team' },
  { id: 'robin', caption: 'Robin Vermeulen with a very long name', group: 'Person', detail: 'Engineer' },
  { id: 'checkout', caption: 'checkout-api', group: 'Service', size: 1.5 },
];
const LINKS: readonly ForceGraphLink[] = [
  { id: 'l1', source: 'robin', target: 'platform', label: 'MEMBER_OF' },
  { id: 'l2', source: 'platform', target: 'checkout', label: 'OWNS' },
  { id: 'l3', source: 'checkout', target: 'platform', label: 'DEPENDS_ON' },
];

describe('force graph model', () => {
  it('colours groups in the order given, then in order of appearance, and counts them', () => {
    const groups = groupsOf(NODES, ['Service'], ['Person'], ['red', 'green', 'blue']);
    expect(groups.map((g) => [g.group, g.tone, g.count, g.hidden])).toEqual([
      ['Service', 'red', 1, false],
      ['Team', 'green', 1, false],
      ['Person', 'blue', 1, true],
    ]);
  });

  it('cuts long captions and curves parallel links apart', () => {
    expect(shortCaption('Robin Vermeulen with a very long name')).toBe('Robin Vermeulen w…');
    const at = new Map([
      ['platform', { x: 0, y: 0 }],
      ['checkout', { x: 100, y: 0 }],
    ]);
    const shapes = linkShapes(LINKS.slice(1), at);
    expect(shapes.get('l2')?.d).not.toBe(shapes.get('l3')?.d);
    expect(linkGeometry({ x: 0, y: 0 }, { x: 100, y: 0 }, 0, 1, true).d).toMatch(/^M [\d.-]+ [\d.-]+ L /);
  });

  it('finds the nearest node the way an arrow points', () => {
    const at = new Map([
      ['a', { x: 0, y: 0 }],
      ['b', { x: 100, y: 10 }],
      ['c', { x: 200, y: 0 }],
      ['d', { x: -100, y: 0 }],
    ]);
    expect(nearestNode({ x: 0, y: 0 }, 'ArrowRight', ['a', 'b', 'c', 'd'], at, 'a')).toBe('b');
    expect(nearestNode({ x: 0, y: 0 }, 'ArrowLeft', ['a', 'b', 'c', 'd'], at, 'a')).toBe('d');
    expect(nearestNode({ x: 0, y: 0 }, 'ArrowUp', ['a', 'b', 'c', 'd'], at, 'a')).toBeNull();
  });
});

@Component({
  imports: [OxForceGraph],
  styles: `
    ox-force-graph {
      display: block;
      width: 640px;
      height: 420px;
    }
  `,
  template: `
    <ox-force-graph
      [nodes]="nodes"
      [links]="links"
      [selectedId]="selected()"
      [highlight]="highlight()"
      [pinned]="pinned()"
      [hiddenGroups]="hidden()"
      [ariaLabel]="name"
      (onSelect)="picked.push($event); selected.set($event)"
      (onExpand)="expanded.push($event)"
      (onHide)="hid.push($event)"
      (onPinChange)="pinChanges.push($event); pinned.set($event)"
      (onHiddenGroupsChange)="hidden.set($event)"
    />
  `,
})
class Basic {
  readonly name = 'People';
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly selected = signal<string | null>(null);
  readonly highlight = signal<{ nodes: string[]; links: string[] } | null>(null);
  readonly pinned = signal<readonly string[]>([]);
  readonly hidden = signal<readonly string[]>([]);
  readonly picked: (string | null)[] = [];
  readonly expanded: string[] = [];
  readonly hid: string[] = [];
  readonly pinChanges: (readonly string[])[] = [];
}

@Component({
  imports: [OxForceGraph, OxForceGraphNode, OxForceGraphGroup, OxForceGraphOverview, OxPanZoomMinimap],
  styles: `
    ox-force-graph {
      display: block;
      width: 640px;
      height: 420px;
    }
  `,
  template: `
    <ox-force-graph [nodes]="nodes" [links]="links" [selectedId]="selected()" (onSelect)="selected.set($event)">
      <ng-template oxForceGraphNode let-node>
        <svg:rect class="mine" x="-20" y="-10" width="40" height="20" [attr.data-tone]="node.tone" />
        <svg:text class="mine-caption" y="4">{{ node.caption }}</svg:text>
      </ng-template>
      <ng-template oxForceGraphGroup let-group><em class="mine-group">{{ group.group }}/{{ group.count }}</em></ng-template>
      <ng-template oxForceGraphOverview let-pz let-items="items"><ox-pan-zoom-minimap [panZoom]="pz" [items]="items" /></ng-template>
    </ox-force-graph>
  `,
})
class Slots {
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly selected = signal<string | null>(null);
}

@Component({
  imports: [OxForceGraph, OxForceGraphState],
  template: `
    <ox-force-graph [nodes]="[]">
      <ng-template oxForceGraphState><p class="mine-state">{{ text }}</p></ng-template>
    </ox-force-graph>
  `,
})
class State {
  readonly text = 'Loading the graph';
}

function pointer(type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init });
}

describe('OxForceGraph', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function show<T>(component: new () => T): Promise<{ fixture: ComponentFixture<T>; host: HTMLElement }> {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 60));
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('draws a node per node with its group and detail spoken, a link per link and a legend that counts', async () => {
    const { host } = await show(Basic);
    const nodes = [...host.querySelectorAll('[role="option"]')];
    expect(nodes.map((n) => n.getAttribute('aria-label'))).toEqual(['Team: Platform', 'Person: Robin Vermeulen with a very long name, Engineer', 'Service: checkout-api']);
    expect(host.querySelectorAll('.ox-force-graph-link')).toHaveLength(3);
    expect(host.querySelector('.ox-force-graph-caption')?.textContent).toBe('Platform');
    expect(host.querySelectorAll('.ox-force-graph-caption')[1].textContent).toBe('Robin Vermeulen w…');
    expect(host.querySelector('.ox-force-graph-summary')?.textContent).toBe('3 nodes · 3 relationships');
    expect([...host.querySelectorAll('.ox-force-graph-group')].map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Team 1', 'Person 1', 'Service 1']);
    expect(host.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('People');
    expect(host.querySelectorAll('[tabindex="0"][role="option"]')).toHaveLength(1);
  });

  it('keeps the selection with the host: a node, a link and the background report it', async () => {
    const { fixture, host } = await show(Basic);
    const node = host.querySelectorAll<SVGElement>('[role="option"]')[1];
    node.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 10 }));
    node.dispatchEvent(pointer('pointerup', { clientX: 10, clientY: 10 }));
    fixture.detectChanges();
    expect(fixture.componentInstance.picked).toEqual(['robin']);
    expect(node.getAttribute('aria-selected')).toBe('true');
    host.querySelector('.ox-force-graph-link')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.picked).toEqual(['robin', 'l1']);
    const surface = host.querySelector('ox-pan-zoom')!;
    surface.dispatchEvent(pointer('pointerdown', { clientX: 5, clientY: 5 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 5, clientY: 5 }));
    expect(fixture.componentInstance.picked).toEqual(['robin', 'l1', null]);
  });

  it('has keys on a node: arrows move focus, Enter selects, E expands, P pins, H hides, + zooms', async () => {
    const { fixture, host } = await show(Basic);
    const first = host.querySelector<SVGElement>('[role="option"][tabindex="0"]')!;
    first.focus();
    const key = (target: Element, name: string): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };
    expect(key(first, 'Enter').defaultPrevented).toBe(true);
    key(first, 'e');
    key(first, 'h');
    key(first, 'p');
    const { componentInstance: page } = fixture;
    expect(page.picked).toEqual([first.getAttribute('data-node-id')]);
    expect(page.expanded).toEqual([first.getAttribute('data-node-id')]);
    expect(page.hid).toEqual([first.getAttribute('data-node-id')]);
    expect(page.pinChanges).toEqual([[first.getAttribute('data-node-id')]]);
    const zoom = fixture.debugElement.query(By.directive(OxForceGraph)).componentInstance as OxForceGraph;
    const before = zoom.panZoom.view().k;
    key(first, '+');
    expect(zoom.panZoom.view().k).toBeGreaterThan(before);
    let moved = false;
    for (const arrow of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) {
      key(host.querySelector('[role="option"][tabindex="0"]')!, arrow);
      moved ||= document.activeElement !== first && document.activeElement?.getAttribute('role') === 'option';
    }
    expect(moved).toBe(true);
  });

  it('pins a node dragged to a new place and reports where it is', async () => {
    const { fixture, host } = await show(Basic);
    const node = host.querySelectorAll<SVGElement>('[role="option"]')[0];
    const before = node.getAttribute('transform');
    node.dispatchEvent(pointer('pointerdown', { clientX: 100, clientY: 100 }));
    const surface = host.querySelector('ox-pan-zoom')!;
    surface.dispatchEvent(pointer('pointermove', { clientX: 160, clientY: 140 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 160, clientY: 140 }));
    fixture.detectChanges();
    expect(node.getAttribute('transform')).not.toBe(before);
    expect(fixture.componentInstance.pinChanges).toEqual([['platform']]);
    expect(fixture.componentInstance.picked).toEqual([]);
  });

  it('hides a group from the legend and dims what is off the highlighted path', async () => {
    const { fixture, host } = await show(Basic);
    host.querySelectorAll<HTMLButtonElement>('.ox-force-graph-group')[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.hidden()).toEqual(['Person']);
    expect(host.querySelectorAll('[role="option"]')).toHaveLength(2);
    expect(host.querySelector('.ox-force-graph-hidden')?.textContent).toBe('1 hidden');
    expect(host.querySelectorAll('.ox-force-graph-link')).toHaveLength(2);
    fixture.componentInstance.highlight.set({ nodes: ['platform'], links: [] });
    fixture.detectChanges();
    expect(host.querySelectorAll('[role="option"].ox-force-graph-dim')).toHaveLength(1);
    expect(host.querySelectorAll('[role="option"].ox-force-graph-node-active')).toHaveLength(1);
  });

  it('draws the node, the legend entry and the overview you give it, and keeps role, keys and focus', async () => {
    const { fixture, host } = await show(Slots);
    expect(host.querySelectorAll('.mine')).toHaveLength(3);
    expect(host.querySelector('.ox-force-graph-dot')).toBeNull();
    expect(host.querySelector('.mine-caption')?.textContent).toBe('Platform');
    expect(host.querySelector('.mine')?.getAttribute('data-tone')).toContain('var(--p-');
    expect([...host.querySelectorAll('.mine-group')].map((e) => e.textContent)).toEqual(['Team/1', 'Person/1', 'Service/1']);
    expect(host.querySelector('.ox-force-graph-group')?.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('svg.ox-pan-zoom-minimap')).not.toBeNull();
    expect(host.querySelectorAll('svg.ox-pan-zoom-minimap .ox-pan-zoom-minimap-item')).toHaveLength(3);
    const first = host.querySelector<SVGElement>('[role="option"][tabindex="0"]')!;
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe(first.getAttribute('data-node-id'));
  });

  it('shows no overview unless you give one', async () => {
    const { host } = await show(Basic);
    expect(host.querySelector('svg.ox-pan-zoom-minimap')).toBeNull();
    expect(host.querySelector('[role="toolbar"]')).not.toBeNull();
  });

  it('says so when there is nothing to draw, or shows your state in place of the body', async () => {
    const empty = TestBed.createComponent(OxForceGraph);
    empty.detectChanges();
    expect((empty.nativeElement as HTMLElement).querySelector('.ox-force-graph-state')?.textContent).toBe('Nothing to draw.');
    expect((empty.nativeElement as HTMLElement).querySelector('.ox-force-graph-legend')).toBeNull();
    const { host } = await show(State);
    expect(host.querySelector('.mine-state')?.textContent).toBe('Loading the graph');
    expect(host.querySelector('.ox-force-graph-legend')).toBeNull();
  });

  it('takes its words from the translation, also when it changes', async () => {
    const { fixture, host } = await show(Basic);
    TestBed.inject(Optimus).setTranslation({ oxForceGraphSummary: '{nodes} knopen', aria: { oxForceGraphToggleGroup: '{group}: tonen of verbergen' } } as never);
    fixture.detectChanges();
    expect(host.querySelector('.ox-force-graph-summary')?.textContent).toBe('3 knopen');
    expect(host.querySelector('.ox-force-graph-group')?.getAttribute('aria-label')).toBe('Team: tonen of verbergen');
  });
});
