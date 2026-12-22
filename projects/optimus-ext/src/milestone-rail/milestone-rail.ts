import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  InjectionToken,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ArrowRightIcon } from '@openng/optimus-ui/icons/arrowright';
import { CheckIcon } from '@openng/optimus-ui/icons/check';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { TimesIcon } from '@openng/optimus-ui/icons/times';
import { map } from 'rxjs';
import { milestoneLanes } from './milestone-rail-layout';
import { MilestoneRailStyle } from './milestone-rail-style';

export const MILESTONE_STATES = ['done', 'on-track', 'at-risk', 'missed', 'planned'] as const;
export type MilestoneState = (typeof MILESTONE_STATES)[number];

export interface Milestone {
  readonly id: string;
  readonly label: string;
  /** Epoch ms. */
  readonly date: number;
  /** One rail per group (a product, a team); ungrouped milestones share one. */
  readonly group?: string | null;
  readonly state: MilestoneState;
  /** 0 to 1: how much of the work behind it is done. */
  readonly progress?: number | null;
  /** A short extra line: a version, an owner. */
  readonly detail?: string | null;
}

/** A pick: the click or key and the milestone chosen. */
export interface MilestoneSelectEvent {
  readonly originalEvent: Event;
  readonly id: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MilestoneRailPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  sheet?: Record<string, unknown>;
  today?: Record<string, unknown>;
  todayLabel?: Record<string, unknown>;
  lane?: Record<string, unknown>;
  laneHead?: Record<string, unknown>;
  laneName?: Record<string, unknown>;
  laneCount?: Record<string, unknown>;
  rail?: Record<string, unknown>;
  line?: Record<string, unknown>;
  point?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  card?: Record<string, unknown>;
  name?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  progress?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks, as keys of Optimus's translation (set them with
 * `Optimus.setTranslation`): visible ones at the top level, the spoken progress under `aria`.
 * `{done}` and `{total}` fill `doneCount`, `{value}` fills `progress`.
 */
export const MILESTONE_RAIL_TRANSLATION_KEYS = {
  today: 'oxMilestoneRailToday',
  ungrouped: 'oxMilestoneRailUngrouped',
  doneCount: 'oxMilestoneRailDoneCount',
  stateDone: 'oxMilestoneRailStateDone',
  stateOnTrack: 'oxMilestoneRailStateOnTrack',
  stateAtRisk: 'oxMilestoneRailStateAtRisk',
  stateMissed: 'oxMilestoneRailStateMissed',
  statePlanned: 'oxMilestoneRailStatePlanned',
  progress: 'oxMilestoneRailProgress',
} as const;

type TextKey = keyof typeof MILESTONE_RAIL_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  today: 'Today',
  ungrouped: 'Milestones',
  doneCount: '{done} of {total} done',
  stateDone: 'Done',
  stateOnTrack: 'On track',
  stateAtRisk: 'At risk',
  stateMissed: 'Missed',
  statePlanned: 'Planned',
  progress: '{value}% of the work done',
};

const STATE_KEYS: Readonly<Record<MilestoneState, TextKey>> = {
  done: 'stateDone',
  'on-track': 'stateOnTrack',
  'at-risk': 'stateAtRisk',
  missed: 'stateMissed',
  planned: 'statePlanned',
};

