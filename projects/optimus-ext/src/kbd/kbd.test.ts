import { TestBed } from '@angular/core/testing';
import { OxKbd } from './kbd';

function render(inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(OxKbd);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('OxKbd', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('draws each key as a kbd, joined by a separator screen readers skip', () => {
    const host = render({ keys: ['Ctrl', 'K'] });
    expect([...host.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual(['Ctrl', 'K']);
    const separators = host.querySelectorAll('.ox-kbd-separator');
    expect(separators).toHaveLength(1);
    expect(separators[0].getAttribute('aria-hidden')).toBe('true');
    expect(separators[0].textContent).toBe('+');
  });

  it('has no separator for one key, and takes another one', () => {
    expect(render({ keys: ['?'] }).querySelectorAll('.ox-kbd-separator')).toHaveLength(0);
    expect(render({ keys: ['G', 'I'], separator: 'then' }).querySelector('.ox-kbd-separator')?.textContent).toBe('then');
  });

  it("names its elements with Optimus's classes and takes pass-through attributes", () => {
    const host = render({ keys: ['A'], pt: { key: { 'data-key': 'yes' } } });
    expect(host.classList).toContain('ox-kbd');
    expect(host.querySelector('kbd')?.classList).toContain('ox-kbd-key');
    expect(host.querySelector('kbd')?.getAttribute('data-key')).toBe('yes');
  });
});
