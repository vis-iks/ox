import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, type TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import {
  type LocalDate,
  type SchedulerCalendar,
  type SchedulerEvent,
  type SchedulerEventClick,
  type SchedulerEventContext,
  type SchedulerEventView,
  type SchedulerIconContext,
  type SchedulerResource,
  OxSchedulerEvent,
  OxSchedulerIcon,
  eventView,
  fillText,
  longDay,
  readSchedulerTexts,
  todayLocal,
} from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import { agendaGroups } from './scheduler-agenda-model';
import { SchedulerAgendaStyle } from './scheduler-agenda-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SchedulerAgendaPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  day?: Record<string, unknown>;
  date?: Record<string, unknown>;
  dateText?: Record<string, unknown>;
  today?: Record<string, unknown>;
  entries?: Record<string, unknown>;
  row?: Record<string, unknown>;
  time?: Record<string, unknown>;
  timeText?: Record<string, unknown>;
  mark?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  main?: Record<string, unknown>;
  title?: Record<string, unknown>;
  where?: Record<string, unknown>;
  people?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, top-level keys of Optimus's `translation`: `allDay`, `today` (the badge on
 * today's heading), `empty`, and `people` (`{count}`). The list's name, `label`, is spoken, so it is
 * under `translation.aria`.
 */
export const SCHEDULER_AGENDA_TRANSLATION_KEYS = {
  allDay: 'oxSchedulerAllDay',
  today: 'oxSchedulerToday',
  empty: 'oxSchedulerAgendaEmpty',
  people: 'oxSchedulerAgendaPeople',
  label: 'oxSchedulerAgendaLabel',
} as const;

const DEFAULT_TEXTS = {
  allDay: 'All day',
  today: 'Today',
  empty: 'Nothing in these days.',
  people: '{count} people',
  label: 'Agenda',
};

const SCHEDULER_AGENDA_INSTANCE = new InjectionToken<OxSchedulerAgenda>('SCHEDULER_AGENDA_INSTANCE');

/**
 * The agenda: the days on screen as a list, each with its events in order (all-day items first,
 * then by start). Days without events are left out, so two busy weeks read at a glance. Every
 * event is a link when `eventHref` gives it an address, and a button otherwise.
 *
 * ```html
 * <ox-scheduler-agenda [days]="days" [events]="events" [calendars]="calendars" [eventHref]="href" />
 * ```
 */
