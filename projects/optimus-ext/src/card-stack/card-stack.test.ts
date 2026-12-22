import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { vi } from 'vitest';
import { CARD_STACK_TRANSLATION_KEYS, OxCardStack, type CardDecided } from './card-stack';

interface Item {
  readonly id: string;
  readonly name: string;
}

const ITEMS: readonly Item[] = [
  { id: 'a', name: 'Ann' },
  { id: 'b', name: 'Ben' },
  { id: 'c', name: 'Cy' },
  { id: 'd', name: 'Di' },
];

@Component({
  imports: [OxCardStack],
  template: `
    <ox-card-stack
      [items]="items()"
      [trackBy]="id"
      ariaLabel="People"
      [pt]="{ card: { 'data-test': 'card' } }"
      (decided)="decided.push($event)"
    >
      <ng-template let-item let-top="top"
        ><b class="body" [class.top]="top">{{ item.name }}</b></ng-template
      >
      <p empty [textContent]="'All done'"></p>
    </ox-card-stack>
  `,
})
class Host {
  readonly items = signal<readonly Item[]>(ITEMS);
  readonly decided: CardDecided<Item>[] = [];
  readonly id = (item: Item): string => item.id;
}

function setup(): { fixture: ComponentFixture<Host>; el: HTMLElement; stack: HTMLElement } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, stack: el.querySelector('.ox-card-stack-stack') as HTMLElement };
}

function key(stack: HTMLElement, name: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  stack.dispatchEvent(event);
  return event;
}

describe('OxCardStack', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.useRealTimers());

  it('is a focusable group named by ariaLabel, described by a hint, and shows at most three cards', () => {
    const { el, stack } = setup();
    expect(stack.getAttribute('role')).toBe('group');
    expect(stack.getAttribute('tabindex')).toBe('0');
    expect(stack.getAttribute('aria-label')).toBe('People');
    const hint = el.querySelector('.ox-card-stack-hint') as HTMLElement;
    expect(stack.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.textContent).toContain('arrow keys');
    const cards = el.querySelectorAll('.ox-card-stack-card');
    expect(cards).toHaveLength(3);
    expect(cards[0].classList).toContain('ox-card-stack-card-top');
    expect(cards[0].getAttribute('aria-hidden')).toBeNull();
    expect(cards[1].getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('.body.top')?.textContent).toBe('Ann');
  });

  it('decides with the arrow keys after the card has left', () => {
    vi.useFakeTimers();
    const { fixture, el, stack } = setup();
    const event = key(stack, 'ArrowRight');
    expect(event.defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(el.querySelector('.ox-card-stack-card-flying')).not.toBeNull();
    vi.advanceTimersByTime(300);
    expect(fixture.componentInstance.decided).toEqual([{ item: ITEMS[0], decision: 'like' }]);
    key(stack, 'ArrowLeft');
    vi.advanceTimersByTime(300);
    key(stack, 'ArrowUp');
    vi.advanceTimersByTime(300);
    expect(fixture.componentInstance.decided.map((d) => d.decision)).toEqual(['like', 'nope', 'super']);
  });

  it('ignores other keys and a second decision while a card is flying', () => {
    vi.useFakeTimers();
    const { fixture, stack } = setup();
    expect(key(stack, 'Enter').defaultPrevented).toBe(false);
    key(stack, 'ArrowRight');
    key(stack, 'ArrowRight');
    vi.advanceTimersByTime(300);
    expect(fixture.componentInstance.decided).toHaveLength(1);
  });

  it('decides on a drag far enough, and springs back on a short one', () => {
    vi.useFakeTimers();
    const { fixture, el } = setup();
    const card = el.querySelector('.ox-card-stack-card-top') as HTMLElement;
    const pointer = (type: string, x: number, y: number): void => {
      card.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true }));
    };
    card.setPointerCapture = () => undefined;
    pointer('pointerdown', 0, 0);
    vi.advanceTimersByTime(100);
    pointer('pointermove', 3, 0);
    pointer('pointerup', 3, 0);
    vi.advanceTimersByTime(300);
    expect(fixture.componentInstance.decided).toHaveLength(0);
    expect(card.style.transform).toContain('translate(0px, 0px)');

    pointer('pointerdown', 0, 0);
    vi.advanceTimersByTime(100);
    pointer('pointermove', -400, 0);
    pointer('pointerup', -400, 0);
    vi.advanceTimersByTime(300);
    expect(fixture.componentInstance.decided).toEqual([{ item: ITEMS[0], decision: 'nope' }]);
  });

  it('shows the empty content when there are no items', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.items.set([]);
    fixture.detectChanges();
    expect(el.querySelector('.ox-card-stack-empty')?.textContent).toContain('All done');
    expect(el.querySelectorAll('.ox-card-stack-card')).toHaveLength(0);
  });

  it('stamps in English by default and takes its texts from the inputs or from Optimus translation', () => {
    const { fixture, el } = setup();
    const stamps = (): string[] => Array.from(el.querySelectorAll('.ox-card-stack-stamp')).map((s) => s.textContent ?? '');
    expect(stamps()).toEqual(['LIKE', 'NOPE', 'SUPER']);

    const config = TestBed.inject(Optimus);
    config.setTranslation({
      [CARD_STACK_TRANSLATION_KEYS.like]: 'LEUK',
      aria: { [CARD_STACK_TRANSLATION_KEYS.keys]: 'Gebruik de pijltjestoetsen' },
    } as never);
    fixture.detectChanges();
    expect(stamps()[0]).toBe('LEUK');
    expect((el.querySelector('.ox-card-stack-hint') as HTMLElement).textContent).toBe('Gebruik de pijltjestoetsen');
  });

  it('passes attributes through to an element with pt', () => {
    const { el } = setup();
    expect(el.querySelector('.ox-card-stack-card')?.getAttribute('data-test')).toBe('card');
    expect(el.querySelector('ox-card-stack')?.classList).toContain('ox-card-stack');
  });
});
