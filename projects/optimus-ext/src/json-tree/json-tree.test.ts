import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { JSON_TREE_TRANSLATION_KEYS, OxJsonTree } from './json-tree';

const DOC = { kind: 'Deployment', spec: { replicas: 3, containers: [{ image: 'checkout:1.5.0' }] }, ready: true };

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxJsonTree);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const tree = host.querySelector('[role=tree]') as HTMLElement;
  const key = (k: string) => {
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };
  return { fixture, host, tree, key, items: () => Array.from(host.querySelectorAll('[role=treeitem]')) as HTMLElement[] };
}

describe('OxJsonTree', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('opens two levels at first and shows counts on collapsed nodes', () => {
    const { items, host } = render({ value: DOC, ariaLabel: 'Doc' });
    expect(items().map((li) => li.getAttribute('aria-level'))).toEqual(['1', '2', '2', '3', '3', '2']);
    expect(host.textContent).toContain('1 items');
    expect(host.querySelector('[role=tree]')?.getAttribute('aria-label')).toBe('Doc');
  });

  it('moves with the arrow keys and opens and closes with Right and Left', () => {
    const { tree, key, items } = render({ value: DOC, initialDepth: 0 });
    expect(items()).toHaveLength(1);
    key('ArrowRight');
    expect(items().length).toBeGreaterThan(1);
    key('ArrowRight');
    expect(tree.getAttribute('aria-activedescendant')).toBe(items()[1].id);
    key('ArrowLeft');
    expect(tree.getAttribute('aria-activedescendant')).toBe(items()[0].id);
    key('ArrowLeft');
    expect(items()).toHaveLength(1);
  });

  it('opens everything with * and closes it with Collapse all', () => {
    const { fixture, key, items, host } = render({ value: DOC, initialDepth: 0 });
    key('*');
    expect(items()).toHaveLength(8);
    (Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Collapse all')) as HTMLElement).click();
    fixture.detectChanges();
    expect(items()).toHaveLength(1);
  });

  it('names every value by its type, not by colour alone', () => {
    const { host } = render({ value: { a: 'x', b: 1, c: true, d: null } });
    const types = Array.from(host.querySelectorAll('.ox-jsontree-type')).map((el) => el.textContent);
    expect(types).toEqual(['object', 'string', 'number', 'boolean', 'null']);
  });

  it('copies the path of the active line and reports it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { fixture, key, host } = render({ value: DOC });
    const copied: unknown[] = [];
    fixture.componentInstance.onCopy.subscribe((event) => copied.push(event));
    key('ArrowDown');
    (Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes('Copy path')) as HTMLElement).click();
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith('$.kind');
    expect(copied).toEqual([{ what: 'path', text: '$.kind', ok: true }]);
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.inject(Optimus).setTranslation({ [JSON_TREE_TRANSLATION_KEYS.expandAll]: 'Alles openen' } as never);
    const { host } = render({ value: DOC });
    expect(host.textContent).toContain('Alles openen');
  });
});
