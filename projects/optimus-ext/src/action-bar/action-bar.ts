import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterNextRender,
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
import type { MenuItem } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { ActionBarStyle } from './action-bar-style';

export type ActionBarSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger';

/** One action of the bar; texts are already translated. */
export interface OxAction {
  readonly id: string;
  readonly label: string;
  /** An icon class (`pi pi-refresh`), as `p-button`'s `icon` takes it. */
  readonly icon?: string;
  /** Actions with the same group sit together, a divider between groups (in list order). */
  readonly group?: string;
  readonly disabled?: boolean;
  /** Why it is disabled: its tooltip, and its title in the overflow menu. */
  readonly disabledReason?: string;
  /** One line of what it does, as a tooltip. */
  readonly hint?: string;
  /** Optimus's severity names; `secondary` by default (`primary` when `filled`). */
  readonly severity?: ActionBarSeverity;
  /** The page's main action: a filled button rather than an outlined one. */
  readonly filled?: boolean;
  /** Only the icon in the bar (the label is the tooltip and the accessible name). */
  readonly iconOnly?: boolean;
}

/** An action was chosen, in the bar or in its *More actions* menu. */
export interface ActionBarActionEvent {
  readonly originalEvent?: Event;
  readonly id: string;
  readonly action: OxAction;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ActionBarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  item?: Record<string, unknown>;
  divider?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

/**
 * The two spoken texts, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`): the name of the toolbar and of its overflow button and menu.
 */
export const ACTION_BAR_TRANSLATION_KEYS = { label: 'oxActionBarLabel', more: 'oxActionBarMore' } as const;

const DEFAULT_TEXTS = { label: 'Actions', more: 'More actions' };

const MORE_ID = '__more';
const ACTION_BAR_INSTANCE = new InjectionToken<OxActionBar>('ACTION_BAR_INSTANCE');

/**
 * A row of a page's actions from a typed list: grouped with dividers, a disabled action says why in
 * its tooltip (and stays focusable so the reason can be read). When the row is too narrow the
 * actions that do not fit move, from the end, into a *More actions* menu; the width is measured with
 * a `ResizeObserver`, so it follows the pane and not the window. `role="toolbar"`: Tab enters it once
 * (one tab stop), the arrow keys, Home and End move between its buttons.
 *
 * ```html
 * <ox-action-bar [actions]="actions()" ariaLabel="Ticket actions" (onAction)="run($event.id)" />
 * ```
 */
@Component({
  selector: 'ox-action-bar',
  imports: [Bind, Button, Menu, Tooltip],
  template: `
    <div [class]="cx('measure')" aria-hidden="true" inert #measure>
      @for (action of actions(); track action.id; let i = $index) {
        @if (i > 0 && action.group !== actions()[i - 1].group) {
          <span [class]="cx('divider')"></span>
        }
        <span [class]="cx('item')">
          <p-button
            type="button"
            size="small"
            [label]="action.iconOnly ? undefined : action.label"
            [icon]="action.icon"
            [outlined]="!action.filled"
            [severity]="severityOf(action)"
          />
        </span>
      }
      <span [class]="cx('more')" data-more><p-button type="button" size="small" [text]="true" severity="secondary" icon="pi pi-ellipsis-h" /></span>
    </div>
    @for (action of visible(); track action.id; let i = $index) {
      @if (i > 0 && action.group !== visible()[i - 1].group) {
        <span [class]="cx('divider')" [pBind]="ptm('divider')" aria-hidden="true"></span>
      }
      @if (action.disabled) {
        <span
          [class]="cx('disabled')"
          [pBind]="ptm('item')"
          [attr.data-id]="action.id"
          role="button"
          aria-disabled="true"
          [attr.tabindex]="stop() === action.id ? 0 : -1"
          [attr.aria-label]="action.label + (action.disabledReason ? ' - ' + action.disabledReason : '')"
          [pTooltip]="action.disabledReason ?? action.label"
        >
          <p-button
            type="button"
            size="small"
            [label]="action.iconOnly ? undefined : action.label"
            [icon]="action.icon"
            [outlined]="!action.filled"
            [severity]="severityOf(action)"
            [disabled]="true"
            [tabindex]="-1"
          />
        </span>
      } @else {
        <span [class]="cx('item')" [pBind]="ptm('item')" [attr.data-id]="action.id">
          <p-button
            type="button"
            size="small"
            [label]="action.iconOnly ? undefined : action.label"
            [icon]="action.icon"
            [outlined]="!action.filled"
            [severity]="severityOf(action)"
            [ariaLabel]="action.label"
            [tabindex]="stop() === action.id ? 0 : -1"
            [pTooltip]="tooltipOf(action)"
            (onClick)="run($event, action)"
          />
        </span>
      }
    }
    @if (overflow().length > 0) {
      <span [class]="cx('more')" [pBind]="ptm('more')" [attr.data-id]="moreId">
        <p-button
          type="button"
          size="small"
          [text]="true"
          severity="secondary"
          icon="pi pi-ellipsis-h"
          [ariaLabel]="moreText()"
          [tabindex]="stop() === moreId ? 0 : -1"
          [pTooltip]="moreText()"
          [pt]="opensMenu"
          (onClick)="menu.toggle($event)"
        />
      </span>
      <p-menu #menu [model]="overflowItems()" [popup]="true" appendTo="body" [ariaLabel]="moreText()" />
    }
  `,
  providers: [ActionBarStyle, { provide: ACTION_BAR_INSTANCE, useExisting: OxActionBar }, { provide: PARENT_INSTANCE, useExisting: OxActionBar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'toolbar',
    'aria-orientation': 'horizontal',
    '[attr.aria-label]': 'labelText()',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
  },
  hostDirectives: [Bind],
})
export class OxActionBar extends BaseComponent<ActionBarPassThrough> {
  componentName = 'OxActionBar';
  $pcOxActionBar: OxActionBar | undefined = inject(ACTION_BAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ActionBarStyle);

  /** Says that the button opens a menu; on the `<button>` itself, which `p-button` only reaches through `pt`. */
  protected readonly opensMenu = { root: { 'aria-haspopup': 'menu' } };

  /** The actions, in order; the ones that do not fit go to the *More actions* menu from the end. */
  readonly actions = input<readonly OxAction[]>([]);
  /** The toolbar's name, already translated; `null` takes Optimus's `translation.aria`. */
  readonly ariaLabel = input<string | null>(null);
  /** The name of the overflow button and menu, already translated; `null` takes Optimus's `translation.aria`. */
  readonly moreLabel = input<string | null>(null);
  /** An action was chosen. */
  readonly onAction = output<ActionBarActionEvent>();

  protected readonly moreId = MORE_ID;
  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly labelText = computed(() => this.ariaLabel() ?? this.texts().label);
  protected readonly moreText = computed(() => this.moreLabel() ?? this.texts().more);

  /** How many actions fit in the bar, from the start of the list. */
  private readonly fitting = signal(Number.POSITIVE_INFINITY);
  protected readonly visible = computed(() => this.actions().slice(0, this.fitting()));
  protected readonly overflow = computed(() => this.actions().slice(this.fitting()));
  protected readonly overflowItems = computed<MenuItem[]>(() => {
    const items: MenuItem[] = [];
    let group: string | undefined | null = null;
    for (const action of this.overflow()) {
      if (group !== null && action.group !== group) items.push({ separator: true });
      group = action.group;
      items.push({
        label: action.label,
        icon: action.icon,
        disabled: action.disabled,
        title: action.disabled ? action.disabledReason : action.hint,
        styleClass: action.severity === 'danger' ? 'ox-action-bar-danger' : undefined,
        command: ({ originalEvent }) => this.run(originalEvent, action),
      });
    }
    return items;
  });

  /** The one element Tab reaches: the last one focused, else the first that is shown. */
  private readonly focused = signal<string | null>(null);
  protected readonly stop = computed(() => {
    const focused = this.focused();
    const ids = [...this.visible().map((action) => action.id), ...(this.overflow().length > 0 ? [MORE_ID] : [])];
    return focused !== null && ids.includes(focused) ? focused : (ids[0] ?? null);
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly measure = viewChild.required<ElementRef<HTMLElement>>('measure');
  private readonly frame = signal(0);

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    effect(() => {
      this.actions();
      untracked(() => this.schedule());
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.schedule());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => cancelAnimationFrame(this.frame()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected severityOf(action: OxAction): ActionBarSeverity {
    return action.severity ?? (action.filled ? 'primary' : 'secondary');
  }

  protected tooltipOf(action: OxAction): string | undefined {
    if (action.iconOnly) return action.label + (action.hint ? ` - ${action.hint}` : '');
    return action.hint;
  }

  protected run(originalEvent: Event | undefined, action: OxAction): void {
    if (!action.disabled) this.onAction.emit({ originalEvent, id: action.id, action });
  }

  protected onFocusin(event: FocusEvent): void {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset['id'];
    if (id) this.focused.set(id);
  }

  /** Arrow keys move between the bar's buttons (the toolbar pattern); Home and End to the ends. */
  protected onKeydown(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const targets = [...this.host.querySelectorAll<HTMLElement>(':scope > [data-id], :scope > * > [data-id]')]
      .filter((item) => !item.closest('.ox-action-bar-measure'))
      .map((item) => (item.matches('[role="button"]') ? item : item.querySelector<HTMLElement>('button')))
      .filter((target): target is HTMLElement => target !== null);
    if (targets.length === 0) return;
    const current = targets.findIndex((target) => target === document.activeElement || target.contains(document.activeElement));
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = targets.length - 1;
    else next = (current + (forward ? 1 : -1) + targets.length) % targets.length;
    event.preventDefault();
    targets[next].focus();
  }

  private schedule(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    cancelAnimationFrame(this.frame());
    this.frame.set(requestAnimationFrame(() => this.fit()));
  }

  /** From the natural widths: as many actions as fit, with room for *More* when any are left out. */
  private fit(): void {
    const available = this.host.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(this.host).columnGap) || 0;
    const children = [...this.measure().nativeElement.children] as HTMLElement[];
    const widths: number[] = [];
    const dividers: number[] = [];
    let divider = 0;
    let more = 0;
    for (const child of children) {
      if (child.hasAttribute('data-more')) more = child.offsetWidth;
      else if (child.classList.contains('ox-action-bar-divider')) divider = child.offsetWidth + gap;
      else {
        widths.push(child.offsetWidth);
        dividers.push(divider);
        divider = 0;
      }
    }
    const count = widths.length;
    let used = 0;
    let fits = count;
    for (let i = 0; i < count; i++) {
      used += (i > 0 ? gap : 0) + widths[i] + dividers[i];
      const reserve = i < count - 1 ? gap + more : 0;
      if (used + reserve > available) {
        fits = i;
        break;
      }
    }
    const next = fits >= count ? Number.POSITIVE_INFINITY : fits;
    if (next !== this.fitting()) this.fitting.set(next);
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[ACTION_BAR_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      more: aria[ACTION_BAR_TRANSLATION_KEYS.more] ?? DEFAULT_TEXTS.more,
    };
  }
}
