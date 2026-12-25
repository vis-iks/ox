import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { OxCopyField } from './copy-field';
import { copyAndClear, copyText } from './copy-field-model';

@Component({
  imports: [OxCopyField],
  template: `<ox-copy-field [value]="value" ariaLabel="Link" [href]="href()" [secret]="secret()" [maskable]="maskable()" [clearAfter]="clearAfter" [(revealed)]="revealed" (onCopy)="results.push($event)" />`,
})
class Host {
  readonly value = 's3cret';
  readonly href = signal<string | null>(null);
  readonly secret = signal(false);
  readonly maskable = signal(true);
  readonly revealed = signal(false);
  readonly clearAfter = 5;
  readonly results: boolean[] = [];
}

describe('copy field model', () => {
  let written: string[];
  beforeEach(() => {
    written = [];
    vi.useFakeTimers();
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation((text) => {
      written.push(text);
      return Promise.resolve();
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('copies, and empties the clipboard later, a newer copy restarting the wait', async () => {
    expect(await copyAndClear('one', 10)).toBe(true);
    await vi.advanceTimersByTimeAsync(6000);
    expect(await copyAndClear('two', 10)).toBe(true);
    await vi.advanceTimersByTimeAsync(6000);
    expect(written).toEqual(['one', 'two']);
    await vi.advanceTimersByTimeAsync(5000);
    expect(written).toEqual(['one', 'two', '']);
  });

  it('does not empty the clipboard for an earlier secret after a copy that stays', async () => {
    await copyAndClear('one', 10);
    await copyAndClear('keep', 0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(written).toEqual(['one', 'keep']);
  });

  it('keeps the clipboard with 0 seconds and says when the browser refused', async () => {
    expect(await copyAndClear('keep', 0)).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(written).toEqual(['keep']);
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('blocked'));
    expect(await copyText('x')).toBe(false);
  });
});

describe('OxCopyField', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, root, input: () => root.querySelector('input')!, buttons: () => [...root.querySelectorAll<HTMLButtonElement>('button')] };
  };
  beforeEach(() => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  });
  afterEach(() => vi.restoreAllMocks());

  it('is a named read-only field with Copy, and no id on the host', async () => {
    const { root, input, buttons } = await setup();
    expect(input().readOnly).toBe(true);
    expect(input().getAttribute('aria-label')).toBe('Link');
    expect(input().type).toBe('text');
    expect(buttons().map((button) => button.getAttribute('aria-label'))).toEqual(['Copy']);
    expect(root.querySelector('ox-copy-field')!.hasAttribute('id')).toBe(false);
  });

  it('copies, confirms in place and says so, then reads Copy again', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { fixture, host, root, buttons } = await setup();
    buttons()[0].click();
    await vi.advanceTimersByTimeAsync(0);
    await fixture.whenStable();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('s3cret');
    expect(host.results).toEqual([true]);
    expect(buttons()[0].getAttribute('aria-label')).toBe('Copied');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Copied');
    await vi.advanceTimersByTimeAsync(2100);
    await fixture.whenStable();
    expect(buttons()[0].getAttribute('aria-label')).toBe('Copy');
    vi.useRealTimers();
  });

  it('adds Open as a link to a new tab', async () => {
    const { fixture, host, root } = await setup();
    host.href.set('https://example.com/a');
    await fixture.whenStable();
    const link = root.querySelector<HTMLAnchorElement>('a')!;
    expect([link.getAttribute('href'), link.target, link.getAttribute('aria-label')]).toEqual(['https://example.com/a', '_blank', 'Open in a new tab']);
  });

  it('masks a secret until Show, two-way, and shows plain text for one that is not maskable', async () => {
    const { fixture, host, input, buttons } = await setup();
    host.secret.set(true);
    await fixture.whenStable();
    expect(input().type).toBe('password');
    expect(buttons().map((button) => button.getAttribute('aria-label'))).toEqual(['Show', 'Copy']);
    buttons()[0].click();
    await fixture.whenStable();
    expect(host.revealed()).toBe(true);
    expect(input().type).toBe('text');
    expect(buttons()[0].getAttribute('aria-label')).toBe('Hide');
    expect(buttons()[0].getAttribute('aria-pressed')).toBe('true');
    host.revealed.set(false);
    host.maskable.set(false);
    await fixture.whenStable();
    expect(input().type).toBe('text');
    expect(buttons().map((button) => button.getAttribute('aria-label'))).toEqual(['Copy']);
  });

  it('selects the text when the copy is refused', async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('blocked'));
    const { fixture, host, input, buttons } = await setup();
    buttons()[0].click();
    await fixture.whenStable();
    expect(host.results).toEqual([false]);
    expect(document.activeElement).toBe(input());
    expect(input().selectionEnd).toBe(6);
  });
});
