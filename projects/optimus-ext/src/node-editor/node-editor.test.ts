import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { By } from '@angular/platform-browser';
import { OxPanZoom } from 'optimus-ext/pan-zoom';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';
import { OxNodeEditor, OxNodeEditorNode, OxNodeEditorOverview, OxNodeEditorPaletteItem, OxNodeEditorState } from './node-editor';
import type { NodeGraphModel, NodeKind } from './node-editor-model';

const KINDS: readonly NodeKind[] = [
  { kind: 'trigger', label: 'Trigger', icon: 'pi-bolt', input: false, output: true },
  { kind: 'condition', label: 'Condition', icon: 'pi-filter', input: true, output: true },
  { kind: 'action', label: 'Action', icon: 'pi-send', input: true, output: true },
];

const WORKFLOW: NodeGraphModel = {
  nodes: [
    { id: 'node-1', kind: 'trigger', label: 'Stock low', x: 0, y: 60 },
    { id: 'node-2', kind: 'condition', label: 'Has capacity', x: 260, y: 60 },
    { id: 'node-3', kind: 'action', label: 'Email', x: 520, y: 20 },
    { id: 'node-4', kind: 'action', label: 'Tell the planner', x: 520, y: 140 },
  ],
  edges: [
    { id: 'e1', from: 'node-1', to: 'node-2' },
    { id: 'e2', from: 'node-2', to: 'node-3' },
  ],
};

@Component({
  imports: [OxNodeEditor],
  styles: `
    ox-node-editor {
      display: flex;
      width: 400px;
      height: 400px;
    }
  `,
  template: `
    <ox-node-editor [model]="model()" [kinds]="kinds" [selectedId]="selected()" ariaLabel="Workflow" (onModelChange)="changes.push($event); model.set($event)" (onSelect)="picked.push($event); selected.set($event)" />
  `,
})
class Basic {
  readonly kinds = KINDS;
  readonly model = signal<NodeGraphModel>(WORKFLOW);
  readonly selected = signal<string | null>(null);
  readonly changes: NodeGraphModel[] = [];
  readonly picked: (string | null)[] = [];
}

@Component({
  imports: [OxNodeEditor, OxNodeEditorNode, OxNodeEditorPaletteItem, OxNodeEditorOverview, OxPanZoomMinimap],
  styles: `
    ox-node-editor {
      display: flex;
      width: 400px;
      height: 400px;
    }
  `,
  template: `
    <ox-node-editor [model]="model" [kinds]="kinds" [nodeSize]="{ width: 120, height: 36 }">
      <ng-template oxNodeEditorNode let-view><b class="mine">{{ view.node.label }}</b><i class="mine-kind">{{ view.kindLabel }}/{{ view.flagged }}</i></ng-template>
      <ng-template oxNodeEditorPaletteItem let-item><u class="mine-item">{{ item.kind.label }}</u></ng-template>
      <ng-template oxNodeEditorOverview let-pz let-items="items"><ox-pan-zoom-minimap [panZoom]="pz" [items]="items" /></ng-template>
    </ox-node-editor>
  `,
})
class Slots {
  readonly kinds = KINDS;
  readonly model = WORKFLOW;
}

@Component({
  imports: [OxNodeEditor, OxNodeEditorState],
  template: `
    <ox-node-editor [model]="model" [kinds]="kinds">
      <ng-template oxNodeEditorState><p class="mine-state">{{ text }}</p></ng-template>
    </ox-node-editor>
  `,
})
class State {
  readonly kinds = KINDS;
  readonly model = WORKFLOW;
  readonly text = 'Loading the workflow';
}

function pointer(type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, ...init });
}

