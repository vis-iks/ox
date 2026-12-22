import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type KanbanCard, type KanbanColumn, type KanbanMove, applyKanbanMove } from './kanban-model';
import { OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty } from './kanban';

const COLUMNS: readonly KanbanColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing', wipLimit: 2 },
  { id: 'done', title: 'Done' },
];
const CARDS: readonly KanbanCard[] = [
  { id: 'a', columnId: 'todo', title: 'Alpha', key: 'K-1', tags: ['x'], assignee: 'Robin Vermeulen' },
  { id: 'b', columnId: 'todo', title: 'Beta' },
  { id: 'c', columnId: 'doing', title: 'Gamma' },
  { id: 'd', columnId: 'doing', title: 'Delta' },
];

@Component({
  imports: [OxKanban],
  template: `<ox-kanban [columns]="columns" [cards]="cards()" [selectedId]="selected()" [(collapsed)]="collapsed" (onMove)="move($event)" (onSelect)="selected.set($event)" />`,
})
class Board {
  readonly columns = COLUMNS;
  readonly cards = signal(CARDS);
  readonly selected = signal<string | null>(null);
  readonly collapsed = signal<readonly string[]>([]);
  readonly moves: KanbanMove[] = [];
  move(move: KanbanMove): void {
    this.moves.push(move);
    this.cards.update((list) => applyKanbanMove(list, move));
  }
}

@Component({
  imports: [OxKanban, OxKanbanCard, OxKanbanColumnHeader, OxKanbanEmpty],
  template: `
    <ox-kanban [columns]="columns" [cards]="cards" (onMove)="moves.push($event)">
      <ng-template oxKanbanCard let-card let-index="index"><em class="mine">{{ index }}:{{ card.title }}</em></ng-template>
      <ng-template oxKanbanColumnHeader let-column><b class="head">{{ column.column.title }} ({{ column.count }}) {{ column.wipText }}</b></ng-template>
      <ng-template oxKanbanEmpty let-text="text"><i class="nothing">{{ text }}!</i></ng-template>
    </ox-kanban>
  `,
})
class Slots {
  readonly columns = COLUMNS;
  readonly cards = CARDS;
  readonly moves: KanbanMove[] = [];
}

function key(target: Element, init: KeyboardEventInit): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

