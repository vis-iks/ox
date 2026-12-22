import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { KbdStyle } from './kbd-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface KbdPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  key?: Record<string, unknown>;
  separator?: Record<string, unknown>;
}

const KBD_INSTANCE = new InjectionToken<OxKbd>('KBD_INSTANCE');

/**
 * The key caps of a shortcut, `['Ctrl', 'K']`, each a `<kbd>`, joined by a thin `+` that is not read
 * out. Keys are shown as given: pass them in the wording to show (`⌘` on a Mac, `Ctrl` elsewhere).
 *
 * ```html
 * <ox-kbd [keys]="['Ctrl', 'K']" />
 * ```
 */
@Component({
  selector: 'ox-kbd',
  imports: [Bind],
  template: `
    @for (key of keys(); track $index) {
      @if ($index > 0) {
        <span [class]="cx('separator')" [pBind]="ptm('separator')" aria-hidden="true">{{ separator() }}</span>
      }
      <kbd [class]="cx('key')" [pBind]="ptm('key')">{{ key }}</kbd>
    }
  `,
  providers: [KbdStyle, { provide: KBD_INSTANCE, useExisting: OxKbd }, { provide: PARENT_INSTANCE, useExisting: OxKbd }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxKbd extends BaseComponent<KbdPassThrough> {
  componentName = 'OxKbd';
  $pcOxKbd: OxKbd | undefined = inject(KBD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(KbdStyle);

  /** The keys, in order. */
  readonly keys = input.required<readonly string[]>();
  /** What stands between two keys; hidden from screen readers, which read the keys one by one. */
  readonly separator = input('+');

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
