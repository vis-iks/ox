import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxReactionPicker, OxReactions } from './reactions';
import { type Reaction, type ReactionEvent, hasReacted, withReaction } from './reactions-model';

const REACTIONS: readonly Reaction[] = [
  { emoji: '👍', count: 3, mine: false, people: ['Ada', 'Bo', 'Cy'] },
  { emoji: '❤️', count: 1, mine: true },
];

describe('withReaction', () => {
  it('counts up and down in place, adds a new one at the end and drops one nobody gives any more', () => {
    expect(withReaction(REACTIONS, { emoji: '👍', on: true })).toEqual([{ ...REACTIONS[0], count: 4, mine: true }, REACTIONS[1]]);
    expect(withReaction(REACTIONS, { emoji: '❤️', on: false })).toEqual([REACTIONS[0]]);
    expect(withReaction(REACTIONS, { emoji: '🎉', on: true }).at(-1)).toEqual({ emoji: '🎉', count: 1, mine: true });
  });

  it('changes nothing when the viewer already did', () => {
    expect(withReaction(REACTIONS, { emoji: '❤️', on: true })).toBe(REACTIONS);
    expect(withReaction([], { emoji: '👍', on: false })).toEqual([]);
    expect(hasReacted(REACTIONS, '👍')).toBe(false);
  });
});

describe('OxReactions', () => {
  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxReactions);
    for (const [name, value] of Object.entries({ reactions: REACTIONS, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, chips: [...host.querySelectorAll('button')] };
  }

  it('shows a count above one, who reacted, and which are the viewer’s', () => {
    const { host, chips } = render({ pt: { root: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.getAttribute('aria-label')).toBe('Reactions');
    expect(chips.map((chip) => chip.textContent?.replace(/\s/g, ''))).toEqual(['👍3', '❤️']);
    expect(chips.map((chip) => chip.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(chips.map((chip) => chip.getAttribute('aria-label'))).toEqual(['👍 3', '❤️ 1']);
    expect(chips.map((chip) => chip.title)).toEqual(['Ada, Bo, Cy', '']);
  });

  it('reports giving one and taking one back, and neither when disabled', () => {
    const { fixture, chips } = render();
    const seen: ReactionEvent[] = [];
    fixture.componentInstance.onReact.subscribe((event) => seen.push(event));
    chips.forEach((chip) => chip.click());
    expect(seen).toEqual([{ emoji: '👍', on: true }, { emoji: '❤️', on: false }]);
    expect(render({ disabled: true }).chips.every((chip) => chip.disabled)).toBe(true);
  });

  it('speaks from the translation, also when it changes', () => {
    const { host, chips } = render();
    TestBed.inject(Optimus).setTranslation({ aria: { oxReactionsLabel: 'Reacties', oxReactionsReaction: '{count} keer {emoji}' } } as never);
    TestBed.tick();
    expect(host.getAttribute('aria-label')).toBe('Reacties');
    expect(chips[0].getAttribute('aria-label')).toBe('3 keer 👍');
  });
});

describe('OxReactionPicker', () => {
  it('opens the emoji, marks the viewer’s and reports the pick', async () => {
    const fixture = TestBed.createComponent(OxReactionPicker);
    document.body.append(fixture.nativeElement);
    fixture.componentRef.setInput('reactions', REACTIONS);
    fixture.componentRef.setInput('options', ['👍', '❤️']);
    const seen: ReactionEvent[] = [];
    fixture.componentInstance.onReact.subscribe((event) => seen.push(event));
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('React');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    button.click();
    await fixture.whenStable();
    const options = [...document.querySelectorAll<HTMLButtonElement>('.ox-reaction-picker-option')];
    expect(options.map((option) => option.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    options[0].click();
    expect(seen).toEqual([{ emoji: '👍', on: true }]);
    fixture.destroy();
  });
});
