import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type CrowdingLevel, OxCrowding } from './crowding';

function render(level: CrowdingLevel, hideLabel = false) {
  const fixture = TestBed.createComponent(OxCrowding);
  fixture.componentRef.setInput('level', level);
  fixture.componentRef.setInput('hideLabel', hideLabel);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxCrowding', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('fills in as many figures as it is busy and says the word', () => {
    for (const [level, word] of [[1, 'Quiet'], [2, 'Busy'], [3, 'Very busy']] as const) {
      const { host } = render(level);
      expect(host.querySelectorAll('.ox-crowding-figure')).toHaveLength(3);
      expect(host.querySelectorAll('.ox-crowding-figure-on')).toHaveLength(level);
      expect(host.querySelector('.ox-crowding-label')?.textContent).toBe(word);
    }
  });

  it('keeps the word for screen readers when it is hidden', () => {
    const { host } = render(2, true);
    expect(host.querySelector('.ox-crowding-label')).toBeNull();
    expect(host.querySelector('.p-hidden-accessible')?.textContent).toBe('Busy');
  });

  it('follows the language', () => {
    const { fixture, host } = render(3);
    TestBed.inject(Optimus).setTranslation({ oxCrowdingFull: 'Erg druk' } as never);
    fixture.detectChanges();
    expect(host.textContent).toContain('Erg druk');
  });
});
