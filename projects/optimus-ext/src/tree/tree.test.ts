import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import type { OxContextMenuTarget } from 'optimus-ext/context-menu';
import { OX_TREE_IMPORTS, type TreeActivateEvent, type TreeDataDrop, type TreeMoveCheck, type TreeSelectionMode } from './tree';
import { type OxTreeNode, type TreeMove, applyMove } from './tree-model';

const NODES: readonly OxTreeNode[] = [
  {
    id: 'src',
    label: 'src',
    icon: 'pi pi-folder',
    children: [
      { id: 'app', label: 'app', children: [{ id: 'main', label: 'main.ts' }] },
      { id: 'styles', label: 'styles.css', badge: 'css', count: 3 },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'readme', label: 'readme.md', href: '/readme' }] },
  { id: 'old', label: 'old', disabled: true },
  { id: 'remote', label: 'remote', hasChildren: true },
];

@Component({
  imports: [OX_TREE_IMPORTS],
  template: `
    <ox-tree
      [nodes]="nodes()"
      ariaLabel="Files"
      [selectionMode]="mode()"
      [maxSelection]="max()"
      [(selected)]="selected"
      [(expanded)]="expanded"
      [(filter)]="filter"
      [filterable]="filterable()"
      [loadingIds]="loadingIds()"
      [loading]="loading()"
      [error]="error()"
      [reorderable]="reorderable()"
      [canDrop]="canDrop()"
      [contextMenu]="menu()"
      [dropTypes]="['application/x.files']"
      (onActivate)="activated.push($event)"
      (onNodeDoubleClick)="log.push('double ' + $event.node.id)"
      (onNodeContextMenu)="log.push('menu ' + $event.node.id)"
      (onLoadChildren)="log.push('load ' + $event.id)"
      (onSelectionLimit)="log.push('limit ' + $event.node.id + ' ' + $event.max)"
      (onMove)="moves.push($event); nodes.set(move(nodes(), $event))"
      (onDataDrop)="drops.push($event)"
    >
      @if (slots()) {
        <ng-template oxTreeNode let-node let-level="level" let-selected="selected"><em>{{ node.label }}/{{ level }}/{{ selected }}</em></ng-template>
        <ng-template oxTreeActions let-node><button type="button" (click)="log.push('add ' + node.id)">+</button></ng-template>
        <ng-template oxTreeIcon let-node><b>{{ node.icon }}</b></ng-template>
        <ng-template oxTreeToggle let-node let-expanded="expanded"><u>{{ expanded ? '-' : '+' }}</u></ng-template>
      }
    </ox-tree>
  `,
})
class Host {
  readonly nodes = signal(NODES);
  readonly mode = signal<TreeSelectionMode>('single');
  readonly max = signal<number | null>(null);
  readonly selected = signal<readonly string[]>([]);
  readonly expanded = signal<readonly string[]>(['src']);
  readonly filter = signal('');
  readonly filterable = signal(false);
  readonly loadingIds = signal<readonly string[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly reorderable = signal(false);
  readonly canDrop = signal<((check: TreeMoveCheck) => boolean) | null>(null);
  readonly menu = signal<OxContextMenuTarget | ((node: OxTreeNode) => OxContextMenuTarget | null) | null>(null);
  readonly slots = signal(false);
  readonly activated: TreeActivateEvent[] = [];
  readonly moves: TreeMove[] = [];
  readonly drops: TreeDataDrop[] = [];
  readonly log: string[] = [];
  readonly move = applyMove;
}

async function render(setup: (host: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const rows = () => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const row = (id: string) => el.querySelector<HTMLElement>(`[data-tree-id="${id}"]`)!;
  const ids = () => rows().map((each) => each.dataset['treeId']);
  const settle = () => fixture.whenStable();
  const key = async (name: string, init: KeyboardEventInit = {}) => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
    await settle();
  };
  const click = async (target: HTMLElement, init: MouseEventInit = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
  };
  const focused = () => (document.activeElement as HTMLElement).dataset['treeId'];
  const live = () => el.querySelector('.ox-tree-live')!.textContent;
  return { fixture, host: fixture.componentInstance, el, rows, row, ids, key, click, focused, live, settle };
}

describe('OxTree', () => {
  afterEach(() => TestBed.inject(Optimus).setTranslation({}));

  it('is a named tree of rows with level, place and state', async () => {
    const { el, ids, row } = await render();
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Files');
    expect(ids()).toEqual(['src', 'app', 'styles', 'docs', 'old', 'remote']);
    const styles = row('styles');
    expect([styles.getAttribute('aria-level'), styles.getAttribute('aria-posinset'), styles.getAttribute('aria-setsize')]).toEqual(['2', '2', '2']);
    expect([row('src').getAttribute('aria-expanded'), row('docs').getAttribute('aria-expanded'), styles.getAttribute('aria-expanded')]).toEqual(['true', 'false', null]);
    expect(row('old').getAttribute('aria-disabled')).toBe('true');
    expect(styles.querySelector('.ox-tree-badge')!.textContent).toBe('css');
    expect(styles.querySelector('.ox-tree-count')!.textContent).toBe('3');
    expect(styles.getBoundingClientRect().height).toBeGreaterThanOrEqual(28);
  });

  it('has one tab stop and walks with the arrow keys, Home and End', async () => {
    const { rows, row, key, focused, host } = await render();
    expect(rows().filter((each) => each.tabIndex === 0)).toEqual([row('src')]);
    row('src').focus();
    await key('ArrowRight');
    expect(focused()).toBe('app');
    await key('ArrowRight');
    expect(host.expanded()).toEqual(['src', 'app']);
    await key('ArrowLeft');
    await key('ArrowLeft');
    expect(focused()).toBe('src');
    await key('End');
    expect(focused()).toBe('remote');
    await key('ArrowUp');
    expect(focused()).toBe('old');
    await key('Home');
    expect(focused()).toBe('src');
    expect(rows().filter((each) => each.tabIndex === 0)).toEqual([row('src')]);
  });

  it('goes to what is typed, and opens all siblings with *', async () => {
    const { row, key, focused, host } = await render();
    row('src').focus();
    await key('d');
    expect(focused()).toBe('docs');
    await key('*');
    expect(host.expanded()).toEqual(['src', 'docs', 'remote']);
    expect(host.log).toEqual(['load remote']);
  });

  it('asks for children when a node first opens, and shows that they are on their way', async () => {
    const { row, click, host, settle } = await render();
    await click(row('remote').querySelector<HTMLElement>('[data-tree-toggle]')!);
    expect(host.log).toEqual(['load remote']);
    expect(host.activated).toEqual([]);
    host.loadingIds.set(['remote']);
    await settle();
    expect(row('remote').getAttribute('aria-busy')).toBe('true');
    expect(row('remote').querySelector('[data-p-icon=spinner]')).not.toBeNull();
  });

  it('picks one, and a click on a disabled node does nothing', async () => {
    const { row, click, host } = await render();
    await click(row('styles'));
    expect(host.selected()).toEqual(['styles']);
    expect(row('styles').getAttribute('aria-selected')).toBe('true');
    await click(row('old'));
    expect(host.selected()).toEqual(['styles']);
    expect(host.activated.map((event) => event.node.id)).toEqual(['styles']);
  });

  it('opens a node by its row when nothing can be selected', async () => {
    const { row, click, key, host } = await render((h) => h.mode.set('none'));
    await click(row('docs'));
    expect(host.expanded()).toEqual(['src', 'docs']);
    expect(row('docs').getAttribute('aria-selected')).toBeNull();
    row('docs').focus();
    await key('Enter');
    expect(host.expanded()).toEqual(['src']);
  });

  it('toggles with multi, up to the limit, and says so past it', async () => {
    const { row, click, host, live, el } = await render((h) => (h.mode.set('multi'), h.max.set(2)));
    expect(el.querySelector('[role="tree"]')!.getAttribute('aria-multiselectable')).toBe('true');
    await click(row('styles'));
    await click(row('docs'));
    expect(row('app').getAttribute('aria-disabled')).toBe('true');
    await click(row('app'));
    expect(host.selected()).toEqual(['styles', 'docs']);
    expect(host.log).toEqual(['limit app 2']);
    expect(live()).toBe('At most 2 can be selected.');
    await click(row('docs'));
    expect(host.selected()).toEqual(['styles']);
    expect(row('app').getAttribute('aria-disabled')).toBeNull();
  });

  it('takes a range with Shift and adds one with Ctrl when extended', async () => {
    const { row, click, host } = await render((h) => h.mode.set('extended'));
    await click(row('app'));
    await click(row('docs'), { shiftKey: true });
    expect(host.selected()).toEqual(['app', 'styles', 'docs']);
    await click(row('styles'), { ctrlKey: true });
    expect(host.selected()).toEqual(['app', 'docs']);
    host.max.set(2);
    await click(row('app'));
    await click(row('remote'), { shiftKey: true });
    expect(host.selected()).toEqual(['app', 'styles']);
    expect(host.log).toEqual(['limit remote 2']);
  });

  it('a heading opens but is never selected', async () => {
    const { row, click, key, host } = await render((h) => (h.mode.set('multi'), h.nodes.set([{ id: 'site', label: 'Site', selectable: false, children: [{ id: 'cam', label: 'Camera' }] }]), h.expanded.set([])));
    await click(row('site'));
    expect(host.expanded()).toEqual(['site']);
    expect(host.selected()).toEqual([]);
    expect(row('site').getAttribute('aria-selected')).toBeNull();
    row('site').focus();
    await key(' ');
    expect(host.expanded()).toEqual([]);
  });

  it('is a real link for a node with an address, its chevron aside', async () => {
    const { row, click, host, el } = await render((h) => (h.expanded.set(['docs']), h.selected.set(['readme'])));
    expect(row('readme').getAttribute('href')).toBe('/readme');
    expect(row('readme').getAttribute('aria-current')).toBe('page');
    expect(row('docs').hasAttribute('href')).toBe(false);
    el.addEventListener('click', (event) => event.preventDefault());
    await click(row('readme'));
    expect(host.activated[0]).toMatchObject({ href: '/readme', node: { id: 'readme' } });
  });

  it('filters after a pause, keeps the ancestors of a match open, and clears', async () => {
    const { el, ids, host, settle } = await render((h) => h.filterable.set(true));
    const box = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(box.getAttribute('aria-label')).toBe('Filter');
    box.value = 'readme';
    box.dispatchEvent(new Event('input'));
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 160));
    await settle();
    expect(host.filter()).toBe('readme');
    expect(ids()).toEqual(['docs', 'readme']);
    host.filter.set('zzz');
    await settle();
    expect(box.value).toBe('zzz');
    expect(el.querySelector('.ox-tree-note')!.textContent).toBe('Nothing matches “zzz”.');
    el.querySelector<HTMLButtonElement>('button[aria-label="Clear filter"]')!.click();
    await settle();
    expect(ids()).toHaveLength(6);
  });

