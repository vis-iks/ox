import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { OxAvatarStack } from './avatar-stack';

const TEAM = ['Ada Vermeer', 'Ben Osei', 'Cas Rivera', 'Dewi Putra', 'Eva Lind'].map((name) => ({ name }));

async function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxAvatarStack);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  return { host, avatars: [...host.querySelectorAll<HTMLElement>('ox-person-avatar')] };
}

describe('ox-avatar-stack', () => {
  it('shows the first few, and counts the others', async () => {
    const { host, avatars } = await render({ people: TEAM, max: 3 });
    expect(avatars.map((own) => own.textContent!.trim())).toEqual(['AV', 'BO', 'CR', '+2']);
    expect(avatars.at(-1)!.title).toBe('Dewi Putra, Eva Lind');
    expect([host.getAttribute('role'), host.getAttribute('aria-label')]).toEqual(['img', 'Ada Vermeer, Ben Osei, Cas Rivera, Dewi Putra, Eva Lind']);
  });

  it('has no count when everybody fits', async () => {
    const { avatars } = await render({ people: TEAM.slice(0, 2) });
    expect(avatars.map((own) => own.textContent!.trim())).toEqual(['AV', 'BO']);
  });

  it('says nothing beside the names, or without people', async () => {
    expect((await render({ people: TEAM, decorative: true })).host.getAttribute('aria-hidden')).toBe('true');
    expect((await render({ people: [] })).host.hasAttribute('role')).toBe(false);
  });
});