@Component({
  selector: 'ox-scheduler-agenda',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #icon let-name let-size="size">
      @if (ownIcon(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: name, size }" />
      } @else {
        <i [class]="name" aria-hidden="true"></i>
      }
    </ng-template>

    <div [class]="cx('body')" [pBind]="ptm('body')" role="list" [attr.aria-label]="ariaLabel() ?? texts().label">
      @for (group of groups(); track group.day) {
        <section [class]="cx('day', { past: group.past })" [pBind]="ptm('day')" role="listitem">
          <h2 [class]="cx('date')" [pBind]="ptm('date')">
            <span [class]="cx('dateText')" [pBind]="ptm('dateText')">{{ group.title }}</span>
            @if (group.today) {
              <span [class]="cx('today')" [pBind]="ptm('today')">{{ texts().today }}</span>
            }
          </h2>
          <ul [class]="cx('entries')" [pBind]="ptm('entries')">
            @for (view of group.views; track view.event.id) {
              <li>
                <a
                  [class]="cx('row', { open: view.open })"
                  [pBind]="ptm('row')"
                  [style.--hue]="view.hue"
                  [attr.href]="view.href"
                  [attr.role]="view.href ? null : 'button'"
                  [attr.tabindex]="view.href ? null : 0"
                  (click)="eventClick($event, view)"
                  (keydown)="eventKey($event, view)"
                >
                  @if (ownEvent(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                  } @else {
                    <span [class]="cx('time')" [pBind]="ptm('time')"><span [class]="cx('timeText')" [pBind]="ptm('timeText')">{{ view.time ?? texts().allDay }}</span></span>
                    <span [class]="cx('mark')" [pBind]="ptm('mark')" aria-hidden="true"></span>
                    <span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: view.icon, size: 16 }" /></span>
                    <span [class]="cx('main')" [pBind]="ptm('main')">
                      <span [class]="cx('title')" [pBind]="ptm('title')">{{ view.title }}</span>
                      @if (view.where) {
                        <span [class]="cx('where')" [pBind]="ptm('where')">{{ view.where }}</span>
                      }
                    </span>
                    @if (view.people > 1) {
                      <span [class]="cx('people')" [pBind]="ptm('people')">{{ peopleText(view.people) }}</span>
                    }
                  }
                </a>
              </li>
            }
          </ul>
        </section>
      } @empty {
        <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
      }
    </div>
  `,
  providers: [SchedulerAgendaStyle, { provide: SCHEDULER_AGENDA_INSTANCE, useExisting: OxSchedulerAgenda }, { provide: PARENT_INSTANCE, useExisting: OxSchedulerAgenda }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSchedulerAgenda extends BaseComponent<SchedulerAgendaPassThrough> {
  componentName = 'OxSchedulerAgenda';
  $pcOxSchedulerAgenda: OxSchedulerAgenda | undefined = inject(SCHEDULER_AGENDA_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SchedulerAgendaStyle);

  /** The days to list, in order; days without events are left out. */
  readonly days = input<readonly LocalDate[]>([]);
  /** The events; one is listed on every day it touches. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** The calendars that colour the events and give them an icon. */
  readonly calendars = input<readonly SchedulerCalendar[]>([]);
  /** The resources whose names are the place line of an event booked on one. */
  readonly resources = input<readonly SchedulerResource[]>([]);
  /** Today, badged and not dimmed (earlier days are); the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** The locale the day names and times are said in. */
  readonly locale = input('en');
  /** A 12-hour clock (`9:30 AM`) instead of a 24-hour one. */
  readonly hour12 = input(false);
  /** The `id` of the open event, drawn highlighted. */
  readonly openId = input<string | null>(null);
  /** An event's address; an event with none is a button. Called inside the view, so it may read signals (a router's URL). */
  readonly eventHref = input<(event: SchedulerEvent) => string | null>(() => null);
  /** The icon of an event whose own and whose calendar's are missing. */
  readonly fallbackIcon = input('pi pi-calendar');
  /** The accessible name of the list (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A click on an event; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onEventClick = output<SchedulerEventClick>();

  /** `oxSchedulerEvent` and `oxSchedulerIcon` as inputs, for a wrapper that passes its own content on. */
  readonly eventTemplate = input<TemplateRef<SchedulerEventContext> | null>(null);
  /** The icon template as an input; the same as projecting `oxSchedulerIcon`. */
  readonly iconTemplate = input<TemplateRef<SchedulerIconContext> | null>(null);

  private readonly eventSlot = contentChild(OxSchedulerEvent);
  private readonly iconSlot = contentChild(OxSchedulerIcon);
  protected readonly ownEvent = computed(() => this.eventTemplate() ?? this.eventSlot()?.template ?? null);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly groups = computed(() => {
    const href = this.eventHref();
    return agendaGroups(this.days(), this.events(), this.today()).map((group) => ({
      day: group.day,
      past: group.past,
      today: group.today,
      title: longDay(group.day, this.locale()),
      views: group.events.map(
        (event): SchedulerEventView =>
          eventView(event, {
            part: 'agenda',
            calendars: this.calendars(),
            resources: this.resources(),
            locale: this.locale(),
            hour12: this.hour12(),
            openId: this.openId(),
            href: href(event),
            fallbackIcon: this.fallbackIcon(),
            show: { icon: true, time: true, where: true },
          }),
      ),
    }));
  });

  protected peopleText(count: number): string {
    return fillText(this.texts().people, { count });
  }

  protected eventClick(event: MouseEvent, view: SchedulerEventView): void {
    this.onEventClick.emit({ event: view.event, href: view.href, originalEvent: event });
  }

  /** An event without an address is a button: Enter and Space press it. */
  protected eventKey(event: KeyboardEvent, view: SchedulerEventView): void {
    if (view.href || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    this.onEventClick.emit({ event: view.event, href: null, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, SCHEDULER_AGENDA_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label']);
  }
}

/** Everything a page needs to use `ox-scheduler-agenda` with its slots. */
export const OX_SCHEDULER_AGENDA_IMPORTS = [OxSchedulerAgenda, OxSchedulerEvent, OxSchedulerIcon] as const;