describe('OxNodeEditor', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function show<T>(component: new () => T): Promise<{ fixture: ComponentFixture<T>; host: HTMLElement }> {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    // The pan-zoom's resize observer reports the size after the first layout; a busy browser takes its time.
    const canvas = fixture.debugElement.queryAll(By.directive(OxPanZoom)).map((found) => found.componentInstance as OxPanZoom);
    await vi.waitFor(() => expect(canvas.every((panZoom) => panZoom.controller().size().width > 0)).toBe(true), 5000);
    await new Promise((resolve) => setTimeout(resolve, 60));
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  const nodeEl = (host: HTMLElement, id: string): HTMLElement => host.querySelector<HTMLElement>(`[data-node-id="${id}"]`)!;
  const key = (target: Element, name: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };

  it('draws a palette, the nodes with their kind and ports, and the edges', async () => {
    const { host } = await show(Basic);
    expect([...host.querySelectorAll('.ox-node-editor-toolbar .p-button-label')].map((e) => e.textContent)).toEqual(['Trigger', 'Condition', 'Action']);
    expect(host.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('Node editor actions');
    expect(host.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('Workflow');
    const first = nodeEl(host, 'node-1');
    expect(first.getAttribute('aria-label')).toBe('Stock low, Trigger');
    expect(first.querySelector('.ox-node-editor-port-in')).toBeNull();
    expect(first.querySelector('.ox-node-editor-port-out')).not.toBeNull();
    expect(nodeEl(host, 'node-3').querySelector('.ox-node-editor-port-in')).not.toBeNull();
    expect(host.querySelectorAll('.ox-node-editor-edge')).toHaveLength(2);
    expect(first.querySelector('.ox-node-editor-icon')?.className).toContain('pi-bolt');
  });

  it('flags what the graph check finds: a node with no link, a cycle', async () => {
    const { fixture, host } = await show(Basic);
    expect(host.querySelector('.ox-node-editor-issues')?.textContent).toContain('Not connected: Tell the planner');
    expect(nodeEl(host, 'node-4').getAttribute('aria-label')).toContain('has a problem');
    fixture.componentInstance.model.set({ ...WORKFLOW, edges: [...WORKFLOW.edges, { id: 'e3', from: 'node-3', to: 'node-2' }] });
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-issues')?.textContent).toContain('Cycle: Has capacity → Email → Has capacity');
    fixture.componentInstance.model.set({ nodes: WORKFLOW.nodes.slice(0, 2), edges: [WORKFLOW.edges[0]] });
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-issue-ok')?.textContent).toContain('No problems found.');
  });

  it('adds a node from the palette, selects it and says so', async () => {
    const { fixture, host } = await show(Basic);
    host.querySelectorAll<HTMLButtonElement>('.ox-node-editor-toolbar button')[2].click();
    fixture.detectChanges();
    const { changes, picked } = fixture.componentInstance;
    expect(changes).toHaveLength(1);
    expect(changes[0].nodes).toHaveLength(5);
    expect(changes[0].nodes[4]).toMatchObject({ kind: 'action', label: 'Action', id: 'node-5' });
    expect(picked).toEqual(['node-5']);
    expect(host.querySelector('.ox-node-editor-live')?.textContent).toBe('Added Action.');
  });

  it('moves a node by arrow keys, removes it with Delete, selects with Enter and clears with Escape', async () => {
    const { fixture, host } = await show(Basic);
    const node = nodeEl(host, 'node-2');
    key(node, 'ArrowRight');
    expect(fixture.componentInstance.changes[0].nodes[1]).toMatchObject({ x: 268, y: 60 });
    fixture.detectChanges();
    key(nodeEl(host, 'node-2'), 'ArrowDown', { shiftKey: true });
    expect(fixture.componentInstance.changes[1].nodes[1]).toMatchObject({ x: 268, y: 100 });
    fixture.detectChanges();
    key(nodeEl(host, 'node-2'), 'Escape');
    expect(fixture.componentInstance.picked.at(-1)).toBeNull();
    key(nodeEl(host, 'node-3'), 'Enter');
    expect(fixture.componentInstance.picked.at(-1)).toBe('node-3');
    fixture.detectChanges();
    key(nodeEl(host, 'node-3'), 'Delete');
    const last = fixture.componentInstance.changes.at(-1)!;
    expect(last.nodes.map((n) => n.id)).toEqual(['node-1', 'node-2', 'node-4']);
    expect(last.edges.map((e) => e.id)).toEqual(['e1']);
  });

  it('connects by dragging from an output port onto a node, and refuses what cannot be', async () => {
    const { fixture, host } = await show(Basic);
    const port = nodeEl(host, 'node-2').querySelector('.ox-node-editor-port-out')!;
    const target = nodeEl(host, 'node-4').getBoundingClientRect();
    const at = { clientX: target.left + target.width / 2, clientY: target.top + target.height / 2 };
    const surface = host.querySelector('ox-pan-zoom')!;
    port.dispatchEvent(pointer('pointerdown', { clientX: 0, clientY: 0 }));
    surface.dispatchEvent(pointer('pointermove', at));
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-edge-pending')).not.toBeNull();
    surface.dispatchEvent(pointer('pointerup', at));
    fixture.detectChanges();
    expect(fixture.componentInstance.changes.at(-1)?.edges.map((e) => e.id)).toEqual(['e1', 'e2', 'node-2->node-4']);
    expect(host.querySelector('.ox-node-editor-live')?.textContent).toBe('Connected Has capacity to Tell the planner.');
    // The trigger has no input: dropping on it is refused in words.
    const trigger = nodeEl(host, 'node-1').getBoundingClientRect();
    const onTrigger = { clientX: trigger.left + 10, clientY: trigger.top + 10 };
    nodeEl(host, 'node-2').querySelector('.ox-node-editor-port-out')!.dispatchEvent(pointer('pointerdown', { clientX: 0, clientY: 0 }));
    surface.dispatchEvent(pointer('pointerup', onTrigger));
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-live')?.textContent).toBe('That node takes no input.');
  });

  it('moves a node by dragging it, and deselects on a press on the background', async () => {
    const { fixture, host } = await show(Basic);
    const node = nodeEl(host, 'node-2');
    const surface = host.querySelector('ox-pan-zoom')!;
    node.dispatchEvent(pointer('pointerdown', { clientX: 300, clientY: 300 }));
    surface.dispatchEvent(pointer('pointermove', { clientX: 340, clientY: 330 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 340, clientY: 330 }));
    const moved = fixture.componentInstance.changes.at(-1)!.nodes[1];
    expect(moved.x).toBeGreaterThan(260);
    expect(moved.y).toBeGreaterThan(60);
    // The click that follows a drag is not a selection.
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.picked).toEqual([]);
    fixture.componentInstance.selected.set('node-1');
    fixture.detectChanges();
    surface.dispatchEvent(pointer('pointerdown', { clientX: 5, clientY: 5 }));
    surface.dispatchEvent(pointer('pointerup', { clientX: 5, clientY: 5 }));
    expect(fixture.componentInstance.picked).toEqual([null]);
  });

  it('offers connect, disconnect and delete for the selected node', async () => {
    const { fixture, host } = await show(Basic);
    fixture.componentInstance.selected.set('node-2');
    fixture.detectChanges();
    const labels = [...host.querySelectorAll('.ox-node-editor-toolbar button')].map((b) => b.textContent?.trim() || b.getAttribute('aria-label'));
    expect(labels.slice(3)).toEqual(['Connect to…', 'Disconnect…', 'Delete Has capacity']);
    (host.querySelector('.ox-node-editor-toolbar button[aria-label="Delete Has capacity"]') as HTMLButtonElement).click();
    expect(fixture.componentInstance.changes.at(-1)?.nodes.map((n) => n.id)).toEqual(['node-1', 'node-3', 'node-4']);
  });

  it('draws the node, the palette item and the overview you give it, and keeps role, ports and keys', async () => {
    const { host } = await show(Slots);
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['Stock low', 'Has capacity', 'Email', 'Tell the planner']);
    expect(host.querySelector('.ox-node-editor-icon')).toBeNull();
    expect([...host.querySelectorAll('.mine-kind')].map((e) => e.textContent)).toEqual(['Trigger/false', 'Condition/false', 'Action/false', 'Action/true']);
    const first = nodeEl(host, 'node-1');
    expect(first.getAttribute('role')).toBe('option');
    expect(first.style.width).toBe('120px');
    expect(first.querySelector('.ox-node-editor-port-out')).not.toBeNull();
    expect([...host.querySelectorAll('.mine-item')].map((e) => e.textContent)).toEqual(['Trigger', 'Condition', 'Action']);
    expect(host.querySelector('.ox-node-editor-toolbar .mine-item')?.closest('button')?.getAttribute('class')).toContain('ox-node-editor-palette-item');
    expect(host.querySelectorAll('svg.ox-pan-zoom-minimap .ox-pan-zoom-minimap-item')).toHaveLength(4);
  });

  it('keeps the palette and replaces the canvas with your state', async () => {
    const { host } = await show(State);
    expect(host.querySelector('.mine-state')?.textContent).toBe('Loading the workflow');
    expect(host.querySelector('[role="toolbar"]')).not.toBeNull();
    expect(host.querySelector('[role="listbox"]')).toBeNull();
  });

  it('says what to do over an empty canvas, and takes its words from the translation', async () => {
    const { fixture, host } = await show(Basic);
    fixture.componentInstance.model.set({ nodes: [], edges: [] });
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-empty')?.textContent).toBe('No nodes yet: add one from the buttons above.');
    TestBed.inject(Optimus).setTranslation({ oxNodeEditorEmpty: 'Leeg', oxNodeEditorAdd: 'Toevoegen' } as never);
    fixture.detectChanges();
    expect(host.querySelector('.ox-node-editor-empty')?.textContent).toBe('Leeg');
    expect(host.querySelector('.ox-node-editor-title')?.textContent).toBe('Toevoegen');
  });
});
