import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, model, signal } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { type OxToolRailItem, type ToolRailOrientation, toolRailGroups, toolRailKeyTarget, toolRailName } from './tool-rail-model';
import { ToolRailStyle } from './tool-rail-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ToolRailPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  divider?: Record<string, unknown>;
}

const TOOL_RAIL_INSTANCE = new InjectionToken<OxToolRail>('TOOL_RAIL_INSTANCE');

/**
 * A toolbar of tools, one of them active: an editor's Select, Hand, Pin, Line. Each is an icon button
 * whose name and tooltip read "Label (K)". It runs `vertical` (a card at the corner of a stage) or
 * `horizontal`, with groups divided by a line. It is one tab stop (the active tool, else the first),
 * and the arrow keys of its direction, Home and End move between the tools; Enter or Space picks one.
 * It binds no shortcut keys itself: the page decides when its tools listen, with `toolForKey`.
 *
 * ```html
 * <ox-tool-rail [tools]="tools" [(active)]="tool" ariaLabel="Tools" />
 * ```
 */
@Component({
  selector: 'ox-tool-rail',
  imports: [Bind, ButtonModule, Tooltip],
  template: `
    @for (group of groups(); track $index; let first = $first) {
      @if (!first) {
        <span [class]="cx('divider')" [pBind]="ptm('divider')" role="separator" [attr.aria-orientation]="orientation() === 'vertical' ? 'horizontal' : 'vertical'"></span>
      }
      @for (tool of group; track tool.id) {
        <p-button
          type="button"
          [icon]="tool.icon"
          [severity]="tool.id === active() ? 'primary' : 'secondary'"
          [text]="true"
          [rounded]="true"
          size="small"
          [autofocus]="false"
          [styleClass]="cx('button', { active: tool.id === active() })"
          [pt]="buttonPt(tool)"
          [disabled]="!!tool.disabled"
          [ariaLabel]="name(tool)"
          [pTooltip]="touch ? undefined : name(tool)"
          [tooltipPosition]="orientation() === 'vertical' ? 'right' : 'bottom'"
          [showDelay]="150"
          (onClick)="pick(tool)"
          (focusin)="focused.set(tool.id)"
        />
      }
    }
  `,
  providers: [ToolRailStyle, { provide: TOOL_RAIL_INSTANCE, useExisting: OxToolRail }, { provide: PARENT_INSTANCE, useExisting: OxToolRail }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'toolbar', '[attr.aria-label]': 'ariaLabel() || null', '[attr.aria-orientation]': 'orientation()', '(keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxToolRail extends BaseComponent<ToolRailPassThrough> {
  componentName = 'OxToolRail';
  $pcOxToolRail: OxToolRail | undefined = inject(TOOL_RAIL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ToolRailStyle);

  /** The tools, in order. */
  readonly tools = input<readonly OxToolRailItem[]>([]);
  /** The id of the picked tool, two-way. */
  readonly active = model<string | null>(null);
  /** Which way it runs. */
  readonly orientation = input<ToolRailOrientation>('vertical');
  /** On a card of its own (border, shadow); off when it sits inside another bar. */
  readonly card = input(true, { transform: booleanAttribute });
  /** The toolbar's accessible name (already translated). */
  readonly ariaLabel = input('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** No tooltip on a touch screen: it would open on the tap itself and a second tap would be needed. The name stays. */
  protected readonly touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
  protected readonly focused = signal<string | null>(null);
  protected readonly groups = computed(() => toolRailGroups(this.tools()));
  /** The one button Tab reaches: the one with focus, else the active tool, else the first enabled. */
  protected readonly tabStop = computed(() => {
    const tools = this.tools();
    const usable = (id: string | null): boolean => !!id && tools.some((tool) => tool.id === id && !tool.disabled);
    const focused = this.focused();
    const active = this.active();
    return usable(focused) ? focused : usable(active) ? active : (tools.find((tool) => !tool.disabled)?.id ?? null);
  });

  protected name(tool: OxToolRailItem): string {
    return toolRailName(tool);
  }

  /** The attributes of a tool's own button: its state for assistive technology, its place in the tab order. */
  protected buttonPt(tool: OxToolRailItem): { root: Record<string, unknown> } {
    return { root: { ...(this.ptm('button') as Record<string, unknown> | undefined), 'aria-pressed': tool.id === this.active() ? 'true' : 'false', tabindex: tool.id === this.tabStop() ? '0' : '-1', 'data-tool': tool.id } };
  }

  protected pick(tool: OxToolRailItem): void {
    if (!tool.disabled) this.active.set(tool.id);
  }

  /** The arrow keys of the rail's direction walk the buttons (wrapping); Home and End jump to the ends. */
  protected onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const buttons = [...this.host.nativeElement.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const target = toolRailKeyTarget(event.key, this.orientation(), buttons.indexOf(document.activeElement as HTMLButtonElement), buttons.length);
    if (target === null) return;
    event.preventDefault();
    buttons[target].focus();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
