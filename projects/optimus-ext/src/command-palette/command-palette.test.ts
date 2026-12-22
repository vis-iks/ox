import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxCommandPalette, OxCommandPaletteEmpty, OxCommandPaletteFooter, OxCommandPaletteItem, type PalettePick } from './command-palette';
import { type PaletteGroup, filterGroups, highlightParts, paletteKeyTarget, paletteSections } from './command-palette-model';

const GROUPS: readonly PaletteGroup[] = [
  { id: 'pages', label: 'Pages', items: [
    { id: 'mail', label: 'Mail', detail: 'Three-pane mailbox', icon: 'pi-envelope', href: '/mail' },
    { id: 'calendar', label: 'Calendar', detail: 'Day and week views', href: '/calendar' },
  ] },
  { id: 'commands', label: 'Commands', items: [
    { id: 'dark', label: 'Switch to dark', keywords: ['theme', 'appearance'], shortcut: ['Ctrl', 'D'] },
    { id: 'cafe', label: 'Café menu' },
  ] },
];

describe('command palette model', () => {
  it('ranks label starts first, finds detail and keywords, ignores case and accents, needs every word', () => {
    expect(filterGroups(GROUPS, 'cal').flatMap((group) => group.items.map((item) => item.id))).toEqual(['calendar']);
    expect(filterGroups(GROUPS, 'theme').flatMap((group) => group.items.map((item) => item.id))).toEqual(['dark']);
    expect(filterGroups(GROUPS, 'CAFE').flatMap((group) => group.items.map((item) => item.id))).toEqual(['cafe']);
    expect(filterGroups(GROUPS, 'mail week')).toEqual([]);
    expect(filterGroups(GROUPS, '  ')).toBe(GROUPS);
  });

  it('numbers rows across groups and cuts after a limit', () => {
    expect(paletteSections(GROUPS).map((section) => section.rows.map((row) => row.index))).toEqual([[0, 1], [2, 3]]);
    expect(paletteSections(GROUPS, 3).map((section) => section.rows.length)).toEqual([2, 1]);
    expect(paletteSections(GROUPS, 2).map((section) => section.id)).toEqual(['pages']);
  });

  it('cuts a label into marked pieces that join back', () => {
    expect(highlightParts('Calendar', 'al')).toEqual([{ text: 'C', match: false }, { text: 'al', match: true }, { text: 'endar', match: false }]);
    expect(highlightParts('Café', 'cafe').map((part) => part.match)).toEqual([true]);
    expect(highlightParts('Mail', '').map((part) => part.text).join('')).toBe('Mail');
  });

  it('walks with wrapping', () => {
    expect([paletteKeyTarget(0, 3, 'ArrowUp'), paletteKeyTarget(2, 3, 'ArrowDown'), paletteKeyTarget(1, 3, 'End'), paletteKeyTarget(1, 3, 'x'), paletteKeyTarget(0, 0, 'ArrowDown')]).toEqual([2, 0, 2, null, null]);
  });
});

@Component({
  imports: [OxCommandPalette],
  template: `<button id="before">before</button><ox-command-palette [(visible)]="open" [groups]="groups" [recent]="recent" [batch]="batch()" [inline]="inline" [filter]="filter()" [loading]="loading()" showCount (onPick)="picks.push($event)" (onClose)="closes = closes + 1" (onSearch)="searches.push($event)" />`,
})
class Host {
  readonly open = signal(true);
  readonly groups = GROUPS;
  recent = [{ id: 'old', label: 'Old thing' }];
  readonly batch = signal<number | null>(null);
  readonly filter = signal(true);
  readonly loading = signal(false);
  inline = false;
  readonly picks: PalettePick[] = [];
  readonly searches: string[] = [];
  closes = 0;
}

const key = (target: Element, name: string, init: KeyboardEventInit = {}): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
};

