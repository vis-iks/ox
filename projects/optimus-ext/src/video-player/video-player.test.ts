import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxVideoPlayer, OxVideoPlayerStill, type VideoTrack } from './video-player';
import { nextSpeed, simulatedAdvance, videoKeyAction } from './video-player-model';

describe('video player model', () => {
  it('cycles the speed round', () => {
    expect(nextSpeed([0.5, 1, 2], 1)).toBe(2);
    expect(nextSpeed([0.5, 1, 2], 2)).toBe(0.5);
    expect(nextSpeed([0.5, 1, 2], 3)).toBe(0.5);
    expect(nextSpeed([], 1)).toBe(1);
  });

  it('maps keys, leaving Space to a button and the arrows to the page while paused', () => {
    const idle = { playing: false, onButton: false };
    expect(['k', ' ', 'j', 'L', 'm', 'f', 'c', 'x'].map((key) => videoKeyAction(key, idle))).toEqual(['toggle', 'toggle', 'back', 'forward', 'mute', 'fullscreen', 'captions', null]);
    expect(videoKeyAction(' ', { playing: false, onButton: true })).toBeNull();
    expect(videoKeyAction('ArrowRight', idle)).toBeNull();
    expect(videoKeyAction('ArrowRight', { playing: true, onButton: false })).toBe('forward-short');
  });

  it('moves a simulated playhead and stops at the end', () => {
    expect(simulatedAdvance(1, 0.5, 2, 10)).toEqual({ time: 2, ended: false });
    expect(simulatedAdvance(9.5, 1, 1, 10)).toEqual({ time: 10, ended: true });
  });
});

const TRACKS: readonly VideoTrack[] = [{ src: 'data:text/vtt,WEBVTT', label: 'English', srclang: 'en', default: true }];

@Component({
  imports: [OxVideoPlayer, OxVideoPlayerStill],
  template: `
    <ox-video-player [duration]="42" [hotkeys]="hotkeys()" [(time)]="time" [(playing)]="playing" [(muted)]="muted" [(speed)]="speed" (onEnded)="ended = ended + 1">
      <ng-template oxVideoPlayerStill let-time><div class="still">{{ time }}</div></ng-template>
    </ox-video-player>
  `,
})
class StillHost {
  readonly hotkeys = signal(false);
  readonly time = signal(0);
  readonly playing = signal(false);
  readonly muted = signal(false);
  readonly speed = signal(1);
  ended = 0;
}

@Component({
  imports: [OxVideoPlayer],
  template: `<ox-video-player src="data:video/mp4;base64," poster="data:image/gif;base64,R0lGODlhAQABAAAAACw=" [tracks]="tracks" ariaLabel="Harbour" [hotkeys]="false" />`,
})
class VideoHost {
  readonly tracks = TRACKS;
}

describe('OxVideoPlayer', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(StillHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, host: fixture.componentInstance, button: (label: string): HTMLButtonElement => root.querySelector<HTMLButtonElement>(`button[aria-label^="${label}"]`)!, slider: root.querySelector<HTMLElement>('[role=slider]')! };
  };

  it('shows the still slot with a simulated playhead, and its controls', async () => {
    const { root, slider } = await setup();
    expect(root.querySelector('.still')?.textContent).toBe('0');
    expect(root.querySelector('video')).toBeNull();
    const player = root.querySelector('ox-video-player')!;
    expect(player.getAttribute('role')).toBe('group');
    expect(player.getAttribute('aria-label')).toBe('Video player');
    expect(slider.getAttribute('aria-valuemax')).toBe('42');
    expect(slider.getAttribute('aria-valuetext')).toBe('0:00 / 0:42');
  });

  it('plays, seeks by button, bar key and bar click, and mutes', async () => {
    const { fixture, host, button, slider } = await setup();
    button('Play').click();
    expect(host.playing()).toBe(true);
    await fixture.whenStable();
    button('Pause').click();
    expect(host.playing()).toBe(false);
    button('Forward 10').click();
    expect(host.time()).toBe(10);
    await fixture.whenStable();
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(host.time()).toBe(15);
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    expect(host.time()).toBe(42);
    await fixture.whenStable();
    button('Back 10').click();
    expect(host.time()).toBe(32);
    const box = slider.getBoundingClientRect();
    slider.dispatchEvent(new PointerEvent('pointerdown', { clientX: box.left + box.width / 2, button: 0, pointerId: 1, bubbles: true }));
    slider.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
    expect(host.time()).toBeCloseTo(21, 0);
    button('Mute').click();
    expect(host.muted()).toBe(true);
    await fixture.whenStable();
    expect(button('Unmute')).not.toBeNull();
    button('Speed').click();
    expect(host.speed()).toBe(1.25);
    await fixture.whenStable();
  });

  it('plays on from the start after the end, and says it ended', async () => {
    const { fixture, host, button } = await setup();
    host.time.set(42);
    await fixture.whenStable();
    button('Play').click();
    expect(host.time()).toBe(0);
    expect(host.playing()).toBe(true);
    // The simulated playhead runs on the frame clock and reaches the end by itself.
    host.time.set(41.99);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await fixture.whenStable();
    expect(host.playing()).toBe(false);
    expect(host.ended).toBe(1);
  });

  it('listens on the whole page with hotkeys, but not while typing or on the bar', async () => {
    const { fixture, host, slider } = await setup();
    host.hotkeys.set(true);
    await fixture.whenStable();
    const press = (key: string, target: EventTarget = document.body): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };
    press('k');
    expect(host.playing()).toBe(true);
    press('k');
    expect(host.playing()).toBe(false);
    press('l');
    expect(host.time()).toBe(10);
    press('m');
    expect(host.muted()).toBe(true);
    const input = document.body.appendChild(document.createElement('input'));
    press('k', input);
    expect(host.playing()).toBe(false);
    // While it plays the arrows are its own, except on the seek bar, which has them for itself.
    press('k');
    const onBar = press('ArrowRight', slider);
    expect(onBar.defaultPrevented).toBe(true);
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    input.remove();
  });

  it('plays a real video with a poster, an accessible name and a captions button', async () => {
    const fixture = TestBed.createComponent(VideoHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const video = root.querySelector('video')!;
    expect(video.getAttribute('poster')).toContain('data:image/gif');
    expect(video.getAttribute('aria-label')).toBe('Harbour');
    expect(video.querySelector('track')?.getAttribute('srclang')).toBe('en');
    const captions = root.querySelector<HTMLButtonElement>('button[aria-label^="Captions"]')!;
    expect(captions.getAttribute('aria-pressed')).toBe('true');
    captions.click();
    await fixture.whenStable();
    expect(captions.getAttribute('aria-pressed')).toBe('false');
  });
});
