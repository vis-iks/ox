import { ChangeDetectionStrategy, Component, DestroyRef, InjectionToken, LOCALE_ID, ViewEncapsulation, afterNextRender, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { TimeAgoClock } from './time-ago-clock';
import { type TimeAgoFormat, momentOf, timeAgo } from './time-ago-model';
import { TimeAgoStyle } from './time-ago-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface TimeAgoPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  time?: Record<string, unknown>;
}

/** The one text of its own, as a key of Optimus's `translation`; the other words come from the browser, in every language. */
export const TIME_AGO_TRANSLATION_KEYS = { justNow: 'oxTimeAgoJustNow' } as const;

const TIME_AGO_INSTANCE = new InjectionToken<OxTimeAgo>('TIME_AGO_INSTANCE');

/**
 * A moment as people say it, "3 hours ago" or "in 2 days", with the whole date on hover. It keeps up with the
 * clock by itself, and all of them on a page share one timer. It looks like the text around it.
 *
 * ```html
 * Changed <ox-time-ago [at]="page.changed" />
 * ```
 */
@Component({
  selector: 'ox-time-ago',
  imports: [Bind],
  template: `<time [class]="cx('time')" [pBind]="ptm('time')" [attr.datetime]="iso()" [attr.title]="full()">{{ text() }}</time>`,
  providers: [TimeAgoStyle, { provide: TIME_AGO_INSTANCE, useExisting: OxTimeAgo }, { provide: PARENT_INSTANCE, useExisting: OxTimeAgo }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxTimeAgo extends BaseComponent<TimeAgoPassThrough> {
  componentName = 'OxTimeAgo';
  $pcOxTimeAgo: OxTimeAgo | undefined = inject(TIME_AGO_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TimeAgoStyle);

  /** The moment: a date, milliseconds since 1970 or an ISO text. */
  readonly at = input.required<Date | number | string>();
  /** How long the words are: `3 hours ago`, `3 hr. ago`, `3h ago`. */
  readonly format = input<TimeAgoFormat>('long');
  /** From this many days away on it shows the date, `12 Mar`; `null` never does. */
  readonly dateAfter = input<number | null>(null);
  /** The time to count from; by default the clock. */
  readonly now = input<Date | number | null>(null);
  /** The language (`nl`); that of the app (`LOCALE_ID`) when absent, so it matches the text around it. */
  readonly locale = input<string | undefined>(undefined);

  private readonly clock = inject(TimeAgoClock);
  private readonly appLocale = inject(LOCALE_ID);
  private readonly language = computed(() => this.locale() ?? this.appLocale);
  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly moment = computed(() => momentOf(this.at()));
  protected readonly iso = computed(() => (this.moment() === null ? null : new Date(this.moment()!).toISOString()));
  protected readonly full = computed(() => (this.moment() === null ? null : new Intl.DateTimeFormat(this.language(), { dateStyle: 'full', timeStyle: 'short' }).format(this.moment()!)));
  /** What it says now. */
  readonly text = computed(() =>
    timeAgo(this.at(), momentOf(this.now()) ?? this.clock.now(), { locale: this.language(), format: this.format(), dateAfter: this.dateAfter(), justNow: this.texts().justNow }),
  );

  constructor() {
    super();
    const gone = inject(DestroyRef);
    afterNextRender(() => gone.onDestroy(this.clock.join()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): { readonly justNow: string } {
    return readMapTexts(this.config.translation, TIME_AGO_TRANSLATION_KEYS, { justNow: '' });
  }
}
