import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { OxPersonAvatar } from './person-avatar';
import { personInitials } from './person-avatar-model';

const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')}`;

async function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxPersonAvatar);
  const set = async (values: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(values)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  };
  await set(inputs);
  return { fixture, set, host: fixture.nativeElement as HTMLElement };
}

describe('personInitials', () => {
  it('takes the first and the last word', () => {
    expect(['Ada Vermeer', 'Jan van der Berg', 'noor', 'ada.vermeer', 'Émile Zola', '(new) Ada', '  ', ''].map(personInitials)).toEqual(['AV', 'JB', 'N', 'AV', 'ÉZ', 'NA', '', '']);
  });
});

describe('ox-person-avatar', () => {
  it('shows the initials, and says the name', async () => {
    const { host } = await render({ name: 'Ada Vermeer' });
    expect(host.textContent!.trim()).toBe('AV');
    expect([host.getAttribute('role'), host.getAttribute('aria-label'), host.title]).toEqual(['img', 'Ada Vermeer', 'Ada Vermeer']);
  });

  it('is only a picture beside the name', async () => {
    const { host } = await render({ name: 'Ada Vermeer', decorative: true });
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(['role', 'aria-label', 'title'].some((name) => host.hasAttribute(name))).toBe(false);
  });

  it('shows a photo, and the initials when it does not load', async () => {
    const { host, set } = await render({ name: 'Ada Vermeer', image: PHOTO });
    expect(host.querySelector('img')!.src).toBe(PHOTO);
    expect(host.textContent!.trim()).toBe('');
    await set({ image: 'data:image/png;base64,broken' });
    await vi.waitFor(() => expect(host.textContent!.trim()).toBe('AV'));
    expect(host.querySelector('img')).toBeNull();
    await set({ image: PHOTO });
    expect(host.querySelector('img')).not.toBeNull();
  });

  it('is an empty place without a name', async () => {
    const { host } = await render({ name: null });
    expect(host.querySelector('.ox-person-avatar-nobody .pi-user')).not.toBeNull();
    expect(host.getAttribute('aria-label')).toBe('Nobody yet');
  });

  it('takes other letters, a size of the theme and any length', async () => {
    const { host, set } = await render({ name: 'Ada Vermeer', initials: 'A', size: 'small' });
    expect(host.textContent!.trim()).toBe('A');
    expect(host.classList).toContain('ox-person-avatar-small');
    await set({ size: '2.5rem' });
    expect(host.style.getPropertyValue('--ox-person-avatar-size')).toBe('2.5rem');
    expect(getComputedStyle(host).width).toBe('40px');
  });
});
