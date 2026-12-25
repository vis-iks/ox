import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { TransitModeIcon, durationText, injectTransitTexts } from 'optimus-ext/transit-line';
import { map } from 'rxjs';
import { type ItineraryMove, type ItineraryStep, type ItineraryStop, type ItineraryWay, stopNumbers } from './itinerary-model';
import { ItineraryStyle } from './itinerary-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ItineraryPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  stop?: Record<string, unknown>;
  row?: Record<string, unknown>;
  time?: Record<string, unknown>;
  until?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  line?: Record<string, unknown>;
  body?: Record<string, unknown>;
  title?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  problem?: Record<string, unknown>;
  way?: Record<string, unknown>;
}

/** The texts, keys of Optimus's `translation.aria`: all of them are read aloud only. `{title}`, `{number}`, `{position}` and `{count}` are filled in. */
export const ITINERARY_TRANSLATION_KEYS = {
  stop: 'oxItineraryStop',
  move: 'oxItineraryMove',
  moved: 'oxItineraryMoved',
  fixed: 'oxItineraryFixed',
  done: 'oxItineraryDone',
  now: 'oxItineraryNow',
} as const;
type TextKey = keyof typeof ITINERARY_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  stop: '{number}, {title}',
  move: 'Drag it, or press Alt with the up or down arrow, to move it.',
  moved: '{title} moved to place {position} of {count}',
  fixed: 'agreed time',
  done: 'done',
  now: 'now',
};

/** What the slot for a stop gets. */
export interface ItineraryStopContext<T extends ItineraryStop = ItineraryStop> {
  readonly $implicit: T;
  readonly index: number;
  /** Its number; `null` for a stop with an icon. */
  readonly number: number | null;
  readonly active: boolean;
}
/** Draws what is beside the marker of a stop, in place of its title and detail. */
@Directive({ selector: 'ng-template[oxItineraryStop]' })
export class OxItineraryStop {
  readonly template = inject<TemplateRef<ItineraryStopContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxItineraryStop, context: unknown): context is ItineraryStopContext {
    void context;
    return true;
  }
}

/** What the slot between two stops gets. */
export interface ItineraryWayContext<T extends ItineraryStop = ItineraryStop> {
  /** The stop it leaves from. */
  readonly $implicit: T;
  readonly next: T;
  readonly index: number;
  /** The way in words: `12 min · 900 m`. */
  readonly text: string;
}
/** Draws what is between two stops, in place of the way: a menu to travel by other means, a button to put something between. */
@Directive({ selector: 'ng-template[oxItineraryWay]' })
export class OxItineraryWay {
  readonly template = inject<TemplateRef<ItineraryWayContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxItineraryWay, context: unknown): context is ItineraryWayContext {
    void context;
    return true;
  }
}

const ITINERARY_INSTANCE = new InjectionToken<OxItinerary>('ITINERARY_INSTANCE');

/**
 * The stops of a day in the order they come: a time and a numbered marker, what it is, what is wrong with it,
 * and between two stops how to get there. For a trip, a round past customers, a day of talks. Stops move by
 * dragging, or with Alt and the arrow keys; lists inside one `cdkDropListGroup` take each other's stops. It
 * shows what it is given: the page works out the times, applies a move (`applyItineraryMove`) and gives the
 * new stops. `activeId` is the stop under the pointer, two-way, to light up the same one on a map.
 *
 * ```html
 * <div cdkDropListGroup>
 *   @for (day of days(); track day.id) { <ox-itinerary [listId]="day.id" [stops]="day.stops" [(activeId)]="active" (onMove)="move($event)" /> }
 * </div>
 * ```
 */