const MILESTONE_RAIL_INSTANCE = new InjectionToken<OxMilestoneRail>('MILESTONE_RAIL_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Milestones placed by date along one rail per group (a product, a team): a state icon with its
 * name and colour, progress, a mark for today, and how many are done per group. The rails share
 * one date axis and scroll sideways; it opens on today. Labels alternate above and below the rail.
 * Arrow keys move between milestones (Home and End to the ends), Enter or Space picks one.
 *
 * ```html
 * <ox-milestone-rail [milestones]="releases" [today]="now" [selectedId]="id" (onSelect)="id = $event.id" ariaLabel="Releases" />
 * ```
 */
@Component({
  selector: 'ox-milestone-rail',
  imports: [Bind, ArrowRightIcon, CheckIcon, ExclamationTriangleIcon, TimesIcon],
  template: `
    <div #rails [class]="cx('scroll')" [pBind]="ptm('scroll')" role="listbox" [attr.aria-label]="ariaLabel() || null">
      <div [class]="cx('sheet')" [pBind]="ptm('sheet')" [style.--ox-milestonerail-count]="milestones().length">
        <span [class]="cx('today')" [pBind]="ptm('today')" [style.left.%]="layout().today * 100" aria-hidden="true">
          <span [class]="cx('todayLabel')" [pBind]="ptm('todayLabel')">{{ texts().today }}</span>
        </span>
        @for (lane of layout().lanes; track lane.group) {
          <div [class]="cx('lane')" [pBind]="ptm('lane')" role="group" [attr.aria-label]="lane.group ?? texts().ungrouped">
            <div [class]="cx('laneHead')" [pBind]="ptm('laneHead')">
              <span [class]="cx('laneName')" [pBind]="ptm('laneName')">{{ lane.group ?? texts().ungrouped }}</span>
              <span [class]="cx('laneCount')" [pBind]="ptm('laneCount')">{{ doneCount(lane.done, lane.items.length) }}</span>
            </div>
            <div [class]="cx('rail')" [pBind]="ptm('rail')">
              <span [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"></span>
              <span [class]="cx('linePast')" [pBind]="ptm('line')" [style.width.%]="layout().today * 100" aria-hidden="true"></span>
              @for (placed of lane.items; track placed.item.id) {
                @let item = placed.item;
                @let pct = percent(item.progress);
                <div
                  [class]="cx('point', { side: placed.side, state: item.state, selected: item.id === selectedId() })"
                  [pBind]="ptm('point')"
                  role="option"
                  [style.left.%]="placed.at * 100"
                  [attr.data-milestone-id]="item.id"
                  [attr.aria-selected]="item.id === selectedId()"
                  [attr.aria-label]="pointLabel(item.label, item.date, item.state, pct)"
                  [tabindex]="tabStop() === item.id ? 0 : -1"
                  (click)="select($event, item.id)"
                  (keydown)="onKey($event, item.id)"
                >
                  <span [class]="cx('dot')" [pBind]="ptm('dot')">
                    @switch (item.state) {
                      @case ('done') {
                        <svg data-p-icon="check" aria-hidden="true"></svg>
                      }
                      @case ('on-track') {
                        <svg data-p-icon="arrow-right" aria-hidden="true"></svg>
                      }
                      @case ('at-risk') {
                        <svg data-p-icon="exclamation-triangle" aria-hidden="true"></svg>
                      }
                      @case ('missed') {
                        <svg data-p-icon="times" aria-hidden="true"></svg>
                      }
                      @default {
                        <svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="2" /></svg>
                      }
                    }
                  </span>
                  <span [class]="cx('card')" [pBind]="ptm('card')">
                    <span [class]="cx('name')" [pBind]="ptm('name')">{{ item.label }}</span>
                    <span [class]="cx('meta')" [pBind]="ptm('meta')">
                      {{ formatDate(item.date) }} · {{ stateText(item.state) }}
                      @if (item.detail) {
                        · {{ item.detail }}
                      }
                    </span>
                    @if (pct !== null) {
                      <span [class]="cx('progress')" [pBind]="ptm('progress')" aria-hidden="true"
                        ><span [class]="cx('progressBar')" [style.width.%]="pct"></span
                      ></span>
                    }
                  </span>
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  providers: [MilestoneRailStyle, { provide: MILESTONE_RAIL_INSTANCE, useExisting: OxMilestoneRail }, { provide: PARENT_INSTANCE, useExisting: OxMilestoneRail }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMilestoneRail extends BaseComponent<MilestoneRailPassThrough> {
  componentName = 'OxMilestoneRail';
  $pcOxMilestoneRail: OxMilestoneRail | undefined = inject(MILESTONE_RAIL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MilestoneRailStyle);

  /** The milestones to place by date, in any order; each group of them gets its own rail on a shared date axis. */
  readonly milestones = input<readonly Milestone[]>([]);
  /** Epoch ms of today; the mark and the rail's colour change follow it. */
  readonly today = input<number>(Date.now());
  /** The id of the milestone shown as selected; the rail does not set it, so store the id from `onSelect`. */
  readonly selectedId = input<string | null>(null);
  /** The accessible name of the rails: what they show. */
  readonly ariaLabel = input('');
  /** How a date reads; by default `Intl.DateTimeFormat` (day and short month) in `locale`. */
  readonly formatter = input<((date: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** A milestone was picked by click, Enter or Space. */
  readonly onSelect = output<MilestoneSelectEvent>();

  private readonly rails = viewChild<ElementRef<HTMLElement>>('rails');
  private readonly focusedId = signal<string | null>(null);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.textsFromConfig())), {
    initialValue: this.textsFromConfig(),
  });
  protected readonly texts = computed(() => this.translated());

  protected readonly layout = computed(() => milestoneLanes(this.milestones(), this.today()));
  /** Keyboard order: lane by lane, by date. */
  private readonly order = computed(() => this.layout().lanes.flatMap((lane) => lane.items.map((placed) => placed.item.id)));

  protected readonly tabStop = computed(() => {
    const order = this.order();
    const focused = this.focusedId();
    if (focused && order.includes(focused)) return focused;
    const selected = this.selectedId();
    return selected && order.includes(selected) ? selected : (order[0] ?? null);
  });

  private readonly format = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const dates = new Intl.DateTimeFormat(this.locale(), { day: 'numeric', month: 'short' });
    return (date: number) => dates.format(date);
  });

  constructor() {
    super();
    // Open on today: centre the today marker once the rails are drawn.
    effect(() => {
      const element = this.rails()?.nativeElement;
      const today = this.layout().today;
      if (!element || typeof requestAnimationFrame === 'undefined') return;
      untracked(() =>
        requestAnimationFrame(() => {
          const sheet = element.firstElementChild as HTMLElement | null;
          if (!sheet) return;
          element.scrollLeft = Math.max(0, sheet.offsetLeft + today * sheet.offsetWidth - element.clientWidth / 2);
        }),
      );
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected formatDate(date: number): string {
    return this.format()(date);
  }

  protected stateText(state: MilestoneState): string {
    return this.texts()[STATE_KEYS[state]];
  }

  protected doneCount(done: number, total: number): string {
    return fill(this.texts().doneCount, { done, total });
  }

  protected pointLabel(label: string, date: number, state: MilestoneState, pct: number | null): string {
    const progress = pct === null ? '' : `, ${fill(this.texts().progress, { value: pct })}`;
    return `${label}, ${this.formatDate(date)}, ${this.stateText(state)}${progress}`;
  }

  protected percent(value: number | null | undefined): number | null {
    return value === null || value === undefined ? null : Math.round(Math.min(1, Math.max(0, value)) * 100);
  }

  protected select(event: Event, id: string): void {
    this.focusedId.set(id);
    this.onSelect.emit({ originalEvent: event, id });
  }

  protected onKey(event: KeyboardEvent, id: string): void {
    const order = this.order();
    const index = order.indexOf(id);
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = Math.min(order.length - 1, index + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = order.length - 1;
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(event, id);
      return;
    }
    if (next === null) return;
    event.preventDefault();
    const target = order[next];
    this.focusedId.set(target);
    const element = this.rails()?.nativeElement.querySelector<HTMLElement>(`[data-milestone-id="${CSS.escape(target)}"]`);
    element?.focus();
    element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  /** The texts from Optimus's translation (top level, `progress` under `aria`), English where a key is missing. */
  private textsFromConfig(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    const texts = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(MILESTONE_RAIL_TRANSLATION_KEYS) as TextKey[]) {
      const name = MILESTONE_RAIL_TRANSLATION_KEYS[key];
      const found = key === 'progress' ? aria[name] : translation[name];
      if (typeof found === 'string') texts[key] = found;
    }
    return texts;
  }
}
