import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  type EnvironmentProviders,
  InjectionToken,
  type InputSignal,
  type Provider,
  TemplateRef,
  type Type,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  makeEnvironmentProviders,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ProgressSpinnerModule } from '@openng/optimus-ui/progressspinner';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { map } from 'rxjs';
import { EmptyStateStyle } from './empty-state-style';

export const EMPTY_STATE_KINDS = ['loading', 'empty', 'no-results', 'error', 'permission', 'offline', 'stale'] as const;
/** What a list or panel is showing instead of (or, for `stale`, above) its content. */
export type EmptyStateKind = (typeof EMPTY_STATE_KINDS)[number];
export type EmptyStateLoadingShape = 'lines' | 'table' | 'spinner';

/** How long a wait stays invisible, so a quick answer never flashes grey bars. */
export const EMPTY_STATE_DELAY_MS = 300;
/** When the short "Loading…" line joins a skeleton. */
const LOADING_LINE_DELAY_MS = 1000;

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface EmptyStatePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  body?: Record<string, unknown>;
  action?: Record<string, unknown>;
  skeleton?: Record<string, unknown>;
}

type TextPart = 'Title' | 'Text' | 'Action';
const KEY_PART: Readonly<Record<EmptyStateKind, string>> = {
  loading: 'Loading',
  empty: 'Empty',
  'no-results': 'NoResults',
  error: 'Error',
  permission: 'Permission',
  offline: 'Offline',
  stale: 'Stale',
};

/**
 * The texts it shows, as top-level keys of Optimus's `translation`: `oxEmptyState<Kind><Part>`
 * (`oxEmptyStateNoResultsTitle`, `…Text`, `…Action`); the kinds without an action have no
 * `…Action` key.
 */
export function emptyStateTranslationKey(kind: EmptyStateKind, part: TextPart): string {
  return `oxEmptyState${KEY_PART[kind]}${part}`;
}

const DEFAULT_TEXTS: Readonly<Record<string, string>> = {
  oxEmptyStateLoadingTitle: 'Loading…',
  oxEmptyStateLoadingText: 'This takes a moment.',
  oxEmptyStateEmptyTitle: 'Nothing here yet',
  oxEmptyStateEmptyText: 'When something is added, it shows here.',
  oxEmptyStateNoResultsTitle: 'No results',
  oxEmptyStateNoResultsText: 'Nothing matches these filters.',
  oxEmptyStateNoResultsAction: 'Clear filters',
  oxEmptyStateErrorTitle: 'Could not load this',
  oxEmptyStateErrorText: 'Something went wrong while loading. Please try again.',
  oxEmptyStateErrorAction: 'Try again',
  oxEmptyStatePermissionTitle: 'No access',
  oxEmptyStatePermissionText: 'You do not have permission to see this. Ask an admin for access.',
  oxEmptyStateOfflineTitle: 'You are offline',
  oxEmptyStateOfflineText: 'The connection was lost. What you see may be out of date.',
  oxEmptyStateOfflineAction: 'Reconnect',
  oxEmptyStateStaleTitle: 'This data may be out of date',
  oxEmptyStateStaleText: 'It has not refreshed for a while.',
  oxEmptyStateStaleAction: 'Refresh',
};

const ICONS: Readonly<Record<EmptyStateKind, string>> = {
  loading: 'pi pi-spinner',
  empty: 'pi pi-inbox',
  'no-results': 'pi pi-filter-slash',
  error: 'pi pi-exclamation-triangle',
  permission: 'pi pi-lock',
  offline: 'pi pi-wifi',
  stale: 'pi pi-history',
};

/** The kinds that offer an action by default. */
const HAS_ACTION: ReadonlySet<EmptyStateKind> = new Set(['no-results', 'error', 'offline', 'stale']);

/** What the default actions do, as an icon. An action of your own has none unless you give one. */
const ACTION_ICONS: Readonly<Partial<Record<EmptyStateKind, string>>> = {
  'no-results': 'pi pi-filter-slash',
  error: 'pi pi-replay',
  offline: 'pi pi-replay',
  stale: 'pi pi-refresh',
};

