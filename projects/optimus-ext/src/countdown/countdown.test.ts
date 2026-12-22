import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { COUNTDOWN_TRANSLATION_KEYS, OxCountdown, countdownFace, countdownPercent } from './countdown';

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxCountdown);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

const buttons = (host: HTMLElement): HTMLButtonElement[] => [...host.querySelectorAll<HTMLButtonElement>('button')];

describe('OxCountdown', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('writes the time as minutes and seconds, with hours from the first hour', () => {
    expect(countdownFace(75)).toBe('1:15');
    expect(countdownFace(3700)).toBe('1:01:40');
    expect(countdownFace(-3)).toBe('0:00');
  });

  it('counts the share of time gone', () => {
    expect(countdownPercent(100, 25)).toBe(75);
    expect(countdownPercent(0, 0)).toBe(100);
    expect(countdownPercent(100, 200)).toBe(0);
  });

  it('is a named group showing its label, state and time left', () => {
    const { host } = render({ label: 'Simmer', duration: 600, remaining: 75, running: true, locale: 'en' });
    expect(host.getAttribute('role')).toBe('group');
    expect(host.getAttribute('aria-label')).toBe('Simmer');
    expect(host.querySelector('.ox-countdown-label')?.textContent).toBe('Simmer');
    expect(host.querySelector('.ox-countdown-state')?.textContent).toBe('Running');
    expect(host.querySelector('.ox-countdown-face')?.textContent).toBe('1:15');
    expect(host.querySelector('.ox-countdown-face')?.getAttribute('aria-label')).toBe('1:15 left');
    expect(host.classList).toContain('ox-countdown-running');
  });

  it('says paused, and says done in words', () => {
    expect(render({ label: 'x', duration: 60, remaining: 30 }).host.querySelector('.ox-countdown-state')?.textContent).toBe('Paused');
    const { host } = render({ label: 'x', duration: 60, remaining: 0 });
    expect(host.querySelector('.ox-countdown-state')?.textContent).toBe('Time is up');
    expect(host.classList).toContain('ox-countdown-done');
    expect(host.classList).not.toContain('ox-countdown-running');
  });

  it('draws its progress as a ring', () => {
    const ring = render({ label: 'x', duration: 100, remaining: 25 }).host.querySelector('ox-progress-ring');
    expect(ring?.getAttribute('aria-valuenow')).toBe('75');
  });

  it('asks the page through its outputs and keeps no clock', () => {
    const { fixture, host } = render({ label: 'x', duration: 600, remaining: 300, running: false, locale: 'en' });
    const calls: string[] = [];
    fixture.componentInstance.onToggle.subscribe(() => calls.push('toggle'));
    fixture.componentInstance.onExtend.subscribe((s) => calls.push(`extend ${s}`));
    fixture.componentInstance.onReset.subscribe(() => calls.push('reset'));
    fixture.componentInstance.onDismiss.subscribe(() => calls.push('dismiss'));
    const [toggle, extend, reset, dismiss] = buttons(host);
    expect(toggle.getAttribute('aria-label')).toBe('Start');
    expect(extend.getAttribute('aria-label')).toBe('Add 1 minute');
    for (const b of [toggle, extend, reset, dismiss]) b.click();
    expect(calls).toEqual(['toggle', 'extend 60', 'reset', 'dismiss']);
    fixture.componentRef.setInput('running', true);
    fixture.detectChanges();
    expect(buttons(host)[0].getAttribute('aria-label')).toBe('Pause');
  });

  it('hides the add and remove buttons when asked', () => {
    const { host } = render({ label: 'x', step: 0, dismissible: false });
    expect(buttons(host).length).toBe(2);
  });

  it('fires onFinish once when it reaches zero, not when it starts there', () => {
    const { fixture } = render({ label: 'x', duration: 10, remaining: 2, running: true });
    let finished = 0;
    fixture.componentInstance.onFinish.subscribe(() => finished++);
    fixture.componentRef.setInput('remaining', 1);
    fixture.detectChanges();
    expect(finished).toBe(0);
    fixture.componentRef.setInput('remaining', 0);
    fixture.detectChanges();
    expect(finished).toBe(1);
    fixture.componentRef.setInput('remaining', 0);
    fixture.detectChanges();
    expect(finished).toBe(1);
    const started = render({ label: 'x', duration: 10, remaining: 0 });
    let again = 0;
    started.fixture.componentInstance.onFinish.subscribe(() => again++);
    started.fixture.detectChanges();
    expect(again).toBe(0);
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ oxCountdownPaused: 'Gepauzeerd', aria: { [COUNTDOWN_TRANSLATION_KEYS.left]: 'Nog {time}' } } as never);
    const { fixture, host } = render({ label: 'x', duration: 60, remaining: 30 });
    expect(host.querySelector('.ox-countdown-state')?.textContent).toBe('Gepauzeerd');
    expect(host.querySelector('.ox-countdown-face')?.getAttribute('aria-label')).toBe('Nog 0:30');
    config.setTranslation({ oxCountdownPaused: 'On hold', aria: { [COUNTDOWN_TRANSLATION_KEYS.left]: '{time} to go' } } as never);
    fixture.detectChanges();
    expect(host.querySelector('.ox-countdown-state')?.textContent).toBe('On hold');
  });

  it('passes attributes through to an element with pt', () => {
    const { host } = render({ label: 'x', pt: { face: { 'data-test': 'face' } } });
    expect(host.querySelector('.ox-countdown-face')?.getAttribute('data-test')).toBe('face');
  });
});
