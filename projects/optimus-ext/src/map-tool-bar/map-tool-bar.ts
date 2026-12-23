import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { injectTexts } from 'optimus-ext/maplibre';
import { type MapToolBarAction, type MapToolBarPosition, toolBarKeyAction } from './map-tool-bar-model';
import { MapToolBarStyle } from './map-tool-bar-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapToolBarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  card?: Record<string, unknown>;
  row?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  title?: Record<string, unknown>;
  options?: Record<string, unknown>;
  history?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  button?: Record<string, unknown>;
  hint?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: the words on Cancel and Done
 * (`cancel`, `done`) and the tooltips, which name the key (`doneHint` "Done (Esc)",
 * `finishHint` "Done (Enter)", `cancelHint`, `undoHint`, `redoHint`); under `translation.aria` are the
 * buttons' names (`undo`, `redo`, `cancel`, `done`).
 */
export const MAP_TOOL_BAR_TRANSLATION_KEYS = {
  undo: 'oxMapToolBarUndo',
  redo: 'oxMapToolBarRedo',
  cancel: 'oxMapToolBarCancel',
  done: 'oxMapToolBarDone',
  undoHint: 'oxMapToolBarUndoHint',
  redoHint: 'oxMapToolBarRedoHint',
  cancelHint: 'oxMapToolBarCancelHint',
  doneHint: 'oxMapToolBarDoneHint',
  finishHint: 'oxMapToolBarFinishHint',
} as const;
type TextKey = keyof typeof MAP_TOOL_BAR_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  undo: 'Undo',
  redo: 'Redo',
  cancel: 'Cancel',
  done: 'Done',
  undoHint: 'Undo (Ctrl+Z)',
  redoHint: 'Redo (Ctrl+Shift+Z)',
  cancelHint: 'Cancel (Esc)',
  doneHint: 'Done (Esc)',
  finishHint: 'Done (Enter)',
};

/** The tool's name and icon, for a template that draws them. */
export interface MapToolBarTitle {
  readonly title: string;
  readonly icon: string | null;
}
export interface MapToolBarTitleContext {
  readonly $implicit: MapToolBarTitle;
}
export interface MapToolBarHintContext {
  readonly $implicit: string;
}

/** Draws the tool's name and icon, in place of the default. The bar around it keeps its role and name. */
@Directive({ selector: 'ng-template[oxMapToolBarTitle]' })
export class OxMapToolBarTitle {
  readonly template = inject<TemplateRef<MapToolBarTitleContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapToolBarTitle, context: unknown): context is MapToolBarTitleContext {
    void context;
    return true;
  }
}

/** Draws the line of what to do next, in place of the default text. It stays a polite live region. */
@Directive({ selector: 'ng-template[oxMapToolBarHint]' })
export class OxMapToolBarHint {
  readonly template = inject<TemplateRef<MapToolBarHintContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapToolBarHint, context: unknown): context is MapToolBarHintContext {
    void context;
    return true;
  }
}

const MAP_TOOL_BAR_INSTANCE = new InjectionToken<OxMapToolBar>('MAP_TOOL_BAR_INSTANCE');

/**
 * The bar of the map tool in use, the way an editor shows its active tool: its name, its options
 * (whatever you put inside: a mode switch, snapping, a slider), undo and redo, Cancel and Done, all on one
 * line. `hint` adds a line under the name for a tool that does not explain itself. Show it while a tool is on and leave the tool
 * on `onDone`. With `keys` on it answers Esc (cancel what is drawn, else done), Enter (finish what is
 * drawn) and Ctrl or Cmd+Z (undo, with Shift redo), never while the viewer types or a dialog is open.
 * Groups of options are divided by `<span class="ox-map-tool-bar-separator"></span>`.
 *
 * ```html
 * <ox-map-tool-bar oxCorner="top" title="Measure" icon="pi-arrows-h"
 *     [history]="true" [canUndo]="points().length > 0" (onUndo)="undo()" (onDone)="tool.set(null)">
 *   <p-selectbutton [options]="modes" [(ngModel)]="mode" size="small" />
 * </ox-map-tool-bar>
 * ```
 */
