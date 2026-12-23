import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { FRAME_PLAYER_TRANSLATION_KEYS, OxFramePlayer } from './frame-player';
import { type FramePlayerFrame, frameDistance, frameTimeFormat } from './frame-player-model';

const MINUTE = 60_000;
const BASE = Date.UTC(2026, 0, 1, 12, 0);
const FRAMES: FramePlayerFrame[] = [
  { id: 'a', time: BASE - 10 * MINUTE },
  { id: 'b', time: BASE },
  { id: 'c', time: BASE + 10 * MINUTE, future: true },
];

function render(inputs: Record<string, unknown> = {}) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxFramePlayer);
  fixture.componentRef.setInput('frames', FRAMES);
  fixture.componentRef.setInput('locale', 'en');
  fixture.componentRef.setInput('utcOffsetSeconds', 0);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('button'));
  return { fixture, host, buttons, player: fixture.componentInstance };
}

const relative = (host: HTMLElement): string => host.querySelector('.ox-frame-player-relative')?.textContent?.trim() ?? '';

describe('frame player model', () => {
  const every = (hours: number, count: number): FramePlayerFrame[] => Array.from({ length: count }, (_, i) => ({ id: `${i}`, time: BASE + i * hours * 60 * MINUTE }));

  it('labels frames with what tells them apart: the time, the date, or both', () => {
    expect(frameTimeFormat(FRAMES)).toEqual({ hour: '2-digit', minute: '2-digit' });
    expect(frameTimeFormat(every(24, 6))).toEqual({ day: 'numeric', month: 'short' });
    expect(frameTimeFormat(every(6, 9))).toEqual({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    expect(frameTimeFormat(every(24 * 200, 4))).toMatchObject({ year: 'numeric' });
    expect(frameTimeFormat([])).toEqual({ hour: '2-digit', minute: '2-digit' });
  });

  it('counts far frames in hours, days, months and years', () => {
    expect(frameDistance(-80)).toBeNull();
    expect(frameDistance(-180)).toEqual({ value: -3, unit: 'hour' });
    expect(frameDistance(1440)).toEqual({ value: 1, unit: 'day' });
    expect(frameDistance(-1440 * 91)).toEqual({ value: -3, unit: 'month' });
    expect(frameDistance(1440 * 1461)).toEqual({ value: 4, unit: 'year' });
  });
});

describe('OxFramePlayer', () => {
  it('shows dates for frames that are days apart', () => {
    const daily = [0, 1, 2].map((day) => ({ id: `${day}`, time: BASE + day * 24 * 60 * MINUTE, future: day === 2 }));
    const { host } = render({ frames: daily, index: 0 });
    expect(host.querySelector('.ox-frame-player-clock')?.textContent).toBe('Jan 1');
    expect(relative(host)).toBe('yesterday');
  });

  it('says on the loop button itself whether it is on', () => {
    const { fixture, buttons, player } = render({ loop: true });
    expect(buttons[3].getAttribute('aria-pressed')).toBe('true');
    buttons[3].click();
    fixture.detectChanges();
    expect(player.loop()).toBe(false);
    expect(buttons[3].getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the frame time and how far it is from now', () => {
    const { host } = render({ index: 0 });
    expect(host.querySelector('.ox-frame-player-clock')?.textContent).toMatch(/11:50/);
    expect(relative(host)).toBe('10 min ago');
  });

  it('says now on the last frame that is not a forecast, and ahead after it', () => {
    const now = render({ index: 1 });
    expect(relative(now.host)).toBe('Now');
    const ahead = render({ index: 2 });
    expect(relative(ahead.host)).toBe('In 10 min');
    expect(ahead.host.querySelector('.ox-frame-player-relative-future')).not.toBeNull();
  });

  it('draws one tick per frame with the now mark, and the scale labels it', () => {
    const { host } = render({ index: 0 });
    expect(host.querySelectorAll('.ox-frame-player-tick')).toHaveLength(3);
    expect(host.querySelectorAll('.ox-frame-player-tick-now')).toHaveLength(1);
    expect(host.querySelectorAll('.ox-frame-player-tick-future')).toHaveLength(1);
    expect(host.querySelector('.ox-frame-player-scale-now')?.textContent).toBe('Now');
  });

  it('steps with the buttons, wraps with loop and stops at the ends without it', () => {
    const { fixture, buttons, player } = render({ index: 2, loop: true });
    buttons[2].click();
    expect(player.index()).toBe(0);
    fixture.componentRef.setInput('loop', false);
    player.loop.set(false);
    player.index.set(2);
    fixture.detectChanges();
    expect(buttons[2].disabled).toBe(true);
    player.step(1);
    expect(player.index()).toBe(2);
  });

  it('plays and pauses, and plays from the start when it stands on the last frame without loop', () => {
    const { player } = render({ index: 2, loop: false });
    player.toggle();
    expect(player.index()).toBe(0);
    expect(player.playing()).toBe(true);
    player.toggle();
    expect(player.playing()).toBe(false);
  });

  it('advances while playing', async () => {
    const { fixture, player } = render({ index: 0, interval: 20 });
    player.playing.set(true);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(player.index()).toBeGreaterThan(0);
  });

  it('handles keys from inside, and from the page only with globalKeys', () => {
    const inside = render({ index: 0 });
    inside.host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(inside.player.index()).toBe(1);

    const page = render({ index: 0 });
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(page.player.index()).toBe(0);
    page.fixture.componentRef.setInput('globalKeys', true);
    page.fixture.detectChanges();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(page.player.index()).toBe(1);
  });

  it('leaves keys typed in a field alone', () => {
    const { player } = render({ index: 0, globalKeys: true });
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    input.remove();
    expect(player.index()).toBe(0);
  });

  it('shows an empty text without frames and cannot play', () => {
    const { host, buttons } = render({ frames: [] });
    expect(relative(host)).toBe('No frames');
    expect(buttons[1].disabled).toBe(true);
  });

  it('takes its texts from the translation, and from the texts input over it', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(OxFramePlayer);
    TestBed.inject(Optimus).setTranslation({
      aria: { [FRAME_PLAYER_TRANSLATION_KEYS.play]: 'Afspelen' },
      [FRAME_PLAYER_TRANSLATION_KEYS.ago]: '{minutes} min geleden',
    } as never);
    fixture.componentRef.setInput('frames', FRAMES);
    fixture.componentRef.setInput('index', 0);
    fixture.componentRef.setInput('texts', { empty: 'x' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('button')[1].getAttribute('aria-label')).toBe('Afspelen');
    expect(relative(host)).toBe('10 min geleden');
  });
});
