import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxTranscript, TRANSCRIPT_TRANSLATION_KEYS, formatTranscriptTime, transcriptCueAt } from './transcript';

const CUES = [
  { start: 0, text: 'Welcome' },
  { start: 12, end: 20, text: 'First step' },
  { start: 65, text: 'Second step' },
  { start: 130, text: 'Wrap up' },
];
const CHAPTERS = [
  { start: 10, title: 'Basics' },
  { start: 60, title: 'More' },
];

function render(inputs: Record<string, unknown> = {}): { fixture: ReturnType<typeof TestBed.createComponent<OxTranscript>>; host: HTMLElement } {
  const fixture = TestBed.createComponent(OxTranscript);
  for (const [name, value] of Object.entries({ cues: CUES, chapters: CHAPTERS, ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

const lines = (host: HTMLElement): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>('.ox-transcript-cue'));

describe('OxTranscript', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('groups the cues under their chapters, those before the first chapter without a heading', () => {
    const { host } = render();
    const groups = Array.from(host.querySelectorAll('.ox-transcript-group'));
    expect(groups).toHaveLength(3);
    expect(groups[0].querySelector('.ox-transcript-chapter')).toBeNull();
    expect(groups[0].textContent).toContain('Welcome');
    expect(groups[1].querySelector('.ox-transcript-chapter')?.textContent).toContain('Basics');
    expect(groups[2].textContent).toContain('Wrap up');
    expect(host.querySelector('[role=list]')?.getAttribute('aria-label')).toBe('Transcript');
  });

  it('marks the spoken cue with aria-current, and none between cues', () => {
    const { fixture, host } = render({ time: 13 });
    expect(lines(host).map((l) => l.getAttribute('aria-current'))).toEqual([null, 'true', null, null]);
    expect(lines(host)[1].classList).toContain('ox-transcript-current');
    fixture.componentRef.setInput('time', 25);
    fixture.detectChanges();
    expect(host.querySelector('[aria-current]')).toBeNull();
    expect(transcriptCueAt(CUES, 70)).toBe(2);
    expect(transcriptCueAt(CUES, -1)).toBe(-1);
  });

  it('marks the current chapter', () => {
    const { host } = render({ time: 70 });
    const buttons = Array.from(host.querySelectorAll('.ox-transcript-chapter-button'));
    expect(buttons.map((b) => b.classList.contains('ox-transcript-current'))).toEqual([false, true]);
  });

  it('emits onSeek with a line or chapter start', () => {
    const { fixture, host } = render();
    const seeks: number[] = [];
    fixture.componentInstance.onSeek.subscribe((s) => seeks.push(s));
    lines(host)[2].click();
    (host.querySelectorAll('.ox-transcript-chapter-button')[0] as HTMLElement).click();
    expect(seeks).toEqual([65, 10]);
  });

  it('reads times as m:ss, h:mm:ss, or with the formatter it is given', () => {
    const { fixture, host } = render();
    expect(lines(host)[2].querySelector('.ox-transcript-time')?.textContent).toBe('1:05');
    expect(formatTranscriptTime(3725)).toBe('1:02:05');
    fixture.componentRef.setInput('formatter', (s: number) => `${s}s`);
    fixture.detectChanges();
    expect(lines(host)[2].querySelector('.ox-transcript-time')?.textContent).toBe('65s');
  });

  it('follows the spoken cue into view, unless follow is off', () => {
    const { fixture, host } = render({ time: 0 });
    host.style.cssText = 'display:block;height:40px;overflow-y:auto';
    const scroll = vi.spyOn(host, 'scrollTo');
    fixture.componentRef.setInput('time', 131);
    fixture.detectChanges();
    expect(scroll).toHaveBeenCalled();
    scroll.mockClear();
    fixture.componentRef.setInput('follow', false);
    fixture.componentRef.setInput('time', 66);
    fixture.detectChanges();
    expect(scroll).not.toHaveBeenCalled();
  });

  it('scrolls without animation when the user prefers reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    const { fixture, host } = render({ time: 0 });
    host.style.cssText = 'display:block;height:40px;overflow-y:auto';
    const scroll = vi.spyOn(host, 'scrollTo');
    fixture.componentRef.setInput('time', 131);
    fixture.detectChanges();
    expect(scroll.mock.calls[0][0]).toMatchObject({ behavior: 'instant' });
    vi.restoreAllMocks();
  });

  it('shows the empty text, its own or the translated one', () => {
    const { fixture, host } = render({ cues: [] });
    expect(host.querySelector('.ox-transcript-empty')?.textContent).toBe('There is no transcript.');
    fixture.componentRef.setInput('emptyText', 'Nothing');
    fixture.detectChanges();
    expect(host.querySelector('.ox-transcript-empty')?.textContent).toBe('Nothing');
  });

  it('carries its class and passes attributes through with pt', () => {
    const { host } = render({ pt: { cue: { 'data-test': 'c' }, chapterButton: { 'data-ch': '1' } } });
    expect(host.classList).toContain('ox-transcript');
    expect(lines(host)[0].getAttribute('data-test')).toBe('c');
    expect(host.querySelector('.ox-transcript-chapter-button')?.getAttribute('data-ch')).toBe('1');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [TRANSCRIPT_TRANSLATION_KEYS.label]: 'Uitgeschreven tekst' }, [TRANSCRIPT_TRANSLATION_KEYS.empty]: 'Geen tekst.' } as never);
    const { fixture, host } = render();
    expect(host.querySelector('[role=list]')?.getAttribute('aria-label')).toBe('Uitgeschreven tekst');
    fixture.componentRef.setInput('cues', []);
    fixture.detectChanges();
    expect(host.querySelector('.ox-transcript-empty')?.textContent).toBe('Geen tekst.');

    fixture.componentRef.setInput('cues', CUES);
    fixture.detectChanges();
    config.setTranslation({ aria: { [TRANSCRIPT_TRANSLATION_KEYS.label]: 'Transcript NL' } } as never);
    fixture.detectChanges();
    expect(host.querySelector('[role=list]')?.getAttribute('aria-label')).toBe('Transcript NL');
  });
});
