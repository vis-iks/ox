import { Component, type ElementRef, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { type NamedCalendar, OX_CALENDAR_IMPORTS } from 'optimus-ext/calendar';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { type EventMove, type SchedulerEvent, type SlotPick, addDays, todayLocal } from 'optimus-ext/scheduler';

/** The fields of the editor; an all-day event's last day is the day itself, not the midnight after it. */
export interface EventDraft {
  readonly id: string | null;
  readonly title: string;
  readonly calendarId: string;
  readonly allDay: boolean;
  readonly start: string | null;
  readonly end: string | null;
  readonly location: string;
}

const CALENDARS: readonly NamedCalendar[] = [
  { id: 'work', name: 'Work', hue: 'blue', icon: 'pi pi-briefcase' },
  { id: 'team', name: 'Team', hue: 'violet', icon: 'pi pi-users' },
  { id: 'home', name: 'Home', hue: 'green', icon: 'pi pi-home' },
];
const TODAY = todayLocal();
const event = (id: string, title: string, calendarId: string, days: number, from: string, to: string, location: string | null = null): SchedulerEvent => ({
  id,
  title,
  icon: null,
  calendarId,
  start: `${addDays(TODAY, days)}T${from}`,
  end: `${addDays(TODAY, days)}T${to}`,
  allDay: false,
  roomId: null,
  location,
});
const EVENTS: readonly SchedulerEvent[] = [
  event('1', 'Standup', 'team', 0, '09:00', '09:30'),
  event('2', 'Design review', 'work', 0, '10:00', '11:30', 'Harbour room'),
  event('3', 'Lunch with Ana', 'home', 1, '12:30', '13:30', 'Canteen'),
  event('4', 'Planning', 'work', -1, '13:00', '15:00'),
  { ...event('5', 'Offsite', 'team', 2, '00:00', '00:00'), end: `${addDays(TODAY, 4)}T00:00`, allDay: true },
];

const pad = (value: number): string => String(value).padStart(2, '0');

/** An hour after `start`, also past midnight. */
export function hourLater(start: string): string {
  const hour = Number(start.slice(11, 13)) + 1;
  return hour < 24 ? `${start.slice(0, 11)}${pad(hour)}${start.slice(13, 16)}` : `${addDays(start.slice(0, 10), 1)}T00${start.slice(13, 16)}`;
}

/** The event's fields for the editor. */
export function draftOf(item: SchedulerEvent): EventDraft {
  const end = item.allDay ? `${addDays(item.end.slice(0, 10), -1)}T00:00` : item.end;
  return { id: item.id, title: item.title, calendarId: item.calendarId, allDay: item.allDay, start: item.start, end, location: item.location ?? '' };
}

/** Start and end as the calendar keeps them, or `null` when they are missing or the wrong way round. */
export function spanOf(draft: EventDraft): { readonly start: string; readonly end: string } | null {
  if (!draft.start || !draft.end) return null;
  if (!draft.allDay) return draft.end > draft.start ? { start: draft.start, end: draft.end } : null;
  const [first, last] = [draft.start.slice(0, 10), draft.end.slice(0, 10)];
  return last >= first ? { start: `${first}T00:00`, end: `${addDays(last, 1)}T00:00` } : null;
}

/**
 * An agenda: the whole calendar, and a dialog to add, change and delete an event. Press an empty half
 * hour or "New event"; drag an event to move it. Replace `EVENTS` and `CALENDARS` with your own data,
 * and save in `save()`, `remove()` and `move()`.
 */
@Component({
  selector: 'ox-agenda-page',
  imports: [Button, Checkbox, Dialog, FormsModule, InputText, OX_CALENDAR_IMPORTS, OxDatetimePicker, Select],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-calendar { flex: 1; min-height: 0; }
    form { display: grid; gap: 1rem; }
    .field { display: grid; gap: 0.375rem; min-width: 0; }
    .field label { font-size: 0.875rem; font-weight: 600; }
    .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem; }
    .check { display: flex; align-items: center; gap: 0.5rem; }
    .error { margin: 0; color: var(--p-red-500); font-size: 0.8125rem; }
    .row { display: flex; gap: 0.5rem; }
    .space { flex: 1; }
  `,
  template: `
    <ox-calendar [events]="events()" [calendars]="calendars" [(date)]="date" [(view)]="view" [openId]="draft()?.id ?? null" (onEventClick)="edit($event.event)" (onSlotPick)="addAt($event)" (onMove)="move($event)">
      <p-button oxCalendarActions size="small" icon="pi pi-plus" label="New event" (onClick)="addAt({ date: date(), time: '09:00' })" />
    </ox-calendar>
    <p-dialog closeAriaLabel="Close" [header]="draft()?.id ? 'Edit event' : 'New event'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [focusOnShow]="false" (onShow)="titleField()?.nativeElement.focus()" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="draft() !== null" (visibleChange)="close($event)">
      @if (draft(); as fields) {
        <form (submit)="$event.preventDefault(); save()">
          <div class="field">
            <label for="event-title">Title</label>
            <input #title pInputText id="event-title" name="title" autocomplete="off" [ngModel]="fields.title" (ngModelChange)="set({ title: $event })" [attr.aria-invalid]="tried() && !fields.title.trim()" />
          </div>
          <span class="check"><p-checkbox inputId="event-all-day" name="allDay" [binary]="true" [ngModel]="fields.allDay" (ngModelChange)="set({ allDay: $event })" /><label for="event-all-day">All day</label></span>
          <div class="pair">
            @if (fields.allDay) {
              <div class="field">
                <label for="event-first">First day</label>
                <input pInputText id="event-first" name="first" type="date" [ngModel]="fields.start?.slice(0, 10)" (ngModelChange)="setStart($event ? $event + 'T00:00' : null)" />
              </div>
              <div class="field">
                <label for="event-last">Last day</label>
                <input pInputText id="event-last" name="last" type="date" [ngModel]="fields.end?.slice(0, 10)" (ngModelChange)="set({ end: $event ? $event + 'T00:00' : null })" />
              </div>
            } @else {
              <div class="field">
                <label for="event-start">Starts</label>
                <ox-datetime-picker inputId="event-start" name="start" [clearable]="false" [ngModel]="fields.start" (ngModelChange)="setStart($event)" />
              </div>
              <div class="field">
                <label for="event-end">Ends</label>
                <ox-datetime-picker inputId="event-end" name="end" [clearable]="false" [min]="fields.start" [ngModel]="fields.end" (ngModelChange)="set({ end: $event })" />
              </div>
            }
          </div>
          <div class="pair">
            <div class="field">
              <label for="event-calendar">Calendar</label>
              <p-select inputId="event-calendar" name="calendar" appendTo="body" [fluid]="true" [options]="calendarOptions" optionLabel="name" optionValue="id" [ngModel]="fields.calendarId" (ngModelChange)="set({ calendarId: $event })" />
            </div>
            <div class="field">
              <label for="event-location">Where</label>
              <input pInputText id="event-location" name="location" autocomplete="off" [ngModel]="fields.location" (ngModelChange)="set({ location: $event })" />
            </div>
          </div>
          @if (tried() && problem(); as text) {
            <p class="error" role="alert">{{ text }}</p>
          }
          <div class="row">
            @if (fields.id; as id) {
              <p-button type="button" severity="danger" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="remove(id)" />
            }
            <span class="space"></span>
            <p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="draft.set(null)" />
            <p-button type="submit" label="Save" />
          </div>
        </form>
      }
    </p-dialog>
  `,
})
export class AgendaPage {
  readonly calendars = CALENDARS;
  readonly calendarOptions = [...CALENDARS];
  readonly events = signal(EVENTS);
  readonly date = signal(TODAY);
  readonly view = signal('week');
  readonly draft = signal<EventDraft | null>(null);
  /** Save was pressed once: from then on the editor says what is missing. */
  readonly tried = signal(false);
  readonly titleField = viewChild<ElementRef<HTMLInputElement>>('title');
  private readonly nextId = signal(0);

  readonly problem = computed(() => {
    const draft = this.draft();
    if (!draft) return null;
    if (!draft.title.trim()) return 'Give the event a title.';
    return spanOf(draft) ? null : 'The end is before the start.';
  });

  addAt(slot: SlotPick): void {
    const start = `${slot.date}T${slot.time}`;
    this.start({ id: null, title: '', calendarId: CALENDARS[0].id, allDay: false, start, end: hourLater(start), location: '' });
  }

  edit(item: SchedulerEvent): void {
    this.start(draftOf(item));
  }

  set(change: Partial<EventDraft>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }

  /** A later start takes the end along, so the two stay the right way round. */
  setStart(start: string | null): void {
    const draft = this.draft();
    if (!draft) return;
    const behind = start !== null && (draft.end === null || (draft.allDay ? draft.end < start : draft.end <= start));
    this.set({ start, end: behind ? (draft.allDay ? start : hourLater(start)) : draft.end });
  }

  save(): void {
    const draft = this.draft();
    const span = draft ? spanOf(draft) : null;
    this.tried.set(true);
    if (!draft || !span || this.problem()) return;
    const fields = { ...span, title: draft.title.trim(), calendarId: draft.calendarId, allDay: draft.allDay, location: draft.location.trim() || null };
    if (draft.id === null) this.events.update((list) => [...list, { id: `new-${this.next()}`, icon: null, roomId: null, ...fields }]);
    else this.events.update((list) => list.map((item) => (item.id === draft.id ? { ...item, ...fields } : item)));
    this.draft.set(null);
  }

  remove(id: string): void {
    this.events.update((list) => list.filter((item) => item.id !== id));
    this.draft.set(null);
  }

  move(change: EventMove): void {
    this.events.update((list) => list.map((item) => (item.id === change.id ? { ...item, start: change.start, end: change.end } : item)));
  }

  close(visible: boolean): void {
    if (!visible) this.draft.set(null);
  }

  private start(draft: EventDraft): void {
    this.tried.set(false);
    this.draft.set(draft);
  }

  private next(): number {
    const own = this.nextId();
    this.nextId.set(own + 1);
    return own;
  }
}
