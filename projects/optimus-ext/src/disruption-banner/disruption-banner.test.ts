import { TestBed } from '@angular/core/testing';
import { OxDisruptionBanner } from './disruption-banner';
import { type Disruption, sortDisruptions, worstSeverity } from './disruption-banner-model';

const ITEMS: readonly Disruption[] = [
  { id: 'a', title: 'A', severity: 'info' },
  { id: 'b', title: 'B', severity: 'danger', detail: 'No trains', href: '#b' },
  { id: 'c', title: 'C', severity: 'warn' },
  { id: 'd', title: 'D', severity: 'danger' },
];
function render(items: readonly Disruption[], inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxDisruptionBanner);
  for (const [name, value] of Object.entries({ items, ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, titles: () => [...host.querySelectorAll('.ox-disruptionbanner-title')].map((title) => title.textContent) };
}

describe('OxDisruptionBanner', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('sorts the worst first and leaves equals in their order', () => {
    expect(sortDisruptions(ITEMS).map((item) => item.id)).toEqual(['b', 'd', 'c', 'a']);
    expect(worstSeverity(ITEMS)).toBe('danger');
    expect(worstSeverity([])).toBe('info');
  });

  it('shows nothing without disruptions', () => {
    expect(render([]).host.childElementCount).toBe(0);
  });

  it('keeps the rest behind a button, and has the colour of the worst', () => {
    const { fixture, host, titles } = render(ITEMS);
    expect(titles()).toEqual(['B', 'D']);
    expect(host.querySelector('.ox-disruptionbanner-danger')).toBeTruthy();
    const more = host.querySelector('button') as HTMLButtonElement;
    expect(more.textContent?.trim()).toBe('2 more');
    more.click();
    fixture.detectChanges();
    expect(titles()).toEqual(['B', 'D', 'C', 'A']);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.expanded()).toBe(true);
  });

  it('has no button when all of them fit', () => {
    expect(render(ITEMS, { limit: 4 }).host.querySelector('button')).toBeNull();
  });

  it('says how bad each one is, and which link was clicked', () => {
    const { fixture, host } = render(ITEMS);
    expect(host.querySelector('li .p-hidden-accessible')?.textContent).toBe('Serious disruption');
    const picked: string[] = [];
    fixture.componentInstance.onSelect.subscribe(({ originalEvent, item }) => {
      originalEvent.preventDefault();
      picked.push(item.id);
    });
    (host.querySelector('a') as HTMLAnchorElement).click();
    expect(picked).toEqual(['b']);
  });
});