/** What there is to say, resolved (your texts over the translation's), for a template or component that draws it. */
export interface EmptyStateInfo {
  readonly kind: EmptyStateKind;
  readonly title: string;
  /** Empty when there is nothing to add to the title. */
  readonly text: string;
  /** An icon class (`pi pi-inbox`). */
  readonly icon: string;
  /** `null`: no action here. */
  readonly actionLabel: string | null;
  /** The icon class of the action, `null` without one. */
  readonly actionIcon: string | null;
  /** Does what the built-in button does: emits `onAction`. */
  readonly act: () => void;
}

/** A component that draws a state in place of the built-in look; it gets everything as one `state` input. */
export interface EmptyStateView {
  readonly state: InputSignal<EmptyStateInfo>;
}
export type EmptyStateViews = Readonly<Partial<Record<EmptyStateKind, Type<EmptyStateView>>>>;

const EMPTY_STATE_VIEWS = new InjectionToken<EmptyStateViews>('EMPTY_STATE_VIEWS');

/**
 * Your own look for some kinds, once for the whole app; the other kinds keep the built-in one.
 * `provideEmptyStateViews({ error: MyErrorCard })` in the app's providers, or in a route's.
 */
export function provideEmptyStateViews(views: EmptyStateViews): EnvironmentProviders {
  return makeEnvironmentProviders([emptyStateViewsProvider(views)]);
}

/** The same for one component's `providers`. */
export function emptyStateViewsProvider(views: EmptyStateViews): Provider {
  return { provide: EMPTY_STATE_VIEWS, useValue: views };
}

export interface EmptyStateContentContext {
  readonly $implicit: EmptyStateInfo;
}

/**
 * Draws this one state your way: `<ng-template oxEmptyStateContent let-state>`. The component still
 * resolves the texts, announces the state and gives you `state.act()` for the button.
 */
@Directive({ selector: 'ng-template[oxEmptyStateContent]' })
export class OxEmptyStateContent {
  readonly template = inject<TemplateRef<EmptyStateContentContext>>(TemplateRef);

  static ngTemplateContextGuard(_directive: OxEmptyStateContent, context: unknown): context is EmptyStateContentContext {
    void context;
    return true;
  }
}

const EMPTY_STATE_INSTANCE = new InjectionToken<OxEmptyState>('EMPTY_STATE_INSTANCE');

/**
 * Why a list or panel shows no content: loading (a skeleton or a spinner), empty, no results (with
 * *Clear filters*), an error (with *Try again*), permission denied, offline, or stale data (a slim
 * bar above the content, with *Refresh*). Icon, title, text and an optional action; every text has
 * an English default per kind (from Optimus's translation) and each can be replaced.
 *
 * ```html
 * <ox-empty-state kind="no-results" (onAction)="clearFilters()" />
 * <ox-empty-state kind="error" text="The mail could not be loaded." (onAction)="reload()" />
 * ```
 *
 * Another look, from small to large: `pt` and the tokens; `oxEmptyStateContent` for one use; `view`
 * with a component of your own; `provideEmptyStateViews` for every use in the app.
 *
 * Errors are announced (`role="alert"`), the others politely (`role="status"`); loading announces
 * itself through its skeleton or spinner, once it shows.
 */
