import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Avatar } from '@openng/optimus-ui/avatar';
import { AvatarGroup } from '@openng/optimus-ui/avatargroup';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPresence, PRESENCE_TRANSLATION_KEYS, type OxPresencePerson } from './presence';

@Component({
  imports: [AvatarGroup, Avatar, OxPresence],
  template: `
    <p-avatar-group [oxPresence]="people()" [oxPresenceMax]="max()" #presence="oxPresence">
      @for (person of presence.shown(); track person.id) {
        <span [class]="presence.itemClass(person)"><p-avatar [label]="person.name.charAt(0)" shape="circle" /></span>
      }
      @if (presence.hidden().length) {
        <p-avatar [class]="presence.moreClass" [label]="presence.moreLabel()" [ariaLabel]="presence.moreSummary()" />
      }
    </p-avatar-group>
  `,
})
class Host {
  readonly people = signal<OxPresencePerson[]>([
    { id: 'a', name: 'Ada', active: true },
    { id: 'b', name: 'Bo' },
    { id: 'a', name: 'Ada' },
    { id: 'c', name: 'Cy' },
    { id: 'd', name: 'Di' },
  ]);
  readonly max = signal(2);
}

function render(): { fixture: ReturnType<typeof TestBed.createComponent<Host>>; root: HTMLElement } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, root: (fixture.nativeElement as HTMLElement).querySelector('p-avatar-group') as HTMLElement };
}

describe('OxPresence', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('names the group for a screen reader, counting each person once', () => {
    const { root } = render();
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('People here: 4');
    expect(root.classList).toContain('p-avatar-group');
    expect(root.classList).toContain('ox-presence');
  });

  it('shows each person once and folds the rest into +N with their names', () => {
    const { root } = render();
    expect(root.querySelectorAll('.ox-presence-item').length).toBe(2);
    const more = root.querySelector('.ox-presence-more') as HTMLElement;
    expect(more.textContent?.trim()).toBe('+2');
    expect(more.getAttribute('aria-label')).toBe('2 more: Cy, Di');
  });

  it('rings only the active person, and shows no +N when everyone fits', () => {
    const { fixture, root } = render();
    expect(root.querySelectorAll('.ox-presence-active').length).toBe(1);
    expect(root.querySelector('.ox-presence-item')?.classList).toContain('ox-presence-active');
    fixture.componentInstance.max.set(10);
    fixture.detectChanges();
    expect(root.querySelector('.ox-presence-more')).toBeNull();
    expect(root.querySelectorAll('.ox-presence-item').length).toBe(4);
  });

  it("takes its texts from Optimus's translation", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [PRESENCE_TRANSLATION_KEYS.label]: 'Hier: {count}', [PRESENCE_TRANSLATION_KEYS.more]: '{count} meer: {names}' } } as never);
    const { root } = render();
    expect(root.getAttribute('aria-label')).toBe('Hier: 4');
    expect(root.querySelector('.ox-presence-more')?.getAttribute('aria-label')).toBe('2 meer: Cy, Di');
  });
});
