import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { Tag } from '@openng/optimus-ui/tag';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { TransitModeIcon } from 'optimus-ext/transit-line';
import { map } from 'rxjs';
import { type BookingCardData, type BookingEnd, type BookingKind, type BookingState, bookingDays, bookingTime, isByDay } from './booking-card-model';
import { BookingCardStyle } from './booking-card-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface BookingCardPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  head?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  names?: Record<string, unknown>;
  title?: Record<string, unknown>;
  by?: Record<string, unknown>;
  state?: Record<string, unknown>;
  body?: Record<string, unknown>;
  end?: Record<string, unknown>;
  label?: Record<string, unknown>;
  main?: Record<string, unknown>;
  place?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  way?: Record<string, unknown>;
  line?: Record<string, unknown>;
  notice?: Record<string, unknown>;
  foot?: Record<string, unknown>;
  facts?: Record<string, unknown>;
  fact?: Record<string, unknown>;
  code?: Record<string, unknown>;
  price?: Record<string, unknown>;
  files?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `{code}` and `{count}` are filled in. `copy`, `copied`, `files` and `daysLater` are read aloud only and are under `translation.aria`. */
export const BOOKING_CARD_TRANSLATION_KEYS = {
  booked: 'oxBookingCardBooked',
  held: 'oxBookingCardHeld',
  waiting: 'oxBookingCardWaiting',
  cancelled: 'oxBookingCardCancelled',
  checkIn: 'oxBookingCardCheckIn',
  checkOut: 'oxBookingCardCheckOut',
  pickUp: 'oxBookingCardPickUp',
  bringBack: 'oxBookingCardBringBack',
  code: 'oxBookingCardCode',
  price: 'oxBookingCardPrice',
  copy: 'oxBookingCardCopy',
  copied: 'oxBookingCardCopied',
  files: 'oxBookingCardFiles',
  daysLater: 'oxBookingCardDaysLater',
} as const;
type TextKey = keyof typeof BOOKING_CARD_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  booked: 'Booked',
  held: 'On hold',
  waiting: 'Not confirmed',
  cancelled: 'Cancelled',
  checkIn: 'Check in',
  checkOut: 'Check out',
  pickUp: 'Pick up',
  bringBack: 'Return',
  code: 'Booking code',
  price: 'Price',
  copy: 'Copy the booking code {code}',
  copied: 'Copied',
  files: 'Files',
  daysLater: '{count} days later',
};
const SEVERITIES: Readonly<Record<BookingState, 'success' | 'warn' | 'info' | 'secondary'>> = { booked: 'success', held: 'warn', waiting: 'info', cancelled: 'secondary' };
/** What is not a vehicle, on the 24 × 24 box of the vehicles' icons. */
const GLYPHS: Readonly<Partial<Record<BookingKind, string>>> = {
  hotel: 'M2 5h2.2v7H12V7h6a4 4 0 0 1 4 4v8h-2.2v-3H4.2v3H2ZM8 7.2a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM14.2 9.2V12h5.6v-1a1.8 1.8 0 0 0-1.8-1.8Z',
  table: 'M5 2h1.6v6H8V2h1.6v6H11V2h1.6v7a3.4 3.4 0 0 1-2.6 3.3V22H7.6v-9.7A3.4 3.4 0 0 1 5 9ZM15 8.5C15 4.5 16.8 2 19.4 2v20H17v-7h-2Z',
  ticket: 'M3 5h18a1 1 0 0 1 1 1v3.6a2.4 2.4 0 0 0 0 4.8V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3.6a2.4 2.4 0 0 0 0-4.8V6a1 1 0 0 1 1-1ZM14 7.2v2.2h1.8V7.2ZM14 10.9v2.2h1.8v-2.2ZM14 14.6v2.2h1.8v-2.2Z',
  other: 'M6.5 2h2v2h7V2h2v2H20a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h2.5ZM5.2 9.5v9.3h13.6V9.5Z',
};

/** Draws the icon at the head of the card: the logo of an airline, a picture of the room. */
@Directive({ selector: 'ng-template[oxBookingCardIcon]' })
export class OxBookingCardIcon {
  readonly template = inject<TemplateRef<BookingCardIconContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxBookingCardIcon, context: unknown): context is BookingCardIconContext {
    void context;
    return true;
  }
}
/** What the slot for the icon gets. */
export interface BookingCardIconContext {
  readonly $implicit: BookingCardData;
}