@Component({
  selector: 'ox-empty-state',
  imports: [Bind, NgComponentOutlet, NgTemplateOutlet, ButtonModule, ProgressSpinnerModule, SkeletonModule],
  template: `
    @if (ownTemplate(); as template) {
      <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: info() }" />
    } @else if (ownView(); as component) {
      <ng-container [ngComponentOutlet]="component" [ngComponentOutletInputs]="{ state: info() }" />
    } @else if (kind() === 'loading' && loadingShape() !== 'spinner') {
      @if (shown()) {
        <div [class]="cx('skeleton')" [pBind]="ptm('skeleton')" role="status" aria-busy="true" [attr.aria-label]="titleText()">
          @if (loadingShape() === 'table') {
            @for (row of rows(); track $index) {
              <div [class]="cx('skeletonRow')" [style.grid-template-columns]="'repeat(' + columns() + ', 1fr)'">
                @for (cell of cells(); track $index) {
                  <p-skeleton height="1rem" [width]="$first ? '80%' : '55%'" />
                }
              </div>
            }
          } @else {
            @for (row of rows(); track $index) {
              <p-skeleton height="1rem" [width]="$last && lines() > 1 ? '60%' : '100%'" />
            }
          }
          @if (lineShown()) {
            <p [class]="cx('skeletonLine')">{{ titleText() }}</p>
          }
        </div>
      }
    } @else {
      <span [class]="cx('icon')" [pBind]="ptm('icon')" [attr.aria-hidden]="kind() === 'loading' ? null : 'true'">
        @if (kind() === 'loading') {
          @if (shown()) {
            <p-progressspinner strokeWidth="6" [style]="{ width: '1.5rem', height: '1.5rem' }" role="status" [attr.aria-label]="titleText()" />
          }
        } @else {
          <i [class]="iconClass()"></i>
        }
      </span>
      <div [class]="cx('text')" [pBind]="ptm('text')">
        <strong [class]="cx('title')" [pBind]="ptm('title')">{{ titleText() }}</strong>
        @if (bodyText(); as body) {
          <span [class]="cx('body')" [pBind]="ptm('body')">{{ body }}</span>
        }
      </div>
      @if (showAction()) {
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [outlined]="true"
          [styleClass]="cx('action')"
          [pt]="actionPt()"
          [icon]="actionIconClass() ?? undefined"
          [label]="actionText()"
          (onClick)="onAction.emit()"
        />
      }
      <ng-content />
    }
  `,
  providers: [EmptyStateStyle, { provide: EMPTY_STATE_INSTANCE, useExisting: OxEmptyState }, { provide: PARENT_INSTANCE, useExisting: OxEmptyState }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    // The skeleton and spinner announce themselves; the other kinds are news.
    '[attr.role]': "kind() === 'error' ? 'alert' : kind() === 'loading' && !custom() ? null : 'status'",
  },
  hostDirectives: [Bind],
})
export class OxEmptyState extends BaseComponent<EmptyStatePassThrough> {
  componentName = 'OxEmptyState';
  $pcOxEmptyState: OxEmptyState | undefined = inject(EMPTY_STATE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(EmptyStateStyle);

  /** Which state: its icon, texts, action and live-region role come from it; `empty` by default. */
  readonly kind = input<EmptyStateKind>('empty');
  /** Replaces the kind's default title. */
  readonly title = input<string | null>(null);
  /**
   * Replaces the kind's default text; `''` shows the title alone. An `empty` state with its own
   * `title` shows no default text (the generic "When something is added…" would only repeat it).
   */
  readonly text = input<string | null>(null);
  /** Replaces the kind's default icon (an icon class, `pi pi-bell`). */
  readonly icon = input<string | null>(null);
  /** Replaces the default action label; setting it also adds an action to kinds without one. */
  readonly actionLabel = input<string | null>(null);
  /** The action's icon (`pi pi-plus`), `''` for none. Retrying, refreshing and clearing the filters have their own; `empty` and `permission` have none. */
  readonly actionIcon = input<string | null>(null);
  /** `false` hides the action (a page with nothing to retry). */
  readonly showActionButton = input(true, { transform: booleanAttribute });
  /** One row instead of a centred block: inside a narrow panel or a toolbar. */
  readonly compact = input(false, { transform: booleanAttribute });
  /** Loading as `lines` or `table` skeleton, or a `spinner`. */
  readonly loadingShape = input<EmptyStateLoadingShape>('lines');
  /** How many bars the `lines` and `table` loading skeletons draw. */
  readonly lines = input(4);
  /** How many cells per row the `table` loading skeleton draws. */
  readonly columns = input(3);
  /** Milliseconds before loading shows anything (calm on quick answers); `0` at once. */
  readonly delay = input(EMPTY_STATE_DELAY_MS);
  /** Draws the state instead of the built-in look: a template to pass on from a wrapper (`oxEmptyStateContent` in the content does the same). */
  readonly contentTemplate = input<TemplateRef<EmptyStateContentContext> | null>(null);
  /** Draws the state with a component of yours; it wins over `provideEmptyStateViews`. */
  readonly view = input<Type<EmptyStateView> | null>(null);
  /** The action was pressed: clear the filters, retry, reconnect, refresh. */
  readonly onAction = output<void>();

  private readonly projected = contentChild(OxEmptyStateContent);
  private readonly provided = inject(EMPTY_STATE_VIEWS, { optional: true });
  protected readonly ownTemplate = computed(() => this.contentTemplate() ?? this.projected()?.template ?? null);
  protected readonly ownView = computed(() => this.view() ?? this.provided?.[this.kind()] ?? null);
  /** Whether a template or component of yours draws it, so the built-in layout steps aside. */
  readonly custom = computed(() => this.ownTemplate() !== null || this.ownView() !== null);

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly waited = signal(false);
  private readonly lineWaited = signal(false);
  protected readonly shown = this.waited.asReadonly();
  protected readonly lineShown = this.lineWaited.asReadonly();

  protected readonly rows = computed(() => Array.from({ length: this.lines() }, (_, i) => i));
  protected readonly cells = computed(() => Array.from({ length: this.columns() }, (_, i) => i));
  protected readonly titleText = computed(() => this.title() ?? this.texts()[emptyStateTranslationKey(this.kind(), 'Title')]);
  protected readonly bodyText = computed(() => {
    const own = this.text();
    if (own !== null) return own;
    if (this.kind() === 'empty' && this.title() !== null) return '';
    return this.texts()[emptyStateTranslationKey(this.kind(), 'Text')] ?? '';
  });
  protected readonly iconClass = computed(() => this.icon() ?? ICONS[this.kind()]);
  protected readonly showAction = computed(() => this.showActionButton() && (HAS_ACTION.has(this.kind()) || this.actionLabel() !== null));
  protected readonly actionText = computed(() => this.actionLabel() ?? this.texts()[emptyStateTranslationKey(this.kind(), 'Action')] ?? '');
  protected readonly actionIconClass = computed(() => (this.actionIcon() ?? ACTION_ICONS[this.kind()]) || null);
  protected readonly info = computed<EmptyStateInfo>(() => ({
    kind: this.kind(),
    title: this.titleText(),
    text: this.bodyText(),
    icon: this.iconClass(),
    actionLabel: this.showAction() ? this.actionText() : null,
    actionIcon: this.showAction() ? this.actionIconClass() : null,
    act: () => this.onAction.emit(),
  }));
  protected readonly actionPt = computed(() => ({ root: this.ptm('action') }));

  constructor() {
    super();
    // Loading shows only once the wait is real: a skeleton for a blink reads as flicker.
    effect((onCleanup) => {
      if (this.kind() !== 'loading') {
        this.waited.set(false);
        this.lineWaited.set(false);
        return;
      }
      const wait = this.delay();
      const lineWait = Math.max(wait, LOADING_LINE_DELAY_MS);
      const timers: ReturnType<typeof setTimeout>[] = [];
      if (wait <= 0) this.waited.set(true);
      else timers.push(setTimeout(() => this.waited.set(true), wait));
      timers.push(setTimeout(() => this.lineWaited.set(true), lineWait));
      onCleanup(() => timers.forEach(clearTimeout));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<string, string>> {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const texts: Record<string, string> = {};
    for (const [key, fallback] of Object.entries(DEFAULT_TEXTS)) {
      const value = translation[key];
      texts[key] = typeof value === 'string' ? value : fallback;
    }
    return texts;
  }
}
