import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { MILESTONE_RAIL_TRANSLATION_KEYS, type Milestone, OxMilestoneRail } from './milestone-rail';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 5, 1);
const ITEMS: Milestone[] = [
  { id: 'a', label: 'Alpha', date: T0, group: 'Web', state: 'done', progress: 1 },
  { id: 'b', label: 'Beta', date: T0 + 10 * DAY, group: 'Web', state: 'at-risk', progress: 0.4, detail: 'v2' },
  { id: 'c', label: 'Gamma', date: T0 + 5 * DAY, group: 'API', state: 'planned' },
];

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxMilestoneRail);
  fixture.componentRef.setInput('milestones', ITEMS);
  fixture.componentRef.setInput('today', T0 + 6 * DAY);
  fixture.componentRef.setInput('locale', 'en');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const points = () => Array.from(host.querySelectorAll('[role=option]')) as HTMLElement[];
  return { fixture, host, points };
}

describe('OxMilestoneRail', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('draws one rail per group with the done count and a mark for today', () => {
    const { host } = render();
    const heads = Array.from(host.querySelectorAll('.ox-milestonerail-lane-head')).map((el) => el.textContent?.trim());
    expect(heads).toEqual(['Web1 of 2 done', 'API0 of 1 done']);
    expect(host.querySelector('.ox-milestonerail-today-label')?.textContent).toBe('Today');
  });

  it('names each milestone by label, date, state and progress', () => {
    const { points } = render();
    expect(points()[1].getAttribute('aria-label')).toBe('Beta, Jun 11, At risk, 40% of the work done');
    expect(points()[0].className).toContain('ox-milestonerail-state-done');
  });

  it('has one tab stop that moves with the arrow keys, lane by lane', () => {
    const { fixture, points } = render();
    expect(points().map((p) => p.tabIndex)).toEqual([0, -1, -1]);
    points()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(points().map((p) => p.tabIndex)).toEqual([-1, 0, -1]);
    points()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(points()[2]);
  });

  it('reports a pick by click and by Enter', () => {
    const { fixture, points } = render({ selectedId: 'a' });
    const picked: string[] = [];
    fixture.componentInstance.onSelect.subscribe((event) => picked.push(event.id));
    points()[2].click();
    points()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(picked).toEqual(['c', 'b']);
    expect(points()[0].getAttribute('aria-selected')).toBe('true');
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.inject(Optimus).setTranslation({
      [MILESTONE_RAIL_TRANSLATION_KEYS.today]: 'Vandaag',
      [MILESTONE_RAIL_TRANSLATION_KEYS.stateDone]: 'Klaar',
      aria: { [MILESTONE_RAIL_TRANSLATION_KEYS.progress]: '{value}% klaar' },
    } as never);
    const { host, points } = render();
    expect(host.querySelector('.ox-milestonerail-today-label')?.textContent).toBe('Vandaag');
    expect(points()[0].getAttribute('aria-label')).toContain('Klaar, 100% klaar');
  });
});