  it('moves with Alt+arrows, says where, keeps the focus and refuses what may not be', async () => {
    const { row, key, focused, host, live, settle } = await render((h) => h.reorderable.set(true));
    row('styles').focus();
    await key('ArrowUp', { altKey: true });
    expect(host.moves).toEqual([{ id: 'styles', parentId: 'src', index: 0 }]);
    expect(live()).toBe('Moved “styles.css”: 1 of 2 in “src”.');
    expect(focused()).toBe('styles');
    await key('ArrowLeft', { altKey: true });
    expect(live()).toBe('Moved “styles.css”: 2 of 5 at the top level.');
    host.canDrop.set(() => false);
    await settle();
    await key('ArrowUp', { altKey: true });
    expect(live()).toBe('“styles.css” cannot move there.');
    expect(host.moves).toHaveLength(2);
  });

  it('proposes a drop, opens a closed node on the way, and Escape cancels', async () => {
    const { row, host, settle, el } = await render((h) => (h.reorderable.set(true), h.expanded.set([])));
    const at = (id: string, part: number): MouseEventInit => {
      const box = row(id).getBoundingClientRect();
      return { bubbles: true, cancelable: true, button: 0, buttons: 1, detail: 1, clientX: box.left + 40, clientY: box.top + box.height * part };
    };
    // A row starts to drag after the first few pixels.
    const grab = async (id: string) => {
      const start = at(id, 0.5);
      row(id).dispatchEvent(new MouseEvent('mousedown', start));
      document.dispatchEvent(new MouseEvent('mousemove', { ...start, clientX: start.clientX! + 20 }));
      await settle();
    };
    await grab('src');
    document.dispatchEvent(new MouseEvent('mousemove', at('docs', 0.5)));
    await settle();
    expect(row('docs').classList).toContain('ox-tree-row-drop-inside');
    await new Promise((resolve) => setTimeout(resolve, 680));
    await settle();
    expect(host.expanded()).toEqual(['docs']);
    document.dispatchEvent(new MouseEvent('mouseup', at('docs', 0.5)));
    await settle();
    expect(host.moves).toEqual([{ id: 'src', parentId: 'docs', index: 1 }]);

    await grab('remote');
    document.dispatchEvent(new MouseEvent('mousemove', at('docs', 0.1)));
    await settle();
    expect(row('docs').classList).toContain('ox-tree-row-drop-before');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(host.moves).toHaveLength(1);
    expect(el.querySelector('.ox-tree-live')!.textContent).toBe('Move cancelled.');
  });