describe('OxKanban', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function board() {
    const fixture = TestBed.createComponent(Board);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, cards: () => [...host.querySelectorAll<HTMLElement>('[role="option"]')] };
  }

  it('draws columns, cards, counts and the limit state in words', () => {
    const { host, cards } = board();
    expect(host.querySelector('ox-kanban')?.classList.contains('ox-kanban')).toBe(true);
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Board');
    expect([...host.querySelectorAll('h3')].map((h) => h.textContent?.trim())).toEqual(['To do', 'Doing', 'Done']);
    expect([...host.querySelectorAll('.ox-kanban-count')].map((c) => c.textContent)).toEqual(['2', '2 /2', '0']);
    expect(host.querySelector('.ox-kanban-limit')?.textContent?.trim()).toBe('At limit');
    expect(host.querySelectorAll('[role="listbox"]')).toHaveLength(3);
    expect(cards().map((c) => c.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['K-1AlphaxRV', 'Beta', 'Gamma', 'Delta']);
    expect(host.querySelector('.ox-kanban-empty')?.textContent).toBe('No cards — drop one here');
    expect(cards().map((c) => c.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('moves a card with Ctrl+Arrow, emits it and says where it went', async () => {
    const { fixture, host, cards } = board();
    key(cards()[1], { key: 'ArrowRight', ctrlKey: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.moves).toEqual([{ cardId: 'b', fromColumn: 'todo', toColumn: 'doing', fromIndex: 1, toIndex: 1 }]);
    await new Promise((resolve) => setTimeout(resolve, 80));
    fixture.detectChanges();
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Moved Beta to Doing, position 2 of 3.');
    // Focus follows the card to its new place.
    expect(document.activeElement === null || host.contains(document.activeElement)).toBe(true);
    key(cards()[0], { key: 'ArrowLeft', ctrlKey: true });
    expect(fixture.componentInstance.moves).toHaveLength(1);
  });

  it('moves focus with the arrows and selects with Enter', () => {
    const { fixture, cards } = board();
    cards()[0].focus();
    key(cards()[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cards()[1]);
    // Right goes to the next column at the same height.
    key(cards()[1], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cards()[3]);
    key(cards()[3], { key: 'Enter' });
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('d');
    expect(cards().map((c) => c.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false', 'true']);
    expect(cards().map((c) => c.tabIndex)).toEqual([-1, -1, -1, 0]);
  });

  it('opens Move to… with M and moves to the end of the other column', () => {
    const { fixture, cards } = board();
    key(cards()[0], { key: 'm' });
    fixture.detectChanges();
    const items = [...document.body.querySelectorAll<HTMLElement>('.p-menu-item-link')];
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Move to Doing', 'Move to Done', 'Move up', 'Move down']);
    items[1].click();
    expect(fixture.componentInstance.moves).toEqual([{ cardId: 'a', fromColumn: 'todo', toColumn: 'done', fromIndex: 0, toIndex: 0 }]);
  });

  it('collapses a column from its button and takes its cards off the page', () => {
    const { fixture, host, cards } = board();
    host.querySelectorAll<HTMLButtonElement>('.ox-kanban-toggle button')[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.collapsed()).toEqual(['todo']);
    expect(cards().map((c) => c.getAttribute('data-card-id'))).toEqual(['c', 'd']);
    expect(host.querySelector('.ox-kanban-column-collapsed')).not.toBeNull();
  });

  it('refuses a drop over the limit only with enforceWip', () => {
    const fixture = TestBed.createComponent(OxKanban);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('cards', CARDS);
    fixture.detectChanges();
    const enter = (fixture.componentInstance as unknown as { canEnter: (drag: { data: string }, drop: { data: string }) => boolean }).canEnter;
    expect(enter({ data: 'a' }, { data: 'doing' })).toBe(true);
    fixture.componentRef.setInput('enforceWip', true);
    expect(enter({ data: 'a' }, { data: 'doing' })).toBe(false);
    expect(enter({ data: 'c' }, { data: 'doing' })).toBe(true);
    expect(enter({ data: 'c' }, { data: 'done' })).toBe(true);
  });

  it('replaces only the part a slot draws; the card keeps its role, keys and drag', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const cards = [...host.querySelectorAll<HTMLElement>('[role="option"]')];
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['0:Alpha', '1:Beta', '0:Gamma', '1:Delta']);
    expect(host.querySelector('.ox-kanban-card-title')).toBeNull();
    expect(cards[0].classList.contains('cdk-drag')).toBe(true);
    expect([...host.querySelectorAll('.head')].map((e) => e.textContent)).toEqual(['To do (2) ', 'Doing (2) At limit', 'Done (0) ']);
    expect(host.querySelector('h3')).toBeNull();
    // The collapse button is still the component's and still has its name.
    expect(host.querySelector('.ox-kanban-toggle button')?.getAttribute('aria-label')).toBe('Collapse To do');
    expect(host.querySelector('.nothing')?.textContent).toBe('No cards — drop one here!');
    expect(host.querySelector('section')?.getAttribute('aria-label')).toBe('To do');
    key(cards[0], { key: 'ArrowRight', ctrlKey: true });
    expect(fixture.componentInstance.moves).toHaveLength(1);
  });

  it('passes attributes to its elements and takes its words from the translation', () => {
    const fixture = TestBed.createComponent(OxKanban);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('cards', CARDS);
    fixture.componentRef.setInput('pt', { root: { 'data-x': 'y' }, card: { 'data-card': 'z' } });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="option"]')?.getAttribute('data-card')).toBe('z');
    TestBed.inject(Optimus).setTranslation({ oxKanbanAtLimit: 'Bij de limiet', aria: { oxKanbanLabel: 'Bord' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('.ox-kanban-limit')?.textContent?.trim()).toBe('Bij de limiet');
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Bord');
  });
});
