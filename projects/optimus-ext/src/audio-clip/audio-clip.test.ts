import { Component, signal } from '@angular/core';
import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { OxAudioClip, OxAudioClipArt } from './audio-clip';
import { audioKeyAction, formatClipTime } from './audio-clip-model';

describe('audio clip model', () => {
  it('maps keys, leaving Space to a button', () => {
    expect(['k', ' ', 'j', 'L', 'm', 'x'].map((key) => audioKeyAction(key, false))).toEqual(['toggle', 'toggle', 'back', 'forward', 'mute', null]);
    expect(audioKeyAction(' ', true)).toBeNull();
  });

  it('writes a time', () => {
    expect(formatClipTime(65)).toBe('1:05');
    expect(formatClipTime(3725)).toBe('1:02:05');
    expect(formatClipTime(-3)).toBe('0:00');
  });
});

/** A silent WAV of a second, so the audio element has a real file to read. */
function silence(): string {
  const bytes = new Uint8Array(44 + 8000);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string): void => [...value].forEach((c, i) => bytes.set([c.charCodeAt(0)], at + i));
  text(0, 'RIFF');
  view.setUint32(4, 36 + 8000, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, 'data');
  view.setUint32(40, 8000, true);
  bytes.fill(128, 44);
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

@Component({
  imports: [OxAudioClip, OxAudioClipArt],
  template: `
    <ox-audio-clip [src]="src()" [peaks]="peaks" [duration]="1" title="Memo" [hotkeys]="hotkeys()" [(time)]="time" [(playing)]="playing" [(muted)]="muted">
      <ng-template oxAudioClipArt><span class="cover">cover</span></ng-template>
    </ox-audio-clip>
  `,
})
class Host {
  readonly src = signal<string | null>(null);
  readonly peaks = [0.2, 0.9, 0.5, 0.7];
  readonly hotkeys = signal(false);
  readonly time = signal(0);
  readonly playing = signal(false);
  readonly muted = signal(false);
}

describe('OxAudioClip', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, host: fixture.componentInstance, button: (label: string): HTMLButtonElement | null => root.querySelector<HTMLButtonElement>(`button[aria-label^="${label}"]`), slider: root.querySelector<HTMLElement>('[role=slider]')! };
  };

  it('says it is preparing while there is no src, with the waveform shown but not seekable', async () => {
    const { root, button, slider } = await setup();
    expect(root.querySelector('[role=status]')?.textContent).toContain('Preparing');
    expect(button('Play')).toBeNull();
    expect(slider.getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelectorAll('.ox-waveform-bars:not(.ox-waveform-played) rect')).toHaveLength(4);
    expect(root.querySelector('.cover')?.textContent).toBe('cover');
    expect(root.querySelector('.ox-audio-clip-title')?.textContent).toBe('Memo');
  });

  it('plays a file, seeks by the waveform and by buttons, and mutes', async () => {
    const { fixture, root, host, button, slider } = await setup();
    host.src.set(silence());
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 200));
    await fixture.whenStable();
    expect(root.querySelector('audio')).not.toBeNull();
    expect(slider.getAttribute('aria-disabled')).toBe('false');
    expect(root.querySelector('.ox-audio-clip-time')?.textContent).toContain('/ 0:01');
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    expect(host.time()).toBe(1);
    button('Back 10')!.click();
    expect(host.time()).toBe(0);
    button('Forward 10')!.click();
    expect(host.time()).toBe(1);
    button('Mute')!.click();
    expect(host.muted()).toBe(true);
    await fixture.whenStable();
    expect(button('Unmute')).not.toBeNull();
  });

  it('answers the page keys with hotkeys, and leaves the waveform its own', async () => {
    const { fixture, host, slider } = await setup();
    host.src.set(silence());
    host.hotkeys.set(true);
    await fixture.whenStable();
    const press = (key: string, target: EventTarget = document.body): void => void target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press('m');
    expect(host.muted()).toBe(true);
    press('l');
    expect(host.time()).toBe(1);
    press('j', slider);
    expect(host.time()).toBe(1);
    // The waveform's arrow is its own, so a viewer around the clip does not see it.
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    document.removeEventListener('keydown', outside);
    expect(host.time()).toBe(0);
    expect(outside).not.toHaveBeenCalled();
  });
});
