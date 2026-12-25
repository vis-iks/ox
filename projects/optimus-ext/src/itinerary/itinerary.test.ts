import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxItinerary, OxItineraryStop, OxItineraryWay } from './itinerary';
import { type ItineraryMove, type ItineraryStep, type ItineraryStop, applyItineraryMove, stopNumbers } from './itinerary-model';

const MORNING: readonly ItineraryStop[] = [
  { id: 'coffee', title: 'Coffee', time: '09:00', until: '09:30', way: { mode: 'walk', minutes: 8, detail: '600 m' } },
  { id: 'train', title: 'Train to Delft', time: '10:02', fixed: true, icon: 'pi pi-ticket', locked: true, way: { mode: 'train', minutes: 14 } },
  { id: 'church', title: 'Old Church', time: '10:20', problem: 'Closed on Monday' },
];

@Component({
  imports: [CdkDropListGroup, OxItinerary],
  template: `
    <div cdkDropListGroup>
      <ox-itinerary listId="one" ariaLabel="Monday" [stops]="lists()['one']" [(activeId)]="active" (onMove)="move($event)" (onLeave)="left.set($event)" (onSelect)="picked.set($event.id)" />
      <ox-itinerary listId="two" [stops]="lists()['two']"><p oxItineraryEmpty>Nothing planned</p></ox-itinerary>
    </div>
  `,
})
class Host {
  readonly lists = signal<Readonly<Record<string, readonly ItineraryStop[]>>>({ one: MORNING, two: [] });
  readonly active = signal<string | null>(null);
  readonly left = signal<ItineraryStep | null>(null);
  readonly picked = signal('');
  move(move: ItineraryMove): void {
    this.lists.set(applyItineraryMove(this.lists(), move));
  }
}

@Component({
  imports: [OxItinerary, OxItineraryStop, OxItineraryWay],
  template: `<ox-itinerary [stops]="stops" [timed]="false"><ng-template oxItineraryStop let-stop let-number="number">{{ number ?? '-' }}:{{ stop.title }}</ng-template><ng-template oxItineraryWay let-from let-next="next" let-text="text">{{ from.id }} to {{ next.id }}, {{ text }}</ng-template></ox-itinerary>`,
})
class Slots {
  readonly stops = MORNING;
}

async function open() {
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const marker = (id: string) => host.querySelector<HTMLButtonElement>(`[data-itinerary-marker="${id}"]`)!;
  const press = async (id: string, key: string) => { marker(id).dispatchEvent(new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true })); await fixture.whenStable(); };
  return { fixture, page: fixture.componentInstance, host, marker, press, order: () => fixture.componentInstance.lists()['one'].map(({ id }) => id) };
}

describe('the model of an itinerary', () => {
  it('numbers the stops, but not what has an icon', () => {
    expect([...stopNumbers(MORNING)]).toEqual([['coffee', 1], ['church', 2]]);
  });

  it('moves a stop within a list and to another one', () => {
    const lists = { one: MORNING, two: [] };
    expect(applyItineraryMove(lists, { id: 'coffee', from: 'one', to: 'one', fromIndex: 0, toIndex: 2 })['one'].map(({ id }) => id)).toEqual(['train', 'church', 'coffee']);
    const moved = applyItineraryMove(lists, { id: 'church', from: 'one', to: 'two', fromIndex: 2, toIndex: 0 });
    expect([moved['one'].length, moved['two'].length]).toEqual([2, 1]);
    expect(applyItineraryMove(lists, { id: 'gone', from: 'one', to: 'two', fromIndex: 0, toIndex: 0 })).toBe(lists);
  });
});

describe('OxItinerary', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => document.querySelectorAll('body > div').forEach((own) => own.querySelector('ox-itinerary') && own.remove()));

  it('shows the times, the numbers, what is wrong, and the way between two stops', async () => {
    const { host, marker } = await open();
    const text = host.textContent!.replace(/\s+/g, ' ');
    for (const part of ['09:00', '09:30', 'Coffee', '8 min · 600 m', 'Closed on Monday', 'Nothing planned']) expect(text).toContain(part);
    expect(marker('coffee').getAttribute('aria-label')).toBe('1, Coffee');
    expect(marker('train').getAttribute('aria-label')).toBe('Train to Delft');
    expect(host.querySelectorAll('.ox-itinerary-way')).toHaveLength(2);
  });

  it('moves with Alt and the arrows, keeps the focus and says where it went', async () => {
    const { host, press, order } = await open();
    await press('church', 'ArrowUp');
    expect(order()).toEqual(['coffee', 'church', 'train']);
    expect(document.activeElement!.getAttribute('data-itinerary-marker')).toBe('church');
    expect(host.querySelector('[role=status]')!.textContent).toBe('Old Church moved to place 2 of 3');
  });

  it('asks for the list before or after when it goes past an end, and leaves a locked stop alone', async () => {
    const { page, press, order } = await open();
    await press('coffee', 'ArrowUp');
    expect(page.left()).toEqual({ id: 'coffee', from: 'one', past: 'start' });
    await press('train', 'ArrowDown');
    expect(order()).toEqual(['coffee', 'train', 'church']);
  });

  it('says which stop is under the pointer, and which one was pressed', async () => {
    const { fixture, page, marker } = await open();
    const row = marker('coffee').closest('li')!;
    row.dispatchEvent(new PointerEvent('pointerenter'));
    await fixture.whenStable();
    expect(page.active()).toBe('coffee');
    expect(row.classList).toContain('ox-itinerary-active');
    row.dispatchEvent(new PointerEvent('pointerleave'));
    expect(page.active()).toBeNull();
    marker('church').click();
    expect(page.picked()).toBe('church');
  });

  it('draws a stop and a way of your own', async () => {
    const fixture = TestBed.createComponent(Slots);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.ox-itinerary-body')].map((own) => own.textContent!.trim())).toEqual(['1:Coffee', '-:Train to Delft', '2:Old Church']);
    expect(host.querySelector('.ox-itinerary-way')!.textContent!.trim()).toBe('coffee to train, 8 min · 600 m');
    expect(host.querySelector('.ox-itinerary-time')).toBeNull();
  });
});
