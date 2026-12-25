import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OxSnackbar, type SnackbarMessage } from './snackbar';

@Component({
  imports: [OxSnackbar],
  template: `<button type="button" id="before">Before</button><ox-snackbar [(message)]="message" [life]="life()" [closable]="closable()" />`,
})
class Host {
  readonly message = signal<SnackbarMessage | null>(null);
  readonly life = signal(5000);
  readonly closable = signal(true);
}

async function open() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const say = async (message: SnackbarMessage | null) => {
    fixture.componentInstance.message.set(message);
    await fixture.whenStable();
  };
  const wait = async (ms: number) => {
    vi.advanceTimersByTime(ms);
    await fixture.whenStable();
  };
  const bar = () => host.querySelector<HTMLElement>('.ox-snackbar-bar');
  const button = (text: string) => [...host.querySelectorAll('button')].find((own) => (own.getAttribute('aria-label') ?? own.textContent!).trim() === text)!;
  return { fixture, page: fixture.componentInstance, host, say, wait, bar, button };
}

describe('ox-snackbar', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('says what happened in a region that is always there, and goes after a while', async () => {
    const { page, host, say, wait, bar } = await open();
    expect(host.querySelector('ox-snackbar')!.getAttribute('role')).toBe('status');
    expect(bar()).toBeNull();
    await say({ text: 'Saved' });
    expect(bar()!.textContent!.trim()).toBe('Saved');
    await wait(4900);
    expect(bar()).not.toBeNull();
    await wait(200);
    expect([bar(), page.message()]).toEqual([null, null]);
  });

  it('gives a new message its own time, also when it says the same', async () => {
    const { say, wait, bar } = await open();
    await say({ text: 'Copied' });
    const first = bar();
    await wait(4000);
    await say({ text: 'Copied' });
    expect(bar()).not.toBe(first);
    await wait(4000);
    expect(bar()).not.toBeNull();
  });

  it('waits while the pointer or the focus is on it', async () => {
    const { say, wait, bar, button } = await open();
    await say({ text: 'Moved', action: { label: 'Undo', run: () => undefined } });
    bar()!.dispatchEvent(new PointerEvent('pointerenter'));
    await wait(60_000);
    expect(bar()).not.toBeNull();
    button('Undo').focus();
    bar()!.dispatchEvent(new PointerEvent('pointerleave'));
    await wait(60_000);
    expect(bar()).not.toBeNull();
    button('Before').focus();
    await wait(5100);
    expect(bar()).toBeNull();
  });

  it('closes before it undoes, so undoing can say something itself', async () => {
    const { page, say, bar, button, fixture } = await open();
    const run = vi.fn(() => page.message.set({ text: 'It is back' }));
    await say({ text: 'Moved', action: { label: 'Undo', run } });
    button('Undo').click();
    await fixture.whenStable();
    expect(run).toHaveBeenCalledOnce();
    expect(bar()!.textContent!.trim()).toBe('It is back');
  });

  it('gives the focus back to where it was', async () => {
    const { say, button, fixture } = await open();
    await say({ text: 'Moved' });
    button('Before').focus();
    button('Close').focus();
    button('Close').click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(button('Before'));
  });

  it('stays without a life, and can do without the button', async () => {
    const { page, say, wait, bar, host } = await open();
    page.life.set(0);
    page.closable.set(false);
    await say({ text: 'You are offline' });
    await wait(600_000);
    expect(bar()).not.toBeNull();
    expect(host.querySelectorAll('ox-snackbar button')).toHaveLength(0);
  });

  it('takes the time of the message itself first', async () => {
    const { say, wait, bar } = await open();
    await say({ text: 'Sending', life: 0 });
    await wait(60_000);
    expect(bar()).not.toBeNull();
    await say({ text: 'Sent', life: 1000 });
    await wait(1100);
    expect(bar()).toBeNull();
  });
});