  it('takes a drop from outside, of its own types only', async () => {
    const { row, host, settle } = await render();
    const drag = (type: string, id: string, carries: string) => {
      const data = new DataTransfer();
      data.setData(carries, '["a"]');
      const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data });
      row(id).dispatchEvent(event);
      return event;
    };
    expect(drag('dragover', 'docs', 'text/plain').defaultPrevented).toBe(false);
    expect(drag('dragover', 'old', 'application/x.files').defaultPrevented).toBe(false);
    expect(drag('dragover', 'docs', 'application/x.files').defaultPrevented).toBe(true);
    await settle();
    expect(row('docs').classList).toContain('ox-tree-row-drop-inside');
    drag('drop', 'docs', 'application/x.files');
    expect(host.drops.map((drop) => [drop.node.id, drop.type, drop.data])).toEqual([['docs', 'application/x.files', '["a"]']]);
  });

  it('opens a menu per row, by pointer or key, after selecting the row', async () => {
    const opened: MouseEvent[] = [];
    const { row, host, key, settle } = await render((h) => h.menu.set((node) => (node.id === 'docs' ? null : { show: (event) => void opened.push(event) })));
    expect(row('docs').getAttribute('aria-haspopup')).toBeNull();
    row('styles').dispatchEvent(new PointerEvent('pointerdown', { button: 2, bubbles: true }));
    row('styles').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await settle();
    expect(host.selected()).toEqual(['styles']);
    row('src').focus();
    await key('F10', { shiftKey: true });
    expect(host.log).toEqual(['menu styles', 'menu src']);
    expect(opened).toHaveLength(2);
  });

  it('draws the label, buttons, icon and toggle your way; a click on a button is the button\'s', async () => {
    const { row, host, click } = await render((h) => h.slots.set(true));
    expect(row('src').querySelector('em')!.textContent).toBe('src/1/false');
    expect(row('src').querySelector('b')!.textContent).toBe('pi pi-folder');
    expect(row('src').querySelector('u')!.textContent).toBe('-');
    expect(row('styles').querySelector('u')).toBeNull();
    await click(row('src').querySelector('button')!);
    expect(host.log).toEqual(['add src']);
    expect(host.activated).toEqual([]);
  });

  it('reports a double click', async () => {
    const { row, host } = await render();
    row('styles').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(host.log).toEqual(['double styles']);
  });

  it('shows an error, nothing at all, and the words of the translation', async () => {
    const { el, host, settle } = await render((h) => h.error.set('No connection'));
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('No connection');
    host.error.set(null);
    host.nodes.set([]);
    await settle();
    expect(el.querySelector('.ox-tree-note')!.textContent).toBe('Nothing here yet.');
    TestBed.inject(Optimus).setTranslation({ oxTreeEmpty: 'Nog niets hier.' } as never);
    await settle();
    expect(el.querySelector('.ox-tree-note')!.textContent).toBe('Nog niets hier.');
  });
});
