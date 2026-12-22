import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { vi } from 'vitest';
import { MATCH_PAIRS_TRANSLATION_KEYS, OxMatchPairs, type OxMatchPair, type OxMatchPairsMatch, type OxMatchPairsMiss } from './match-pairs';
import { MatchPairsClasses } from './match-pairs-style';

const PAIRS: readonly OxMatchPair[] = [
  { id: 'a', left: 'appel', right: 'apple' },
  { id: 'b', left: 'brood', right: 'bread' },
  { id: 'c', left: 'kaas', right: 'cheese' },
];

@Component({
  imports: [OxMatchPairs],
  template: `
    <ox-match-pairs
      [pairs]="pairs"
      [rightOrder]="order()"
      [numbered]="numbered()"
      [disabled]="disabled()"
      leftLabel="Dutch"
      rightLabel="English"
      [pt]="{ item: { 'data-test': 'item' } }"
      (onMatch)="matches.push($event)"
      (onMiss)="misses.push($event)"
      (onComplete)="done.push($event.mistakes)"
    />
  `,
})
class Host {
  pairs = PAIRS;
  readonly order = signal<readonly string[] | null>(['c', 'a', 'b']);
  readonly numbered = signal(false);
  readonly disabled = signal(false);
  readonly matches: OxMatchPairsMatch[] = [];
  readonly misses: OxMatchPairsMiss[] = [];
  readonly done: number[] = [];
}

function setup(): { fixture: ComponentFixture<Host>; el: HTMLElement } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

const item = (el: HTMLElement, side: 'left' | 'right', text: string): HTMLButtonElement =>
  [...el.querySelectorAll<HTMLButtonElement>(`.ox-match-pairs-item[data-side="${side}"]`)].find((b) => b.textContent?.includes(text))!;

function click(fixture: ComponentFixture<Host>, button: HTMLButtonElement): void {
  button.click();
  fixture.detectChanges();
}

