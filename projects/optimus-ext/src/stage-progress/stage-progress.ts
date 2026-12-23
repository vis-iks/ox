import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type Stage, type StageStatus, stageDuration, stageSummary } from './stage-progress-model';
import { StageProgressStyle } from './stage-progress-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface StageProgressPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  list?: Record<string, unknown>;
  stage?: Record<string, unknown>;
  step?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  content?: Record<string, unknown>;
  label?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  retry?: Record<string, unknown>;
  detail?: Record<string, unknown>;
}

/**
 * The texts it shows, top-level keys of Optimus's `translation`: the status names, `summary`
 * (`{n}`, `{total}`, `{label}`, `{status}`) and `attempt` (`{attempt}`, `{max}`). The list's name,
 * `label`, is spoken, so it is under `translation.aria`.
 */
export const STAGE_PROGRESS_TRANSLATION_KEYS = {
  pending: 'oxStageProgressPending',
  running: 'oxStageProgressRunning',
  succeeded: 'oxStageProgressSucceeded',
  failed: 'oxStageProgressFailed',
  skipped: 'oxStageProgressSkipped',
  summary: 'oxStageProgressSummary',
  attempt: 'oxStageProgressAttempt',
  label: 'oxStageProgressLabel',
} as const;

type TextKey = keyof typeof STAGE_PROGRESS_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  pending: 'Pending',
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
  skipped: 'Skipped',
  summary: 'Stage {n} of {total}: {label}, {status}',
  attempt: 'Attempt {attempt} of {max}',
  label: 'Stages',
};

const ICONS: Readonly<Record<StageStatus, string>> = {
  pending: '',
  running: '',
  succeeded: 'pi pi-check',
  failed: 'pi pi-times',
  skipped: 'pi pi-minus',
};

/** A stage with its words resolved, for a template that draws it. */
export interface StageView {
  readonly stage: Stage;
  readonly index: number;
  /** The status in words. */
  readonly status: string;
  readonly icon: string;
  /** Formatted, `null` when the stage has none. */
  readonly duration: string | null;
  /** "Attempt 2 of 3", `null` for a first try. */
  readonly attempt: string | null;
  /** The stage that matters now. */
  readonly current: boolean;
}
export interface StageContext {
  readonly $implicit: StageView;
}

/** Draws what is in a stage's dot: a number, a logo, an avatar. The status stays in words beside it. */
@Directive({ selector: 'ng-template[oxStageMarker]' })
export class OxStageMarker {
  readonly template = inject<TemplateRef<StageContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStageMarker, context: unknown): context is StageContext {
    void context;
    return true;
  }
}

/**
 * Draws what is beside (or under) the dot, in place of the label, status, attempt and detail. Say
 * the status in words: the dot's colour and icon alone do not reach everyone.
 */
@Directive({ selector: 'ng-template[oxStageContent]' })
export class OxStageContent {
  readonly template = inject<TemplateRef<StageContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStageContent, context: unknown): context is StageContext {
    void context;
    return true;
  }
}

