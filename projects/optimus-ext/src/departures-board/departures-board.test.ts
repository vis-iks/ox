import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Departure, OxDeparturesBoard, OxDeparturesBoardNote } from './departures-board';

const ROWS: readonly Departure[] = [
  { id: '1', time: { planned: '08:12', delay: 5 }, mode: 'train', line: 'IC', destination: 'Utrecht', platform: '4', plannedPlatform: '3', crowding: 2, note: 'via Gouda' },
  { id: '2', time: { planned: '08:15' }, mode: 'bus', line: '44', destination: 'Zuidplein', platform: 'K', cancelled: true, crowding: 3 },
];
function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxDeparturesBoard);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

@Component({ imports: [OxDeparturesBoard, OxDeparturesBoardNote], template: `<ox-departures-board [departures]="rows"><ng-template oxDeparturesBoardNote let-departure>own {{ departure.id }}</ng-template></ox-departures-board>` })
class Host {
  readonly rows = ROWS;
}

describe('OxDeparturesBoard', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a table with a row for each departure', () => {
    const { host } = render({ departures: ROWS, ariaLabel: 'Departures from Rotterdam' });
    expect(host.querySelector('[role=table]')?.getAttribute('aria-label')).toBe('Departures from Rotterdam');
    expect(host.querySelectorAll('[role=columnheader]')).toHaveLength(4);
    const rows = [...host.querySelectorAll('.ox-departuresboard-row:not(.ox-departuresboard-head)')];
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelectorAll('[role=cell]')).toHaveLength(4);
    for (const part of ['5 minutes late', 'via Gouda', 'was 3', 'Busy']) expect(rows[0].textContent).toContain(part);
  });

  it('says that a ride is cancelled, without platform or crowding', () => {
    const { host } = render({ departures: [ROWS[1]] });
    expect(host.textContent).toContain('Cancelled');
    expect(host.querySelector('ox-transit-platform, ox-crowding')).toBeNull();
  });

  it('has buttons with selectable, links with href, and says what was pressed', () => {
    const { fixture, host } = render({ departures: [ROWS[0], { ...ROWS[1], href: '#2' }], selectable: true });
    const pressed: string[] = [];
    fixture.componentInstance.onSelect.subscribe(({ originalEvent, departure }) => {
      originalEvent.preventDefault();
      pressed.push(departure.id);
    });
    (host.querySelector('button') as HTMLButtonElement).click();
    (host.querySelector('a') as HTMLAnchorElement).click();
    expect(pressed).toEqual(['1', '2']);
    expect(render({ departures: ROWS }).host.querySelector('button, a')).toBeNull();
  });

  it('says so when there is nothing', () => {
    expect(render({ departures: [] }).host.textContent).toContain('No departures');
  });

  it('draws your own note', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('own 1');
    expect(text).not.toContain('via Gouda');
  });
});
