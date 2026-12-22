import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { MINUTE } from 'optimus-ext/time-scale';
import { OxEventLane, OxEventMarker, OxEventState, OxEventTimeline, OxEventToolbar, type OxTimelineEvent, type OxTimelineLane } from './event-timeline';

const T0 = Date.UTC(2026, 9, 10, 9, 0, 0);
const LANES: readonly OxTimelineLane[] = [
  { id: 'web', label: 'Web', icon: 'pi-globe' },
  { id: 'api', label: 'API' },
];
const EVENTS: readonly OxTimelineEvent[] = [
  { id: 'e1', laneId: 'web', start: T0 + 2 * MINUTE, label: 'Deploy', severity: 'info' },
  { id: 'e2', laneId: 'api', start: T0 + 6 * MINUTE, end: T0 + 20 * MINUTE, label: 'Slow', severity: 'warn', statusText: 'Warning' },
  { id: 'e3', laneId: 'api', start: T0 + 10 * MINUTE, label: 'Timeout', severity: 'danger', tone: 'var(--p-teal-500)', icon: 'pi-truck' },
  { id: 'lost', laneId: 'nowhere', start: T0 + 3 * MINUTE, label: 'Nowhere' },
];
const WINDOW = { from: T0, to: T0 + 30 * MINUTE };

@Component({
  imports: [OxEventTimeline, OxEventMarker],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="events" [window]="window" timeZone="UTC" [(time)]="time">
      <ng-template oxEventMarker let-view><b class="mine">{{ view.event.label }}:{{ view.span }}</b></ng-template>
    </ox-event-timeline>
  `,
})
class MarkerSlot {
  readonly lanes = LANES;
  readonly events = EVENTS;
  readonly window = WINDOW;
  readonly time = signal<number | null>(T0 + 5 * MINUTE);
}

@Component({
  imports: [OxEventTimeline, OxEventLane],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="events" [window]="window" timeZone="UTC">
      <ng-template oxEventLane let-view><em class="lane">{{ view.lane.label }} {{ view.count }}</em></ng-template>
    </ox-event-timeline>
  `,
})
class LaneSlot {
  readonly lanes = LANES;
  readonly events = EVENTS;
  readonly window = WINDOW;
}

@Component({
  imports: [OxEventTimeline, OxEventToolbar, OxEventState],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="[]">
      <ng-template oxEventToolbar let-view><button class="fit" (click)="view.fit()">fit {{ view.time }}</button></ng-template>
      <ng-template oxEventState><p class="busy"></p></ng-template>
    </ox-event-timeline>
  `,
})
class ToolbarAndState {
  readonly lanes = LANES;
}

@Component({
  imports: [OxEventTimeline, OxEventToolbar],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="events" [(window)]="window" [(time)]="time" [(selectedId)]="selected" (onSelect)="picks.push($event.id)">
      <ng-template oxEventToolbar let-view>
        <button class="in" (click)="view.zoom(2)">{{ view.time }}</button>
        <button class="pan" (click)="view.pan(1)">{{ view.time }}</button>
        <button class="fit" (click)="view.fit()">{{ view.time }}</button>
      </ng-template>
    </ox-event-timeline>
  `,
})
class Controlled {
  readonly lanes = LANES;
  readonly events = EVENTS;
  readonly window = signal<{ from: number; to: number } | null>(WINDOW);
  readonly time = signal<number | null>(T0 + 15 * MINUTE);
  readonly selected = signal<string | null>(null);
  readonly picks: string[] = [];
}

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function key(element: Element, name: string): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