const BOOKING_CARD_INSTANCE = new InjectionToken<OxBookingCard>('BOOKING_CARD_INSTANCE');

/**
 * Something that is booked, as a ticket shows it: a flight or a train from here to there, a room or a car from
 * day to day, a table or a visit at a time. With what one needs at the desk: the code to copy, the seats, the
 * files. Times are those of the place itself, and `+1` says that it ends a day later. Put your buttons in it
 * with `oxBookingCardActions`; other content comes below it all.
 *
 * ```html
 * <ox-booking-card [booking]="flight"><p-button oxBookingCardActions icon="pi pi-pencil" ariaLabel="Change" /></ox-booking-card>
 * ```
 */
@Component({
  selector: 'ox-booking-card',
  imports: [Bind, Button, ExclamationTriangleIcon, NgTemplateOutlet, Tag, TransitModeIcon],
  template: `
    @let own = booking();
    <div [class]="cx('head')" [pBind]="ptm('head')">
      <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true">
        @if (ownIcon(); as icon) {
          <ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: own }" />
        } @else if (glyph(); as path) {
          <svg viewBox="0 0 24 24"><path [attr.d]="path" fill="currentColor" fill-rule="evenodd" /></svg>
        } @else {
          <svg data-p-icon="ox-transit-mode" [mode]="$any(own.kind)" />
        }
      </span>
      <div [class]="cx('names')" [pBind]="ptm('names')">
        @if (openable()) {
          <button type="button" [class]="cx('title')" [pBind]="ptm('title')" (click)="onOpen.emit($event)">{{ own.title }}</button>
        } @else {
          <strong [class]="cx('title')" [pBind]="ptm('title')">{{ own.title }}</strong>
        }
        @if (own.by) { <span [class]="cx('by')" [pBind]="ptm('by')">{{ own.by }}</span> }
      </div>
      @if (own.state && (own.state !== 'booked' || showBooked())) { <p-tag [class]="cx('state')" [pBind]="ptm('state')" [severity]="severities[own.state]" [value]="texts()[own.state]" /> }
      <ng-content select="[oxBookingCardActions]" />
    </div>
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @for (end of ends(); track $index) {
        @if ($index) {
          <span [class]="cx('way')" [pBind]="ptm('way')"><span [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"></span>@if (own.duration) { <span>{{ own.duration }}</span> }</span>
        }
        <div [class]="cx('end', { last: $index === 1 })" [pBind]="ptm('end')">
          @if (end.label) { <span [class]="cx('label')" [pBind]="ptm('label')">{{ end.label }}</span> }
          <span [class]="cx('main')" [pBind]="ptm('main')">{{ end.main }}@if (end.later) { <sup aria-hidden="true">+{{ end.later }}</sup><span class="p-hidden-accessible"> {{ later(end.later) }}</span> }</span>
          @if (end.place || end.code) { <span [class]="cx('place')" [pBind]="ptm('place')">@if (end.code) { <strong>{{ end.code }}</strong> }{{ end.code && end.place ? ' ' : '' }}{{ end.place }}</span> }
          @for (line of end.details; track $index) { <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ line }}</span> }
        </div>
      }
    </div>
    @if (own.notice) { <p [class]="cx('notice')" [pBind]="ptm('notice')"><svg data-p-icon="exclamation-triangle" aria-hidden="true" />{{ own.notice }}</p> }
    @if (hasFoot()) {
      <div [class]="cx('foot')" [pBind]="ptm('foot')">
        <dl [class]="cx('facts')" [pBind]="ptm('facts')">
          @if (own.code; as code) {
            <div [class]="cx('fact')" [pBind]="ptm('fact')">
              <dt>{{ texts().code }}</dt>
              <dd><span [class]="cx('code')" [pBind]="ptm('code')">{{ code }}<p-button type="button" size="small" severity="secondary" [text]="true" [icon]="copied() ? 'pi pi-check' : 'pi pi-copy'" [autofocus]="false" [buttonProps]="noAutofocus" [ariaLabel]="copied() ? texts().copied : copyWords(code)" [attr.title]="copied() ? texts().copied : copyWords(code)" (onClick)="copy(code)" /></span></dd>
            </div>
          }
          @for (fact of own.facts ?? []; track fact.label) {
            <div [class]="cx('fact')" [pBind]="ptm('fact')"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
          }
          @if (own.price) { <div [class]="[cx('fact'), cx('price')]" [pBind]="ptm('price')"><dt>{{ texts().price }}</dt><dd>{{ own.price }}</dd></div> }
        </dl>
        @if (own.files?.length) {
          <ul [class]="cx('files')" [pBind]="ptm('files')" [attr.aria-label]="texts().files">
            @for (file of own.files; track file.name) { <li><a [href]="file.href" target="_blank" rel="noopener" [attr.download]="file.href.startsWith('data:') ? file.name : null">{{ file.name }}</a></li> }
          </ul>
        }
      </div>
    }
    <ng-content />
  `,
  providers: [BookingCardStyle, { provide: BOOKING_CARD_INSTANCE, useExisting: OxBookingCard }, { provide: PARENT_INSTANCE, useExisting: OxBookingCard }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'booking().title' },
  hostDirectives: [Bind],
})
export class OxBookingCard extends BaseComponent<BookingCardPassThrough> {
  componentName = 'OxBookingCard';
  $pcOxBookingCard: OxBookingCard | undefined = inject(BOOKING_CARD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(BookingCardStyle);

  /** The booking. */
  readonly booking = input.required<BookingCardData>();
  /** Makes the title a button (`onOpen`). */
  readonly openable = input(false, { transform: booleanAttribute });
  /** Says *Booked* too; without it only what needs attention has a word, so a list of bookings stays quiet. */
  readonly showBooked = input(false, { transform: booleanAttribute });
  /** The language of the days (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** `oxBookingCardIcon` as an input, for a wrapper that passes its own content on. */
  readonly iconTemplate = input<TemplateRef<BookingCardIconContext> | null>(null);
  /** The title was pressed. */
  readonly onOpen = output<MouseEvent>();
  /** After a copy of the code: `true` when it reached the clipboard. */
  readonly onCopy = output<boolean>();

  /** Optimus writes `autofocus` on every button unless told not to. */
  protected readonly noAutofocus = { autofocus: false };
  protected readonly severities = SEVERITIES;
  private readonly iconChild = contentChild(OxBookingCardIcon);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconChild()?.template ?? null);
  protected readonly glyph = computed(() => GLYPHS[this.booking().kind] ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly copied = signal(false);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  protected readonly hasFoot = computed(() => {
    const { code, facts, price, files } = this.booking();
    return !!(code || facts?.length || price || files?.length);
  });
  /** Both ends in words: the time large and the day under it, or the other way round for what is booked by the day. */
  protected readonly ends = computed(() => {
    const { kind, from, to } = this.booking();
    const [texts, byDay] = [this.texts(), isByDay(kind)];
    const words = kind === 'hotel' ? [texts.checkIn, texts.checkOut] : kind === 'car' ? [texts.pickUp, texts.bringBack] : [];
    const days = bookingDays({ from, to });
    return [from, ...(to ? [to] : [])].map((end: BookingEnd, index) => {
      const [day, time] = [this.dayName(end.at), bookingTime(end.at)];
      const large = byDay || !time;
      return { label: words[index] ?? '', main: large ? day : time, later: index && !large ? days : 0, place: end.place ?? '', code: end.code ?? '', details: [large ? time : day, end.detail].filter((line) => !!line) };
    });
  });

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected copyWords(code: string): string {
    return fillText(this.texts().copy, { code });
  }
  protected later(count: number): string {
    return fillText(this.texts().daysLater, { count });
  }
  protected async copy(code: string): Promise<void> {
    const done = await navigator.clipboard?.writeText(code).then(() => true, () => false) ?? false;
    this.copied.set(done);
    clearTimeout(this.timer());
    if (done) this.timer.set(setTimeout(() => this.copied.set(false), 2000));
    this.onCopy.emit(done);
  }
  private dayName(at: string): string {
    return new Intl.DateTimeFormat(this.locale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(Date.parse(`${at.slice(0, 10)}T00:00Z`));
  }
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, BOOKING_CARD_TRANSLATION_KEYS, DEFAULT_TEXTS, ['copy', 'copied', 'files', 'daysLater']);
  }
}
