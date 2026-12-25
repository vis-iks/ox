import { ChangeDetectionStrategy, Component, DestroyRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { type OpeningException, type OpeningMinutes, type OpeningSpan, openingSpansOn, openingStateAt } from './opening-hours-model';
import { OpeningHoursStyle } from './opening-hours-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface OpeningHoursPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  state?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  week?: Record<string, unknown>;
  day?: Record<string, unknown>;
  time?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `{time}` and `{day}` are filled in. `week`, the name of the list, is under `translation.aria`. */
export const OPENING_HOURS_TRANSLATION_KEYS = {
  open: 'oxOpeningHoursOpen',
  closed: 'oxOpeningHoursClosed',
  closesSoon: 'oxOpeningHoursClosesSoon',
  opensSoon: 'oxOpeningHoursOpensSoon',
  until: 'oxOpeningHoursUntil',
  opensAt: 'oxOpeningHoursOpensAt',
  opensOn: 'oxOpeningHoursOpensOn',
  allDay: 'oxOpeningHoursAllDay',
  week: 'oxOpeningHoursWeek',
} as const;
type TextKey = keyof typeof OPENING_HOURS_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  open: 'Open',
  closed: 'Closed',
  closesSoon: 'Closes soon',
  opensSoon: 'Opens soon',
  until: 'until {time}',
  opensAt: 'opens at {time}',
  opensOn: 'opens {day} at {time}',
  allDay: 'Open 24 hours',
  week: 'Opening hours',
};

const OPENING_HOURS_INSTANCE = new InjectionToken<OxOpeningHours>('OPENING_HOURS_INSTANCE');

/**
 * Whether a shop, a museum or a desk is open now and until when, on one line; press it for the hours of every
 * day, with today marked. A day can have a break or go on after midnight, and `exceptions` are the days that
 * differ, such as holidays. The hours are those of the place itself: give it its own time as `now` when the
 * reader is in another time zone.
 *
 * ```html
 * <ox-opening-hours [hours]="[{ days: [2, 3, 4, 5, 6, 0], from: '10:00', to: '18:00' }]" />
 * ```
 */
@Component({
  selector: 'ox-opening-hours',
  imports: [Bind, ChevronDownIcon],
  template: `
    @if (collapsible()) {
      <button type="button" [class]="cx('summary')" [pBind]="ptm('summary')" [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
        <span [class]="cx('state', state())" [pBind]="ptm('state')">{{ word() }}</span>{{ detail() ? ' ' : '' }}
        @if (detail()) { <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ detail() }}</span> }
        <svg data-p-icon="chevron-down" [class]="cx('icon', { open: expanded() })" [pBind]="ptm('icon')" aria-hidden="true" />
      </button>
    } @else {
      <span [class]="cx('summary')" [pBind]="ptm('summary')">
        <span [class]="cx('state', state())" [pBind]="ptm('state')">{{ word() }}</span>{{ detail() ? ' ' : '' }}
        @if (detail()) { <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ detail() }}</span> }
      </span>
    }
    @if (expanded()) {
      <dl [class]="cx('week')" [pBind]="ptm('week')" [attr.aria-label]="texts().week">
        @for (day of days(); track day.name) {
          <dt [class]="cx('day', day)" [pBind]="ptm('day')">{{ day.name }}</dt>
          <dd [class]="cx('time', day)" [pBind]="ptm('time')">@for (span of day.spans; track $index) { <span>{{ span }}</span> }</dd>
        }
      </dl>
    }
  `,
  providers: [OpeningHoursStyle, { provide: OPENING_HOURS_INSTANCE, useExisting: OxOpeningHours }, { provide: PARENT_INSTANCE, useExisting: OxOpeningHours }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxOpeningHours extends BaseComponent<OpeningHoursPassThrough> {
  componentName = 'OxOpeningHours';
  $pcOxOpeningHours: OxOpeningHours | undefined = inject(OPENING_HOURS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(OpeningHoursStyle);

  /** The hours of a week: spans of time, each on one or more days. */
  readonly hours = input.required<readonly OpeningSpan[]>();
  /** The days that differ: holidays, a late evening. */
  readonly exceptions = input<readonly OpeningException[]>([]);
  /** The moment to look at; by default now, and it goes along with the clock. */
  readonly now = input<Date | null>(null);
  /** The hours of all days show; two-way. */
  readonly expanded = model(false);
  /** Makes the line a button that opens the hours; off, it only says whether it is open. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** How many minutes before it closes or opens it says so. */
  readonly soon = input(60);
  /** The day the list begins with: 1 is Monday, 0 Sunday. */
  readonly firstDay = input(1);
  /** The language of the days and times (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly clock = signal(new Date());
  private readonly at = computed(() => this.now() ?? this.clock());
  /** Whether it is open, and when that changes. */
  readonly state = computed(() => openingStateAt(this.hours(), this.at(), this.exceptions(), this.soon()));
  protected readonly word = computed(() => {
    const { open, soon, changes } = this.state();
    const texts = this.texts();
    return open ? (!changes ? texts.allDay : soon ? texts.closesSoon : texts.open) : soon ? texts.opensSoon : texts.closed;
  });
  protected readonly detail = computed(() => {
    const { open, changes } = this.state();
    if (!changes) return '';
    const time = this.time(changes);
    if (open) return fillText(this.texts().until, { time });
    return changes.toDateString() === this.at().toDateString() ? fillText(this.texts().opensAt, { time }) : fillText(this.texts().opensOn, { time, day: this.dayName(changes) });
  });
  protected readonly days = computed(() => {
    const at = this.at();
    // The seven days from today on, so that a holiday this week shows, put in the order of the week.
    return Array.from({ length: 7 }, (_, ahead) => new Date(at.getFullYear(), at.getMonth(), at.getDate() + ahead))
      .sort((a, b) => ((a.getDay() - this.firstDay() + 7) % 7) - ((b.getDay() - this.firstDay() + 7) % 7))
      .map((day) => {
        const spans = openingSpansOn(this.hours(), day, this.exceptions()).map((span) => this.span(day, span));
        return { name: this.dayName(day), today: day.toDateString() === at.toDateString(), spans: spans.length ? spans : [this.texts().closed] };
      });
  });

  constructor() {
    super();
    const timer = setInterval(() => this.clock.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private span(day: Date, { from, to }: OpeningMinutes): string {
    if (to - from >= 1440) return this.texts().allDay;
    const at = (minutes: number): string => this.time(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes));
    return `${at(from)} – ${at(to)}`;
  }
  private time(at: Date): string {
    // 9:00 AM, but 09:00.
    const { hour12 } = new Intl.DateTimeFormat(this.locale(), { hour: 'numeric' }).resolvedOptions();
    return new Intl.DateTimeFormat(this.locale(), { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit' }).format(at);
  }
  private dayName(day: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'long' }).format(day);
  }
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, OPENING_HOURS_TRANSLATION_KEYS, DEFAULT_TEXTS, ['week']);
  }
}
