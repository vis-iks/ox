import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPagerStepper, PAGER_STEPPER_TRANSLATION_KEYS } from './pager-stepper';

function render(inputs: Record<string, unknown>) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxPagerStepper);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const buttons = Array.from(host.querySelectorAll('button'));
  return { fixture, host, buttons };
}

describe('OxPagerStepper', () => {
  it('shows the position and names the group and buttons', () => {
    const { host, buttons } = render({ index: 1, total: 3, label: 'Response' });
    expect(host.getAttribute('role')).toBe('group');
    expect(host.getAttribute('aria-label')).toBe('Response');
    expect(host.querySelector('.ox-pager-stepper-position')?.textContent).toBe('2 of 3');
    expect(buttons[0].getAttribute('aria-label')).toBe('Previous Response');
    expect(buttons[1].getAttribute('aria-label')).toBe('Next Response');
  });

  it('is hidden while there is one version or none', () => {
    expect(render({ index: 0, total: 1, label: 'x' }).host.hidden).toBe(true);
    expect(render({ index: 0, total: 2, label: 'x' }).host.hidden).toBe(false);
  });

  it('disables previous on the first and next on the last', () => {
    const first = render({ index: 0, total: 2, label: 'x' }).buttons;
    expect([first[0].disabled, first[1].disabled]).toEqual([true, false]);
    const last = render({ index: 1, total: 2, label: 'x' }).buttons;
    expect([last[0].disabled, last[1].disabled]).toEqual([false, true]);
  });

  it('emits the index asked for, from a button and from the arrow keys', () => {
    const { fixture, host, buttons } = render({ index: 1, total: 3, label: 'x' });
    const asked: number[] = [];
    fixture.componentInstance.onChange.subscribe((i) => asked.push(i));
    buttons[0].click();
    buttons[1].click();
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(asked).toEqual([0, 2, 2, 0]);
  });

  it('never asks for an index outside the range', () => {
    const { fixture, host } = render({ index: 0, total: 3, label: 'x' });
    const asked: number[] = [];
    fixture.componentInstance.onChange.subscribe((i) => asked.push(i));
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(asked).toEqual([]);
  });

  it("takes its texts from Optimus's translation, and from inputs first", () => {
    const fixture = (() => {
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(OxPagerStepper);
      TestBed.inject(Optimus).setTranslation({
        [PAGER_STEPPER_TRANSLATION_KEYS.position]: '{n} van {total}',
        aria: { [PAGER_STEPPER_TRANSLATION_KEYS.previous]: 'Vorige {what}' },
      } as never);
      f.componentRef.setInput('index', 0);
      f.componentRef.setInput('total', 2);
      f.componentRef.setInput('label', 'antwoord');
      f.detectChanges();
      return f;
    })();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-pager-stepper-position')?.textContent).toBe('1 van 2');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Vorige antwoord');
    fixture.componentRef.setInput('positionLabel', 'eerste');
    fixture.detectChanges();
    expect(host.querySelector('.ox-pager-stepper-position')?.textContent).toBe('eerste');
  });

  it('passes attributes through to an element with pt', () => {
    const { host } = render({ index: 0, total: 2, label: 'x', pt: { position: { 'data-test': 'pos' } } });
    expect(host.querySelector('.ox-pager-stepper-position')?.getAttribute('data-test')).toBe('pos');
  });
});