const STAGE_PROGRESS_INSTANCE = new InjectionToken<OxStageProgress>('STAGE_PROGRESS_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A pipeline's or rollout's ordered stages, each with its own status (icon, word and colour),
 * duration and retries. An ordered list, not a `p-stepper`: a stepper's steps are tabs that open
 * panels and are done because you passed them; these stand where the process left them.
 * `compact` is one row, `expanded` a vertical list with each stage's detail. With `selectable` a
 * stage is a button that sets `selectedId`; without it nothing is pressable.
 *
 * ```html
 * <ox-stage-progress [stages]="stages" mode="expanded">
 *   <ng-template oxStageMarker let-view>{{ view.index + 1 }}</ng-template>
 * </ox-stage-progress>
 * ```
 */
@Component({
  selector: 'ox-stage-progress',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #step let-view>
      <span [class]="cx('marker')" [pBind]="ptm('marker')">
        @if (ownMarker(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
        } @else {
          @if (view.icon) {
            <i [class]="view.icon" aria-hidden="true"></i>
          }
        }
      </span>
      <span [class]="cx('content')" [pBind]="ptm('content')">
        @if (ownContent(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
        } @else {
          <span [class]="cx('label')" [pBind]="ptm('label')">{{ view.stage.label }}</span>
          <span [class]="cx('meta')" [pBind]="ptm('meta')">
            <!-- A done stage says it with its check; the word is there for who cannot see that, and when there is no time to show instead. -->
            @if (view.duration) {<span [class]="view.stage.status === 'succeeded' ? 'p-hidden-accessible' : ''">{{ view.status }} · </span>{{ view.duration }}} @else {{{ view.status }}}
            @if (view.attempt) {<span [class]="cx('retry')" [pBind]="ptm('retry')"> · {{ view.attempt }}</span>}
          </span>
          @if (mode() === 'expanded' && view.stage.detail) {
            <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ view.stage.detail }}</span>
          }
        }
      </span>
    </ng-template>

    @if ((showSummary() || mode() === 'compact') && summaryText(); as text) {
      <p [class]="cx('summary')" [pBind]="ptm('summary')">{{ text }}</p>
    }
    <ol [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="ariaLabel() ?? texts().label">
      @for (view of views(); track view.stage.id) {
        <li [class]="cx('stage')" [pBind]="ptm('stage')" [attr.data-status]="view.stage.status" [attr.aria-current]="view.current ? 'step' : null">
          @if (selectable()) {
            <button type="button" [class]="cx('step', { selected: view.stage.id === selectedId() })" [pBind]="ptm('step')" [attr.aria-pressed]="view.stage.id === selectedId()" (click)="selectedId.set(view.stage.id)">
              <ng-container [ngTemplateOutlet]="step" [ngTemplateOutletContext]="{ $implicit: view }" />
            </button>
          } @else {
            <div [class]="cx('step')" [pBind]="ptm('step')">
              <ng-container [ngTemplateOutlet]="step" [ngTemplateOutletContext]="{ $implicit: view }" />
            </div>
          }
        </li>
      }
    </ol>
  `,
  providers: [StageProgressStyle, { provide: STAGE_PROGRESS_INSTANCE, useExisting: OxStageProgress }, { provide: PARENT_INSTANCE, useExisting: OxStageProgress }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxStageProgress extends BaseComponent<StageProgressPassThrough> {
  componentName = 'OxStageProgress';
  $pcOxStageProgress: OxStageProgress | undefined = inject(STAGE_PROGRESS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(StageProgressStyle);

  /** The stages in order, each with an `id`, a `label` and a `status`; empty draws nothing. */
  readonly stages = input<readonly Stage[]>([]);
  /** `compact` is one row of dots; `expanded` a vertical list that also shows each stage's detail. */
  readonly mode = input<'compact' | 'expanded'>('compact');
  /** Makes each stage a button that sets `selectedId`. */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** The `id` of the selected stage when `selectable`; two-way, `null` for none. */
  readonly selectedId = model<string | null>(null);
  /** The line above that says where it stands. A `compact` row too narrow for its labels always shows it, in their place. */
  readonly showSummary = input(false, { transform: booleanAttribute });
  /** Icon classes per status, over the default ones. */
  readonly icons = input<Readonly<Partial<Record<StageStatus, string>>>>({});
  /** How a stage's `durationMs` reads; by default a short form such as `1m 24s`. */
  readonly formatDuration = input<(ms: number) => string>(stageDuration);
  /** The accessible name of the whole list (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** `oxStageMarker` and `oxStageContent` as inputs, for a wrapper that passes its own content on. */
  readonly markerTemplate = input<TemplateRef<StageContext> | null>(null);
  /** The template for what is beside each stage, as an input; the same as projecting `oxStageContent`. */
  readonly contentTemplate = input<TemplateRef<StageContext> | null>(null);

  private readonly marker = contentChild(OxStageMarker);
  private readonly content = contentChild(OxStageContent);
  protected readonly ownMarker = computed(() => this.markerTemplate() ?? this.marker()?.template ?? null);
  protected readonly ownContent = computed(() => this.contentTemplate() ?? this.content()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** Where the process stands: the stage that matters now, how many are done, the outcome. */
  readonly summary = computed(() => stageSummary(this.stages()));

  protected readonly views = computed<readonly StageView[]>(() => {
    const texts = this.texts();
    const icons = this.icons();
    const current = this.summary().current;
    return this.stages().map((stage, index) => ({
      stage,
      index,
      status: texts[stage.status],
      icon: icons[stage.status] ?? ICONS[stage.status],
      duration: stage.durationMs === null || stage.durationMs === undefined ? null : this.formatDuration()(stage.durationMs),
      attempt: (stage.attempt ?? 1) > 1 ? fill(texts.attempt, { attempt: stage.attempt ?? 1, max: stage.maxAttempts ?? '—' }) : null,
      current: index === current,
    }));
  });
  protected readonly summaryText = computed(() => {
    const view = this.views()[this.summary().current];
    return view ? fill(this.texts().summary, { n: view.index + 1, total: this.summary().total, label: view.stage.label, status: view.status }) : '';
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (key === 'label' ? aria : translation)[STAGE_PROGRESS_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
