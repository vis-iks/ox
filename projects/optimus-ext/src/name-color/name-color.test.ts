import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxNameColor } from './name-color';
import { NAME_COLOR_HUES, nameColorHue } from './name-color-hue';

@Component({
  imports: [Avatar, OxNameColor],
  template: `<p-avatar [label]="'AL'" shape="circle" [oxNameColor]="name()" />`,
})
class Host {
  readonly name = signal<string | null>('Ada Lovelace');
}

function avatar(fixture: { nativeElement: unknown }): HTMLElement {
  return (fixture.nativeElement as HTMLElement).querySelector('p-avatar') as HTMLElement;
}

describe('OxNameColor', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('maps a name to the same palette hue every time, one of six', () => {
    expect(nameColorHue('Ada Lovelace')).toBe(nameColorHue('Ada Lovelace'));
    expect(NAME_COLOR_HUES).toContain(nameColorHue('Grace Hopper'));
    const used = new Set(['Ada', 'Grace', 'Linus', 'Ines', 'Olu', 'Noor', 'Kim', 'Sam', 'Max', 'Zoe'].map(nameColorHue));
    expect(used.size).toBeGreaterThan(2);
  });

  it('puts the hue class next to the avatar classes, and the avatar keeps its own', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = avatar(fixture);
    expect(el.classList).toContain('p-avatar');
    expect(el.classList).toContain('p-avatar-circle');
    expect(el.classList).toContain('ox-name-color');
    expect(el.classList).toContain(`ox-name-color-${nameColorHue('Ada Lovelace')}`);
  });

  it('follows the name, and leaves the avatar alone without one', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    fixture.componentInstance.name.set('Linus Torvalds');
    fixture.detectChanges();
    expect(avatar(fixture).classList).toContain(`ox-name-color-${nameColorHue('Linus Torvalds')}`);
    fixture.componentInstance.name.set(null);
    fixture.detectChanges();
    expect(avatar(fixture).className).not.toContain('ox-name-color');
    expect(avatar(fixture).classList).toContain('p-avatar');
  });
});
