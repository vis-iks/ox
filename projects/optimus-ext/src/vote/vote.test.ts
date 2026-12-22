import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxVote, VOTE_TRANSLATION_KEYS, nextVote, type VoteEvent, type VoteValue } from './vote';

function render(inputs: Record<string, unknown>): { host: HTMLElement; votes: VoteValue[]; events: VoteEvent[]; up: HTMLButtonElement; down: HTMLButtonElement; score: HTMLElement } {
  const fixture = TestBed.createComponent(OxVote);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  const events: VoteEvent[] = [];
  fixture.componentInstance.onVote.subscribe((event) => events.push(event));
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const [up, down] = Array.from(host.querySelectorAll<HTMLButtonElement>('button'));
  return { host, get votes() {
      return events.map((e) => e.vote);
    },
    events, up, down, score: host.querySelector('.ox-vote-score') as HTMLElement };
}

describe('OxVote', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('takes a vote back when its own arrow is pressed again', () => {
    expect(nextVote(0, 1)).toBe(1);
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(1, -1)).toBe(-1);
    expect(nextVote(-1, -1)).toBe(0);
  });

  it('shows the score and the vote as given, and emits the next vote on a click', () => {
    const view = render({ score: 12, vote: 1, locale: 'en' });
    expect(view.score.textContent).toBe('12');
    view.up.click();
    view.down.click();
    expect(view.votes).toEqual([0, -1]);
    expect(view.events[0].originalEvent).toBeInstanceOf(Event);
    expect(view.score.textContent).toBe('12');
  });

  it('marks each arrow as a toggle with aria-pressed', () => {
    const { up, down } = render({ score: 1, vote: -1 });
    expect(up.getAttribute('aria-pressed')).toBe('false');
    expect(down.getAttribute('aria-pressed')).toBe('true');
  });

  it('presses with the keyboard like any button', () => {
    const view = render({ score: 1 });
    expect(view.up.tagName).toBe('BUTTON');
    expect(view.up.getAttribute('type')).toBe('button');
    view.up.focus();
    expect(document.activeElement).toBe(view.up);
    view.up.click();
    expect(view.votes).toEqual([1]);
  });

  it('does not emit when disabled', () => {
    const view = render({ score: 1, disabled: true });
    expect(view.up.disabled).toBe(true);
    view.up.click();
    expect(view.votes).toEqual([]);
  });

  it('stops the click from reaching a link around it', () => {
    const view = render({ score: 1 });
    const parent = vi.fn();
    view.host.parentElement?.addEventListener('click', parent);
    view.up.click();
    expect(parent).not.toHaveBeenCalled();
  });

  it('writes a big score compactly in its locale, with the exact number in the group name', () => {
    const { host, score } = render({ score: 1234, locale: 'en' });
    expect(score.textContent).toBe('1.2K');
    expect(host.getAttribute('role')).toBe('group');
    expect(host.getAttribute('aria-label')).toBe('Score 1,234');
  });

  it('formats with the formatter it is given', () => {
    const { score, host } = render({ score: 5, formatter: (n: number, compact: boolean) => (compact ? `~${n}` : `${n} points`) });
    expect(score.textContent).toBe('~5');
    expect(host.getAttribute('aria-label')).toBe('Score 5 points');
  });

  it('has the up and down names in English, and the classes of its state', () => {
    const { host, up, down, score } = render({ score: 3, vote: 1, orientation: 'horizontal' });
    expect(up.getAttribute('aria-label')).toBe('Upvote');
    expect(down.getAttribute('aria-label')).toBe('Downvote');
    expect(host.classList).toContain('ox-vote');
    expect(host.classList).toContain('ox-vote-horizontal');
    expect(up.classList).toContain('ox-vote-button-active');
    expect(down.classList).not.toContain('ox-vote-button-active');
    expect(score.classList).toContain('ox-vote-score-up');
  });

  it('passes attributes through to the score and the buttons with pt', () => {
    const { score, up } = render({ score: 1, pt: { score: { 'data-test': 'score' }, button: { 'data-test': 'arrow' } } });
    expect(score.getAttribute('data-test')).toBe('score');
    expect(up.getAttribute('data-test')).toBe('arrow');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [VOTE_TRANSLATION_KEYS.up]: 'Upvoten', [VOTE_TRANSLATION_KEYS.score]: 'Score {score}!' } } as never);
    const fixture = TestBed.createComponent(OxVote);
    fixture.componentRef.setInput('score', 2);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Upvoten');
    expect(host.getAttribute('aria-label')).toBe('Score 2!');

    config.setTranslation({ aria: { [VOTE_TRANSLATION_KEYS.up]: 'Omhoog', [VOTE_TRANSLATION_KEYS.score]: 'Stand {score}' } } as never);
    fixture.detectChanges();
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Omhoog');
    expect(host.getAttribute('aria-label')).toBe('Stand 2');
  });
});
