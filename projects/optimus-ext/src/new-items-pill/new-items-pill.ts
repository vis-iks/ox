import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { NewItemsPillStyle } from './new-items-pill-style';

/** Attributes for each element, through `pt` (`{ float: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface NewItemsPillPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  wrap?: Record<string, unknown>;
  float?: Record<string, unknown>;
}

/**
 * The one text it shows when no `label` is given, a top-level key of Optimus's `translation`
 * (`Optimus.setTranslation`); `{count}` is the number waiting.
 */
export const NEW_ITEMS_PILL_TRANSLATION_KEYS = { label: 'oxNewItemsPillLabel' } as const;

const DEFAULT_LABEL = '{count} new';

const NEW_ITEMS_PILL_INSTANCE = new InjectionToken<OxNewItemsPill>('NEW_ITEMS_PILL_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * "N new" over the top of a scrolling list while newer items wait in a queue, as Mastodon and
 * Instagram do: nothing is inserted until the reader asks (`onShow`), so the list never jumps while
 * being read. It is sticky inside its scrolling parent and overlays the list (`offset` pushes it
 * below a header); hidden at zero. Pair with `keepScrollAnchor` from the same entry, which keeps the
 * reader's place when the items are inserted above.
 *
 * ```html
 * <ox-new-items-pill [count]="queued()" label="New posts: {count}" (onShow)="flush()" />
 * ```
 */
@Component({
  selector: 'ox-new-items-pill',
  imports: [Bind, ButtonModule],
  template: `
    @if (count() > 0) {
      <div aria-live="polite" [class]="cx('wrap')" [pBind]="ptm('wrap')" [style.padding-top]="offset()">
        <span [class]="cx('float')" [pBind]="ptm('float')">
          <p-button type="button" size="small" [rounded]="true" [icon]="icon()" [label]="text()" (onClick)="onShow.emit()" />
        </span>
      </div>
    }
  `,
  providers: [NewItemsPillStyle, { provide: NEW_ITEMS_PILL_INSTANCE, useExisting: OxNewItemsPill }, { provide: PARENT_INSTANCE, useExisting: OxNewItemsPill }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxNewItemsPill extends BaseComponent<NewItemsPillPassThrough> {
  componentName = 'OxNewItemsPill';
  $pcOxNewItemsPill: OxNewItemsPill | undefined = inject(NEW_ITEMS_PILL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(NewItemsPillStyle);

  /** How many items wait; the pill shows from 1. */
  readonly count = input(0);
  /** What the pill says, with `{count}` for the number; Optimus's translation by default (`{count} new`). */
  readonly label = input<string | null>(null);
  /** The button's icon class; an up arrow by default, as the new items land above. */
  readonly icon = input('pi pi-arrow-up');
  /** How far below its place in the list the pill floats (a CSS length), e.g. past a panel header. */
  readonly offset = input('0');

  /** The pill was pressed: insert the waiting items. */
  readonly onShow = output<void>();

  private readonly defaultLabel = toSignal(this.config.translationObserver.pipe(map(() => this.readLabel())), { initialValue: this.readLabel() });
  protected readonly text = computed(() => fill(this.label() ?? this.defaultLabel(), { count: this.count() }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readLabel(): string {
    const value = (this.config.translation as Readonly<Record<string, unknown>> | undefined)?.[NEW_ITEMS_PILL_TRANSLATION_KEYS.label];
    return typeof value === 'string' ? value : DEFAULT_LABEL;
  }
}

/** For a component that may not import Optimus itself. */
export const OX_NEW_ITEMS_PILL_IMPORTS = [OxNewItemsPill] as const;