describe('OxCommandPalette', () => {
  const setup = async (inline = false, open = true) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.inline = inline;
    fixture.componentInstance.open.set(open);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = (): HTMLInputElement => root.querySelector('input')!;
    const type = async (value: string): Promise<void> => {
      input().value = value;
      input().dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const labels = (): string[] => [...root.querySelectorAll('[role="option"] .ox-command-palette-label')].map((label) => label.textContent!.trim());
    return { fixture, root, input, type, labels };
  };

  it('is a dialog with a combobox and a listbox, recent items first while nothing is typed', async () => {
    const { root, input, labels } = await setup();
    expect(root.querySelector('[role="dialog"]')?.getAttribute('aria-modal')).toBe('true');
    expect(input().getAttribute('role')).toBe('combobox');
    expect(root.querySelector('[role="listbox"]')).not.toBeNull();
    expect(labels()).toEqual(['Old thing', 'Mail', 'Calendar', 'Switch to dark', 'Café menu']);
    expect(root.querySelector('[role="option"]')?.getAttribute('aria-selected')).toBe('true');
    expect(input().getAttribute('aria-activedescendant')).toBe(root.querySelector('[role="option"]')!.id);
  });

  it('filters while typing, marks the match, reports the text and says when nothing matches', async () => {
    const { fixture, root, type, labels } = await setup();
    await type('cal');
    expect(labels()).toEqual(['Calendar']);
    expect(root.querySelector('mark')?.textContent).toBe('Cal');
    expect(fixture.componentInstance.searches.at(-1)).toBe('cal');
    expect(root.querySelector('[role="status"]')?.textContent).toBe('1 results');
    await type('zzz');
    expect(root.querySelector('.ox-command-palette-empty')?.textContent).toBe('Nothing matches “zzz”.');
  });

  it('links items with an href, and a plain click reports the pick and closes', async () => {
    const { fixture, root } = await setup();
    const link = root.querySelector<HTMLAnchorElement>('a[role="option"]')!;
    expect(link.getAttribute('href')).toBe('/mail');
    fixture.componentInstance.picks.length = 0;
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.picks.map((pick) => [pick.item.id, pick.newTab])).toEqual([['mail', false]]);
    expect(fixture.componentInstance.open()).toBe(false);
    expect(fixture.componentInstance.closes).toBe(1);
  });

  it('walks with the arrows, picks with Enter, and Escape closes', async () => {
    const { fixture, root, input } = await setup();
    fixture.componentInstance.recent = [];
    await fixture.whenStable();
    key(input(), 'ArrowDown');
    key(input(), 'ArrowDown');
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="option"]')[2].getAttribute('aria-selected')).toBe('true');
    key(input(), 'Enter');
    await fixture.whenStable();
    expect(fixture.componentInstance.picks.at(-1)?.item.id).toBeDefined();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    key(root.querySelector('input')!, 'Escape');
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(false);
    expect(root.querySelector('[role="dialog"]')).toBeNull();
  });

  it('gives focus back to where it was when the dialog closes', async () => {
    const { fixture, root } = await setup(false, false);
    const before = root.querySelector<HTMLElement>('#before')!;
    before.focus();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector('input'));
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.activeElement).toBe(before));
  });

  it('shows more in batches and reports it, and says when it is loading', async () => {
    const { fixture, root, labels } = await setup();
    fixture.componentInstance.recent = [];
    fixture.componentInstance.batch.set(2);
    await fixture.whenStable();
    expect(labels()).toHaveLength(2);
    root.querySelector<HTMLElement>('.ox-command-palette-more button')!.click();
    await fixture.whenStable();
    expect(labels()).toHaveLength(4);
    expect(root.querySelector('.ox-command-palette-more')).toBeNull();
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(root.querySelector('[role="listbox"]')?.getAttribute('aria-busy')).toBe('true');
    expect(root.querySelector('.ox-command-palette-loading')?.textContent).toContain('Searching…');
  });

  it('works inline, without a dialog or a backdrop', async () => {
    const { root, input, type, labels } = await setup(true, false);
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('.ox-command-palette-mask')).toBeNull();
    expect(labels().length).toBeGreaterThan(0);
    await type('mail');
    expect(labels()).toEqual(['Mail']);
    key(input(), 'Escape');
  });
});

@Component({
  imports: [OxCommandPalette, OxCommandPaletteItem, OxCommandPaletteEmpty, OxCommandPaletteFooter],
  template: `
    <ox-command-palette inline [groups]="groups" [(query)]="query">
      <ng-template oxCommandPaletteItem let-item let-active="active"><b class="mine">{{ item.label }}{{ active ? '*' : '' }}</b></ng-template>
      <ng-template oxCommandPaletteEmpty let-query><i class="none">no {{ query }}</i></ng-template>
      <ng-template oxCommandPaletteFooter><u class="foot">my footer</u></ng-template>
    </ox-command-palette>
  `,
})
class SlotHost {
  readonly groups = GROUPS;
  readonly query = signal('');
}

describe('OxCommandPalette slots', () => {
  it('draws items, the empty state and the footer from templates', async () => {
    const fixture = TestBed.createComponent(SlotHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect([...root.querySelectorAll('.mine')].map((item) => item.textContent)).toEqual(['Mail*', 'Calendar', 'Switch to dark', 'Café menu']);
    expect(root.querySelector('.foot')?.textContent).toBe('my footer');
    fixture.componentInstance.query.set('qqq');
    await fixture.whenStable();
    expect(root.querySelector('.none')?.textContent).toBe('no qqq');
  });
});
