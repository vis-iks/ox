import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, model, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type CheckStatus, type StatusCheck, checkDuration, checksSummary, sortChecks } from './status-checks-model';
import { StatusChecksStyle } from './status-checks-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface StatusChecksPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  titles?: Record<string, unknown>;
  headline?: Record<string, unknown>;
  counts?: Record<string, unknown>;
  chevron?: Record<string, unknown>;
  items?: Record<string, unknown>;
  check?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  main?: Record<string, unknown>;
  name?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  time?: Record<string, unknown>;
  link?: Record<string, unknown>;
}

/**
 * Its texts, as keys of Optimus's `translation`: a headline per state (`allFailed` … `allSkipped`), the
 * word for each state, which also stands in the counts, and `details` (the link).
 */
export const STATUS_CHECKS_TRANSLATION_KEYS = {
  allFailed: 'oxStatusChecksAllFailed',
  allRunning: 'oxStatusChecksAllRunning',
  allQueued: 'oxStatusChecksAllQueued',
  allPassed: 'oxStatusChecksAllPassed',
  allSkipped: 'oxStatusChecksAllSkipped',
  failed: 'oxStatusChecksFailed',
  running: 'oxStatusChecksRunning',
  queued: 'oxStatusChecksQueued',
  passed: 'oxStatusChecksPassed',
  skipped: 'oxStatusChecksSkipped',
  details: 'oxStatusChecksDetails',
} as const;

type TextKey = keyof typeof STATUS_CHECKS_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  allFailed: 'Some checks failed',
  allRunning: 'Checks are running',
  allQueued: 'Checks have not started yet',
  allPassed: 'All checks passed',
  allSkipped: 'All checks were skipped',
  failed: 'failed',
  running: 'running',
  queued: 'queued',
  passed: 'passed',
  skipped: 'skipped',
  details: 'Details',
};
const HEADLINES: Readonly<Record<CheckStatus, TextKey>> = { failed: 'allFailed', running: 'allRunning', queued: 'allQueued', passed: 'allPassed', skipped: 'allSkipped' };
const ICONS: Readonly<Record<CheckStatus, string>> = { failed: 'pi pi-times-circle', running: 'pi pi-spin pi-spinner', queued: 'pi pi-circle', passed: 'pi pi-check-circle', skipped: 'pi pi-minus-circle' };

function readTexts(translation: unknown): Readonly<Record<TextKey, string>> {
  const own = (translation ?? {}) as Readonly<Record<string, string | undefined>>;
  return Object.fromEntries(Object.entries(STATUS_CHECKS_TRANSLATION_KEYS).map(([key, name]) => [key, own[name] ?? DEFAULT_TEXTS[key as TextKey]])) as Record<TextKey, string>;
}

/** Which check's link was pressed; prevent the event's default to open it with your router. */
export interface CheckLinkEvent {
  readonly check: StatusCheck;
  readonly originalEvent: MouseEvent;
}

const STATUS_CHECKS_INSTANCE = new InjectionToken<OxStatusChecks>('STATUS_CHECKS_INSTANCE');

/**
 * The checks of a pull request, a release or an import: one line that says how all of them are
 * doing, and each check under it, what failed first. For steps that wait for each other there is
 * `ox-stage-progress`; these run side by side.
 *
 * ```html
 * <ox-status-checks [checks]="checks()" />
 * ```
 */
@Component({
  selector: 'ox-status-checks',
  imports: [Bind],
  template: `
    @let t = texts();
    @let status = summary().status;
    <button type="button" [class]="cx('header')" [pBind]="ptm('header')" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      <i [class]="cx('icon', { status }) + ' ' + icons[status]" [pBind]="ptm('icon')" aria-hidden="true"></i>
      <span [class]="cx('titles')" [pBind]="ptm('titles')">
        <span [class]="cx('headline')" [pBind]="ptm('headline')">{{ t[headlines[status]] }}</span>&ngsp;
        <span [class]="cx('counts')" [pBind]="ptm('counts')">{{ counts() }}</span>
      </span>
      <i [class]="cx('chevron')" [pBind]="ptm('chevron')" aria-hidden="true"></i>
    </button>
    @if (open()) {
      <ul [class]="cx('items')" [pBind]="ptm('items')">
        @for (check of sorted(); track check.id) {
          <li [class]="cx('check')" [pBind]="ptm('check')">
            <i [class]="cx('icon', { status: check.status }) + ' ' + icons[check.status]" [pBind]="ptm('icon')" role="img" [attr.aria-label]="t[check.status]"></i>
            <span [class]="cx('main')" [pBind]="ptm('main')">
              <span [class]="cx('name')" [pBind]="ptm('name')">{{ check.name }}</span>
              @if (check.detail) {
                <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ check.detail }}</span>
              }
            </span>
            @if (check.durationMs != null) {
              <span [class]="cx('time')" [pBind]="ptm('time')">{{ duration(check.durationMs) }}</span>
            }
            @if (check.href) {
              <a [class]="cx('link')" [pBind]="ptm('link')" [href]="check.href" [attr.aria-label]="t.details + ': ' + check.name" (click)="onLink.emit({ check, originalEvent: $event })">{{ t.details }}</a>
            }
          </li>
        }
      </ul>
    }
  `,
  providers: [StatusChecksStyle, { provide: STATUS_CHECKS_INSTANCE, useExisting: OxStatusChecks }, { provide: PARENT_INSTANCE, useExisting: OxStatusChecks }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxStatusChecks extends BaseComponent<StatusChecksPassThrough> {
  componentName = 'OxStatusChecks';
  $pcOxStatusChecks: OxStatusChecks | undefined = inject(STATUS_CHECKS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(StatusChecksStyle);

  /** The checks; what failed is shown first, whatever their order. */
  readonly checks = input<readonly StatusCheck[]>([]);
  /** Shows each check under the line that sums them up. */
  readonly open = model(true);
  /** Writes how long a check took; `42 s` and `3 m 07 s` by default. */
  readonly formatDuration = input<(ms: number) => string>(checkDuration);
  /** The link of a check was pressed. */
  readonly onLink = output<CheckLinkEvent>();

  protected readonly icons = ICONS;
  protected readonly headlines = HEADLINES;
  protected readonly summary = computed(() => checksSummary(this.checks()));
  protected readonly sorted = computed(() => sortChecks(this.checks()));
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readTexts(this.config.translation))), { initialValue: readTexts(this.config.translation) });
  protected readonly counts = computed(() =>
    Object.entries(this.summary().counts)
      .filter(([, count]) => count > 0)
      .map(([status, count]) => `${count} ${this.texts()[status as CheckStatus]}`)
      .join(', '),
  );

  protected duration(ms: number): string {
    return this.formatDuration()(ms);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