@Component({
  selector: 'ox-itinerary',
  imports: [Bind, CdkDrag, CdkDragHandle, CdkDropList, ExclamationTriangleIcon, NgTemplateOutlet, TransitModeIcon],
  template: `
    <ol
      [class]="cx('list')"
      [pBind]="ptm('list')"
      cdkDropList
      [cdkDropListData]="listId()"
      [cdkDropListDisabled]="!movable()"
      [attr.aria-label]="ariaLabel()"
      (cdkDropListDropped)="drop($event)"
    >
      @for (row of rows(); track row.stop.id; let index = $index, last = $last) {
        @let stop = row.stop;
        <li
          [class]="cx('stop', { active: row.active, timed: timed() })"
          [pBind]="ptm('stop')"
          [style.--ox-itinerary-color]="stop.color ?? color()"
          cdkDrag
          [cdkDragData]="stop"
          [cdkDragDisabled]="!movable() || !!stop.locked"
          (pointerenter)="activeId.set(stop.id)"
          (pointerleave)="leave(stop.id)"
          (focusin)="activeId.set(stop.id)"
          (focusout)="leave(stop.id)"
          (keydown)="key($event, stop, index)"
        >
          @if (!last) { <span [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"></span> }
          <div [class]="cx('row')" [pBind]="ptm('row')">
            @if (timed()) {
              <span [class]="cx('time', stop)" [pBind]="ptm('time')">@if (stop.time) { <span>{{ stop.time }}@if (stop.fixed) { <span class="p-hidden-accessible">, {{ texts().fixed }}</span> }</span> }@if (stop.until) { <span [class]="cx('until')" [pBind]="ptm('until')">{{ stop.until }}</span> }</span>
            }
            <button
              type="button"
              cdkDragHandle
              [class]="cx('marker', { locked: stop.locked, state: stop.state, own: !!(stop.color ?? color()) })"
              [pBind]="ptm('marker')"
              [attr.data-itinerary-marker]="stop.id"
              [attr.aria-label]="row.name"
              [attr.aria-description]="movable() && !stop.locked ? texts().move : null"
              (click)="onSelect.emit(stop)"
            >
              @if (stop.state === 'done') { <i class="pi pi-check" aria-hidden="true"></i> } @else if (stop.icon) { <i [class]="stop.icon" aria-hidden="true"></i> } @else { {{ row.number }} }
            </button>
            <div [class]="cx('body')" [pBind]="ptm('body')">
              @if (ownStop(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: stop, index, number: row.number, active: row.active }" />
              } @else {
                <span [class]="cx('title')" [pBind]="ptm('title')">{{ stop.title }}</span>
                @if (stop.detail) { <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ stop.detail }}</span> }
                @if (stop.problem) { <span [class]="cx('problem')" [pBind]="ptm('problem')"><svg data-p-icon="exclamation-triangle" aria-hidden="true" />{{ stop.problem }}</span> }
              }
            </div>
          </div>
          @if (!last) {
            <div [class]="cx('way')" [pBind]="ptm('way')">
              @if (ownWay(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: stop, next: stops()[index + 1], index, text: wayText(stop.way) }" />
              } @else if (stop.way) {
                <svg data-p-icon="ox-transit-mode" [mode]="stop.way.mode" /><span class="p-hidden-accessible">{{ words()[stop.way.mode] }}</span><span>{{ wayText(stop.way) }}</span>
              }
            </div>
          }
        </li>
      }
    </ol>
    @if (!stops().length) { <ng-content select="[oxItineraryEmpty]" /> }
    <span class="p-hidden-accessible" role="status">{{ said() }}</span>
  `,
  providers: [ItineraryStyle, { provide: ITINERARY_INSTANCE, useExisting: OxItinerary }, { provide: PARENT_INSTANCE, useExisting: OxItinerary }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxItinerary<T extends ItineraryStop = ItineraryStop> extends BaseComponent<ItineraryPassThrough> {
  componentName = 'OxItinerary';
  $pcOxItinerary: OxItinerary | undefined = inject(ITINERARY_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ItineraryStyle);

  /** The stops, in order. */
  readonly stops = input.required<readonly T[]>();
  /** Which list this is, for a move between two of them. */
  readonly listId = input('');
  /** The list's name, already translated: the day it is about. */
  readonly ariaLabel = input<string | null>(null);
  /** The colour of the markers, any CSS colour that white can be read on; the primary colour without. */
  readonly color = input<string | null>(null);
  /** Stops can be moved. */
  readonly movable = input(true, { transform: booleanAttribute });
  /** The column with the times; leave it out for a list without them. */
  readonly timed = input(true, { transform: booleanAttribute });
  /** The stop under the pointer or with the focus; two-way. */
  readonly activeId = model<string | null>(null);
  /** `oxItineraryStop` as an input, for a wrapper that passes its own content on. */
  readonly stopTemplate = input<TemplateRef<ItineraryStopContext> | null>(null);
  /** `oxItineraryWay` as an input, for a wrapper that passes its own content on. */
  readonly wayTemplate = input<TemplateRef<ItineraryWayContext> | null>(null);

  /** A stop was moved, within this list or into it. The page applies it. */
  readonly onMove = output<ItineraryMove>();
  /** A stop was moved past the first or the last place with the keyboard: put it in the list before or after this one. */
  readonly onLeave = output<ItineraryStep>();
  /** The marker of a stop was pressed. */
  readonly onSelect = output<T>();

  private readonly stopChild = contentChild(OxItineraryStop);
  private readonly wayChild = contentChild(OxItineraryWay);
  protected readonly ownStop = computed(() => this.stopTemplate() ?? this.stopChild()?.template ?? null);
  protected readonly ownWay = computed(() => this.wayTemplate() ?? this.wayChild()?.template ?? null);
  protected readonly words = injectTransitTexts();
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly said = signal('');
  protected readonly rows = computed(() => {
    const [numbers, texts, active] = [stopNumbers(this.stops()), this.texts(), this.activeId()];
    return this.stops().map((stop) => {
      const number = numbers.get(stop.id) ?? null;
      const name = number === null ? stop.title : fillText(texts.stop, { number, title: stop.title });
      return { stop, number, active: stop.id === active, name: stop.state ? `${name}, ${texts[stop.state]}` : name };
    });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected wayText(way: ItineraryWay | null | undefined): string {
    return way ? [way.minutes === undefined ? '' : durationText(way.minutes, this.words()), way.detail].filter(Boolean).join(' · ') : '';
  }
  protected leave(id: string): void {
    if (this.activeId() === id) this.activeId.set(null);
  }
  protected drop({ item, container, previousContainer, currentIndex, previousIndex }: CdkDragDrop<string>): void {
    if (container === previousContainer && currentIndex === previousIndex) return;
    this.onMove.emit({ id: (item.data as ItineraryStop).id, from: previousContainer.data, to: this.listId(), fromIndex: previousIndex, toIndex: currentIndex });
  }
  protected key(event: KeyboardEvent, stop: T, index: number): void {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!step || !event.altKey || event.ctrlKey || event.metaKey || !this.movable() || stop.locked) return;
    event.preventDefault();
    const [to, count, from] = [index + step, this.stops().length, this.listId()];
    if (to < 0 || to >= count) this.onLeave.emit({ id: stop.id, from, past: step < 0 ? 'start' : 'end' });
    else {
      this.onMove.emit({ id: stop.id, from, to: from, fromIndex: index, toIndex: to });
      this.said.set(fillText(this.texts().moved, { title: stop.title, position: to + 1, count }));
    }
    // The row may be in another list by now; the focus goes along with it.
    afterNextRender(() => this.document.querySelector<HTMLElement>(`[data-itinerary-marker="${CSS.escape(stop.id)}"]`)?.focus(), { injector: this.injector });
  }
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, ITINERARY_TRANSLATION_KEYS, DEFAULT_TEXTS, ['stop', 'move', 'moved', 'fixed', 'done', 'now']);
  }
}
