import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { siteOf } from './link-preview-model';
import { LinkPreviewStyle } from './link-preview-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LinkPreviewPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  link?: Record<string, unknown>;
  image?: Record<string, unknown>;
  body?: Record<string, unknown>;
  site?: Record<string, unknown>;
  title?: Record<string, unknown>;
  description?: Record<string, unknown>;
}

/** The text it speaks, a key of Optimus's `translation.aria`: `close` (`{title}`). */
export const LINK_PREVIEW_TRANSLATION_KEYS = { close: 'oxLinkPreviewClose' } as const;
const DEFAULT_CLOSE = 'Remove the preview of {title}';

const LINK_PREVIEW_INSTANCE = new InjectionToken<OxLinkPreview>('LINK_PREVIEW_INSTANCE');

/**
 * The page behind a link as a small card: its site, title, a line or two and a picture. For under a
 * message, a comment or a post with a link in it. It fetches nothing: your server reads the page
 * (its Open Graph tags) and you pass on what it found. The link opens in a new tab.
 *
 * ```html
 * <ox-link-preview href="https://example.com/post" title="How we moved" description="Three weeks, two vans." [image]="url" />
 * ```
 */
@Component({
  selector: 'ox-link-preview',
  imports: [Bind, Button],
  template: `
    <a [class]="cx('link')" [pBind]="ptm('link')" [href]="href()" target="_blank" rel="noopener noreferrer">
      @if (image(); as src) {
        <img [class]="cx('image')" [pBind]="ptm('image')" [src]="src" alt="" loading="lazy" />
      }
      <span [class]="cx('body')" [pBind]="ptm('body')">
        <span [class]="cx('site')" [pBind]="ptm('site')">{{ shownSite() }}</span>&ngsp;
        <span [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</span>&ngsp;
        @if (description()) {
          <span [class]="cx('description')" [pBind]="ptm('description')">{{ description() }}</span>
        }
      </span>
    </a>
    @if (closable()) {
      <p-button type="button" size="small" severity="secondary" icon="pi pi-times" [text]="layout() === 'row' || !image()" [rounded]="true" [class]="cx('close')" [ariaLabel]="closeText().replace('{title}', title())" (onClick)="onClose.emit()" />
    }
  `,
  providers: [LinkPreviewStyle, { provide: LINK_PREVIEW_INSTANCE, useExisting: OxLinkPreview }, { provide: PARENT_INSTANCE, useExisting: OxLinkPreview }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxLinkPreview extends BaseComponent<LinkPreviewPassThrough> {
  componentName = 'OxLinkPreview';
  $pcOxLinkPreview: OxLinkPreview | undefined = inject(LINK_PREVIEW_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LinkPreviewStyle);

  /** The page's address. */
  readonly href = input.required<string>();
  /** The page's title. */
  readonly title = input.required<string>();
  /** The site's name; without it, its address without `www`. */
  readonly site = input<string | null>(null);
  /** What the page is about; two lines of it are shown. */
  readonly description = input<string | null>(null);
  /** The address of the page's picture. */
  readonly image = input<string | null>(null);
  /** `row` has a small picture beside the text, `stack` a wide one above it. */
  readonly layout = input<'row' | 'stack'>('row');
  /** Shows a button to take the preview away, for whoever wrote the link. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** The button was pressed. */
  readonly onClose = output<void>();

  protected readonly shownSite = computed(() => this.site() ?? siteOf(this.href()));
  protected readonly closeText = toSignal(this.config.translationObserver.pipe(map(() => this.readClose())), { initialValue: this.readClose() });

  private readClose(): string {
    const own = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return own[LINK_PREVIEW_TRANSLATION_KEYS.close] ?? DEFAULT_CLOSE;
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