describe('OxEventTimeline', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxEventTimeline);
    document.body.appendChild(fixture.nativeElement);
    for (const [name, value] of Object.entries({ lanes: LANES, events: EVENTS, window: WINDOW, locale: 'en-GB', timeZone: 'UTC', ...inputs })) fixture.componentRef.setInput(name, value);
    await settle(fixture);
    return fixture;
  }

  it('draws lanes with their events, a dot or a bar, the playhead, and says each event in words', async () => {
    const fixture = await render({ time: T0 + 5 * MINUTE, pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Event timeline');
    expect(host.querySelector('.ox-event-timeline-corner')?.textContent).toBe('Lanes');
    expect([...host.querySelectorAll('.ox-event-timeline-label:not(.ox-event-timeline-corner)')].map((e) => e.textContent?.trim())).toEqual(['Web', 'API']);
    const events = [...host.querySelectorAll('[data-ox-event]')];
    expect(events.length).toBe(3);
    expect(events[0].getAttribute('aria-label')).toBe('Deploy, 09:02:00');
    expect(events[1].getAttribute('aria-label')).toBe('Slow, 09:06:00 – 09:20:00, Warning');
    expect(events[1].classList.contains('ox-event-timeline-event-span')).toBe(true);
    expect(events[1].querySelector('.ox-event-timeline-event-text')?.textContent).toBe('Slow');
    expect(events[0].querySelector('.pi-info-circle')).not.toBeNull();
    expect(events[2].querySelector('.pi-truck')).not.toBeNull();
    expect((events[2] as HTMLElement).style.getPropertyValue('--ox-event-tone')).toBe('var(--p-teal-500)');
    expect(host.querySelector('.ox-event-timeline-playhead')).not.toBeNull();
    const slider = host.querySelector('[role="slider"]');
    expect(slider?.getAttribute('aria-valuetext')).toBe('09:05:00');
    expect(slider?.getAttribute('aria-describedby')).toBe(host.querySelector('.ox-event-timeline-help')?.id);
    fixture.destroy();
  });

  it('draws no playhead without a time, and says there are no events', async () => {
    const fixture = await render({ time: null });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-event-timeline-playhead')).toBeNull();
    fixture.componentRef.setInput('events', []);
    fixture.detectChanges();
    expect(host.querySelector('.ox-event-timeline-empty')?.textContent).toBe('No events.');
    expect(host.querySelector('[role="slider"]')).toBeNull();
    fixture.destroy();
  });

  it('steps the playhead from the keyboard, jumps between events and zooms', async () => {
    const fixture = await render({ time: T0 + 5 * MINUTE });
    const host = fixture.nativeElement as HTMLElement;
    const slider = host.querySelector<HTMLElement>('[role="slider"]')!;
    const time = () => fixture.componentInstance.time();
    key(slider, 'ArrowRight');
    expect(time()).toBeGreaterThan(T0 + 5 * MINUTE);
    key(slider, 'Home');
    expect(time()).toBe(T0);
    key(slider, 'End');
    expect(time()).toBeGreaterThan(T0 + 25 * MINUTE);
    fixture.componentRef.setInput('window', WINDOW);
    fixture.detectChanges();
    key(slider, 'Home');
    key(slider, ']');
    fixture.detectChanges();
    expect(time()).toBe(T0 + 2 * MINUTE);
    expect(fixture.componentInstance.selectedId()).toBe('e1');
    const before = fixture.componentInstance.window();
    key(slider, '+');
    fixture.detectChanges();
    const after = fixture.componentInstance.window()!;
    expect(after.to - after.from).toBeLessThan(before!.to - before!.from);
    fixture.destroy();
  });

  it('picks an event by click, moving the playhead and reporting it', async () => {
    const fixture = TestBed.createComponent(Controlled);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    host.querySelectorAll<HTMLElement>('[data-ox-event]')[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.picks).toEqual(['e2']);
    expect(fixture.componentInstance.selected()).toBe('e2');
    expect(fixture.componentInstance.time()).toBe(T0 + 6 * MINUTE);
    expect(host.querySelectorAll('[aria-pressed="true"]').length).toBe(1);
    fixture.destroy();
  });

  it('moves the window from the toolbar slot: zoom, pan, fit', async () => {
    const fixture = TestBed.createComponent(Controlled);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const width = () => {
      const view = fixture.componentInstance.window()!;
      return view.to - view.from;
    };
    host.querySelector<HTMLElement>('.in')!.click();
    fixture.detectChanges();
    expect(width()).toBe(15 * MINUTE);
    const from = fixture.componentInstance.window()!.from;
    host.querySelector<HTMLElement>('.pan')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.window()!.from).toBeGreaterThan(from);
    host.querySelector<HTMLElement>('.fit')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.window()!.from).toBeLessThanOrEqual(T0 + 2 * MINUTE);
    fixture.destroy();
  });

  it('follows the playhead while playing', async () => {
    const fixture = await render({ time: T0 + 5 * MINUTE, playing: true });
    fixture.componentRef.setInput('time', T0 + 50 * MINUTE);
    await settle(fixture);
    const view = fixture.componentInstance.window()!;
    expect(view.from).toBeLessThanOrEqual(T0 + 50 * MINUTE);
    expect(view.to).toBeGreaterThanOrEqual(T0 + 50 * MINUTE);
    fixture.destroy();
  });

  it('takes its words from the translation, also when it changes', async () => {
    const fixture = await render();
    const host = fixture.nativeElement as HTMLElement;
    TestBed.inject(Optimus).setTranslation({ oxEventTimelineLanes: 'Bron', aria: { oxEventTimelineLabel: 'Tijdlijn', oxEventTimelinePlayhead: 'Afspeelkop' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('.ox-event-timeline-corner')?.textContent).toBe('Bron');
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Tijdlijn');
    expect(host.querySelector('[role="slider"]')?.getAttribute('aria-label')).toBe('Afspeelkop');
    fixture.destroy();
  });

  it('draws what is inside an event and keeps its button, its description and its keys', async () => {
    const fixture = TestBed.createComponent(MarkerSlot);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.mine').length).toBe(3);
    expect(host.querySelector('.ox-event-timeline-event-text')).toBeNull();
    const event = host.querySelector<HTMLElement>('[data-ox-event]')!;
    expect(event.getAttribute('role')).toBe('button');
    expect(event.getAttribute('aria-label')).toBe('Deploy, 09:02:00');
    event.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.time()).toBe(T0 + 2 * MINUTE);
    expect(host.querySelector('[role="slider"]')).not.toBeNull();
    fixture.destroy();
  });

  it('draws a lane’s name cell and leaves its row alone', async () => {
    const fixture = TestBed.createComponent(LaneSlot);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.lane')].map((e) => e.textContent)).toEqual(['Web 1', 'API 2']);
    expect(host.querySelectorAll('.ox-event-timeline-lane').length).toBe(2);
    expect(host.querySelector('.ox-event-timeline-lane-name')).toBeNull();
    fixture.destroy();
  });

  it('puts what oxEventState holds in place of the lanes and keeps the toolbar working', async () => {
    const fixture = TestBed.createComponent(ToolbarAndState);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.busy')).not.toBeNull();
    expect(host.querySelector('[role="group"]')).toBeNull();
    expect(host.querySelector('.fit')).not.toBeNull();
    host.querySelector<HTMLElement>('.fit')!.click();
    fixture.detectChanges();
    fixture.destroy();
  });
});
