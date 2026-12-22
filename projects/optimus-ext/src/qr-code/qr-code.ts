import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type QrLevel, encodeQr } from './qr-encode';
import { QrCodeStyle } from './qr-code-style';

/** Attributes for each element, through `pt` (`{ svg: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface QrCodePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  light?: Record<string, unknown>;
  dark?: Record<string, unknown>;
}

const QR_CODE_INSTANCE = new InjectionToken<OxQrCode>('QR_CODE_INSTANCE');

/**
 * A QR code for a link or a short text, drawn as one SVG path: no library, no canvas, no request
 * (`encodeQr`, byte mode, level M by default). Always dark modules on a light card in both themes:
 * phone cameras read light-on-dark codes badly. `size` sets the width (a CSS length); the code keeps
 * its square. `label` is the accessible name and is required; nothing is drawn while `value` is empty
 * or too long for any version (no code rather than a wrong one).
 *
 * ```html
 * <ox-qr-code [value]="link" label="QR code for the invite link" size="9rem" />
 * ```
 */
@Component({
  selector: 'ox-qr-code',
  imports: [Bind],
  template: `
    @if (symbol(); as qr) {
      <svg
        [attr.viewBox]="'0 0 ' + qr.span + ' ' + qr.span"
        role="img"
        [attr.aria-label]="label()"
        shape-rendering="crispEdges"
        [class]="cx('svg')"
        [pBind]="ptm('svg')"
      >
        <rect [class]="cx('light')" [pBind]="ptm('light')" [attr.width]="qr.span" [attr.height]="qr.span" />
        <path [class]="cx('dark')" [pBind]="ptm('dark')" [attr.d]="qr.path" />
      </svg>
    }
  `,
  providers: [QrCodeStyle, { provide: QR_CODE_INSTANCE, useExisting: OxQrCode }, { provide: PARENT_INSTANCE, useExisting: OxQrCode }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[style.width]': 'size()' },
  hostDirectives: [Bind],
})
export class OxQrCode extends BaseComponent<QrCodePassThrough> {
  componentName = 'OxQrCode';
  $pcOxQrCode: OxQrCode | undefined = inject(QR_CODE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(QrCodeStyle);

  /** What the code holds; nothing is drawn while it is empty. */
  readonly value = input.required<string>();
  /** The accessible name (already translated). */
  readonly label = input.required<string>();
  /** Error correction: `M` (15 %, the default) or `L` (7 %, a smaller code). */
  readonly level = input<QrLevel>('M');
  /** The width, a CSS length; without it the `root.width` token (10rem). */
  readonly size = input<string | null>(null);
  /** The light border every scanner needs around the code, in modules. */
  readonly quietZone = input(4);

  protected readonly symbol = computed(() => {
    const value = this.value();
    if (!value) return null;
    try {
      const qr = encodeQr(value, this.level());
      const zone = this.quietZone();
      let path = '';
      qr.modules.forEach((row, y) =>
        row.forEach((dark, x) => {
          if (dark) path += `M${x + zone} ${y + zone}h1v1h-1z`;
        }),
      );
      return { span: qr.size + zone * 2, path };
    } catch {
      return null;
    }
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