function key(target: HTMLElement, name: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('OxMatchPairs', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.useRealTimers());

  it('shows two named columns, the right one in rightOrder, and passes pt through', () => {
    const { el } = setup();
    const lists = el.querySelectorAll('ul');
    expect(lists[0].getAttribute('aria-label')).toBe('Dutch');
    expect(lists[1].getAttribute('aria-label')).toBe('English');
    expect([...lists[1].querySelectorAll('.ox-match-pairs-text')].map((n) => n.textContent)).toEqual(['cheese', 'apple', 'bread']);
    expect(el.querySelector('[data-test="item"]')).not.toBeNull();
    expect(el.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Match the pairs');
  });

  it('matches in either order: both turn success and leave play', () => {
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'appel'));
    expect(item(el, 'left', 'appel').getAttribute('aria-pressed')).toBe('true');
    expect(item(el, 'left', 'appel').classList).toContain(MatchPairsClasses.itemSelected);
    click(fixture, item(el, 'right', 'apple'));
    expect(fixture.componentInstance.matches).toEqual([{ leftId: 'a', rightId: 'a', pair: PAIRS[0] }]);
    for (const b of [item(el, 'left', 'appel'), item(el, 'right', 'apple')]) {
      expect(b.classList).toContain(MatchPairsClasses.itemSuccess);
      expect(b.disabled).toBe(true);
    }
    click(fixture, item(el, 'right', 'bread'));
    click(fixture, item(el, 'left', 'brood'));
    expect(fixture.componentInstance.matches.map((m) => m.leftId)).toEqual(['a', 'b']);
  });

  it('flashes a wrong pick danger, lets go, counts it and tells onMiss', () => {
    vi.useFakeTimers();
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'appel'));
    click(fixture, item(el, 'right', 'bread'));
    expect(fixture.componentInstance.misses).toEqual([{ leftId: 'a', rightId: 'b' }]);
    expect(item(el, 'left', 'appel').classList).toContain(MatchPairsClasses.itemDanger);
    expect(item(el, 'right', 'bread').classList).toContain(MatchPairsClasses.itemDanger);
    expect(el.querySelector('[role="status"]')?.textContent).toBe('appel and bread do not match. Wrong tries: 1');
    vi.advanceTimersByTime(700);
    fixture.detectChanges();
    expect(el.querySelector(`.${MatchPairsClasses.itemDanger}`)).toBeNull();
    expect(item(el, 'left', 'appel').disabled).toBe(false);
  });

  it('completes with the number of mistakes, and announces it', () => {
    vi.useFakeTimers();
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'appel'));
    click(fixture, item(el, 'right', 'cheese'));
    for (const [l, r] of [['appel', 'apple'], ['brood', 'bread'], ['kaas', 'cheese']]) {
      click(fixture, item(el, 'left', l));
      click(fixture, item(el, 'right', r));
    }
    expect(fixture.componentInstance.done).toEqual([1]);
    expect(el.querySelector('[role="status"]')?.textContent).toBe('kaas and cheese match. Every pair is matched.');
  });

  it('announces a pick, and a right match', () => {
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'brood'));
    expect(el.querySelector('[role="status"]')?.textContent).toBe('brood picked. Now pick its pair.');
    click(fixture, item(el, 'right', 'bread'));
    expect(el.querySelector('[role="status"]')?.textContent).toBe('brood and bread match.');
    expect(item(el, 'left', 'brood').textContent).toContain('matched');
  });

  it('picking the selected item again, or one on the same side, changes the pick', () => {
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'appel'));
    click(fixture, item(el, 'left', 'appel'));
    expect(el.querySelector(`.${MatchPairsClasses.itemSelected}`)).toBeNull();
    click(fixture, item(el, 'left', 'appel'));
    click(fixture, item(el, 'left', 'kaas'));
    expect(item(el, 'left', 'kaas').classList).toContain(MatchPairsClasses.itemSelected);
    expect(item(el, 'left', 'appel').classList).not.toContain(MatchPairsClasses.itemSelected);
  });

  it('treats right items with the same text as interchangeable', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.pairs = [
      { id: 'x', left: 'jij', right: 'you' },
      { id: 'y', left: 'u', right: 'You' },
    ];
    fixture.componentInstance.order.set(null);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    click(fixture, item(el, 'left', 'jij'));
    click(fixture, el.querySelectorAll<HTMLButtonElement>('[data-side="right"]')[1]);
    expect(fixture.componentInstance.matches).toHaveLength(1);
    expect(fixture.componentInstance.matches[0]).toMatchObject({ leftId: 'x', rightId: 'y' });
  });

  it('moves focus with the arrow keys, skipping matched items', () => {
    const { fixture, el } = setup();
    click(fixture, item(el, 'left', 'brood'));
    click(fixture, item(el, 'right', 'bread'));
    const first = item(el, 'left', 'appel');
    first.focus();
    expect(key(first, 'ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item(el, 'left', 'kaas'));
    key(document.activeElement as HTMLElement, 'ArrowUp');
    expect(document.activeElement).toBe(first);
    key(first, 'ArrowRight');
    expect(document.activeElement).toBe(el.querySelectorAll('[data-side="right"]')[0]);
    key(document.activeElement as HTMLElement, 'ArrowLeft');
    expect(document.activeElement).toBe(first);
  });

  it('picks with 1-9 and 0 when numbered, and ignores them otherwise', () => {
    const { fixture, el } = setup();
    key(item(el, 'left', 'appel'), '1');
    fixture.detectChanges();
    expect(el.querySelector(`.${MatchPairsClasses.itemSelected}`)).toBeNull();
    fixture.componentInstance.numbered.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.ox-match-pairs-key')?.textContent).toBe('1');
    key(item(el, 'left', 'appel'), '1');
    fixture.detectChanges();
    expect(item(el, 'left', 'appel').classList).toContain(MatchPairsClasses.itemSelected);
    key(item(el, 'left', 'appel'), '5');
    fixture.detectChanges();
    expect(fixture.componentInstance.matches.map((m) => m.rightId)).toEqual(['a']);
  });

  it('does nothing while disabled', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(item(el, 'left', 'appel').disabled).toBe(true);
    key(item(el, 'left', 'appel'), 'ArrowDown');
    expect(document.activeElement).not.toBe(item(el, 'left', 'kaas'));
  });

  it('takes its spoken texts from Optimus translation, live', () => {
    const { fixture, el } = setup();
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [MATCH_PAIRS_TRANSLATION_KEYS.picked]: '{item} gekozen.', [MATCH_PAIRS_TRANSLATION_KEYS.label]: 'Koppel' } } as never);
    fixture.detectChanges();
    click(fixture, item(el, 'left', 'appel'));
    expect(el.querySelector('[role="status"]')?.textContent).toBe('appel gekozen.');
    expect(el.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Koppel');
    config.setTranslation({ aria: { [MATCH_PAIRS_TRANSLATION_KEYS.picked]: '{item} chosen.' } } as never);
    click(fixture, item(el, 'left', 'kaas'));
    expect(el.querySelector('[role="status"]')?.textContent).toBe('kaas chosen.');
  });
});