@Component({
  selector: 'ox-map-tool-bar',
  imports: [Bind, ButtonModule, Tooltip, NgTemplateOutlet],
  template: `
    <div [class]="cx('card')" [pBind]="ptm('card')" role="toolbar" [attr.aria-label]="title()">
      <div [class]="cx('row')" [pBind]="ptm('row')">
        @if (!ownTitle() && icon(); as name) {
          <i [class]="cx('icon') + ' pi ' + name" [pBind]="ptm('icon')" aria-hidden="true"></i>
        }
        <div [class]="cx('heading')" [pBind]="ptm('heading')">
          @if (ownTitle(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: { title: title(), icon: icon() } }" />
          } @else {
            <strong [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</strong>
          }
          @if (hint(); as text) {
            <p [class]="cx('hint')" [pBind]="ptm('hint')" aria-live="polite">
              @if (ownHint(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: text }" />
              } @else {
                {{ text }}
              }
            </p>
          }
        </div>
        @if (history()) {
          <div [class]="cx('history')" [pBind]="ptm('history')">
            <p-button type="button" size="small" icon="pi pi-undo" severity="secondary" [text]="true" [styleClass]="cx('button')" [pt]="{ root: ptm('button') }" [ariaLabel]="texts().undo" [pTooltip]="texts().undoHint" [disabled]="!canUndo()" data-action="undo" (onClick)="act('undo')" />
            <p-button type="button" size="small" icon="pi pi-refresh" severity="secondary" [text]="true" [styleClass]="cx('button')" [pt]="{ root: ptm('button') }" [ariaLabel]="texts().redo" [pTooltip]="texts().redoHint" [disabled]="!canRedo()" data-action="redo" (onClick)="act('redo')" />
          </div>
        }
        <div [class]="cx('options')" [pBind]="ptm('options')"><ng-content /></div>
        <div [class]="cx('actions')" [pBind]="ptm('actions')">
          @if (cancelable()) {
            <p-button type="button" size="small" severity="secondary" [text]="true" [label]="texts().cancel" [styleClass]="cx('button')" [pt]="{ root: ptm('button') }" [pTooltip]="texts().cancelHint" data-action="cancel" (onClick)="act('cancel')" />
          }
          <p-button type="button" size="small" [label]="texts().done" [styleClass]="cx('button')" [pt]="{ root: ptm('button') }" [pTooltip]="cancelable() ? texts().finishHint : texts().doneHint" data-action="done" (onClick)="act('done')" />
        </div>
      </div>
    </div>
  `,
  providers: [MapToolBarStyle, { provide: MAP_TOOL_BAR_INSTANCE, useExisting: OxMapToolBar }, { provide: PARENT_INSTANCE, useExisting: OxMapToolBar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(document:keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxMapToolBar extends BaseComponent<MapToolBarPassThrough> {
  componentName = 'OxMapToolBar';
  $pcOxMapToolBar: OxMapToolBar | undefined = inject(MAP_TOOL_BAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapToolBarStyle);

  /** The active tool's name (already translated); also the toolbar's accessible name. */
  readonly title = input('');
  /** A PrimeIcons class (`pi-pencil`) before the name. */
  readonly icon = input<string | null>(null);
  /** What to do next, one line (already translated); a polite live region, so a screen reader hears it change. */
  readonly hint = input<string | null>(null);
  /** `none` (you place it: in `oxCorner="top"`, a panel), or floating 0.5rem inside the map's top or bottom edge. */
  readonly position = input<MapToolBarPosition>('none');
  /** Something is being drawn: Cancel shows, Esc cancels it, and Done finishes it (Enter). */
  readonly cancelable = input(false, { transform: booleanAttribute });
  /** Shows undo and redo. */
  readonly history = input(false, { transform: booleanAttribute });
  /** Undo does something now. */
  readonly canUndo = input(false, { transform: booleanAttribute });
  /** Redo does something now. */
  readonly canRedo = input(false, { transform: booleanAttribute });
  /** Answers Esc, Enter and Ctrl+Z on the page (never while typing or a dialog is open). Leave it off when your page binds the keys itself. */
  readonly keys = input(true, { transform: booleanAttribute });
  /** `oxMapToolBarTitle` as an input, for a wrapper that passes its own content on. */
  readonly titleTemplate = input<TemplateRef<MapToolBarTitleContext> | null>(null);
  /** `oxMapToolBarHint` as an input, for a wrapper that passes its own content on. */
  readonly hintTemplate = input<TemplateRef<MapToolBarHintContext> | null>(null);

  /** Done was pressed, or its key. Leave the tool. */
  readonly onDone = output<void>();
  /** Cancel was pressed, or Esc while drawing. Drop what is half drawn. */
  readonly onCancel = output<void>();
  /** Undo was pressed, or its key. */
  readonly onUndo = output<void>();
  /** Redo was pressed, or its key. */
  readonly onRedo = output<void>();

  private readonly titleSlot = contentChild(OxMapToolBarTitle);
  private readonly hintSlot = contentChild(OxMapToolBarHint);
  protected readonly ownTitle = computed(() => this.titleTemplate() ?? this.titleSlot()?.template ?? null);
  protected readonly ownHint = computed(() => this.hintTemplate() ?? this.hintSlot()?.template ?? null);
  protected readonly texts = injectTexts<TextKey>(this.config, MAP_TOOL_BAR_TRANSLATION_KEYS, DEFAULT_TEXTS, ['undo', 'redo', 'cancel', 'done']);

  /** A press on a button, or its key. */
  act(action: MapToolBarAction): void {
    (action === 'done' ? this.onDone : action === 'cancel' ? this.onCancel : action === 'undo' ? this.onUndo : this.onRedo).emit();
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.keys()) return;
    const action = toolBarKeyAction(event, { cancelable: this.cancelable(), history: this.history(), canUndo: this.canUndo(), canRedo: this.canRedo() }, this.document);
    if (!action) return;
    event.preventDefault();
    this.act(action);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
