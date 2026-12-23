import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, effect, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonDirective, ButtonModule } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { map } from 'rxjs';
import {
  type AnnouncementStorage,
  type AnnouncementTime,
  announcementStorageKey,
  isAnnouncementDismissed,
  isAnnouncementInWindow,
  nextAnnouncementBoundary,
  rememberAnnouncementDismissal,
} from './announcement-model';
import { AnnouncementStyle } from './announcement-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AnnouncementPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  message?: Record<string, unknown>;
  content?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  copy?: Record<string, unknown>;
  title?: Record<string, unknown>;
  text?: Record<string, unknown>;
  action?: Record<string, unknown>;
  close?: Record<string, unknown>;
}

/** The text it speaks, a key of Optimus's `translation.aria`: the name of the close button. */
export const ANNOUNCEMENT_TRANSLATION_KEYS = { close: 'oxAnnouncementClose' } as const;

const DEFAULT_TEXTS = { close: 'Dismiss' };

/** How serious it is; the colours and the icon follow. */
export type AnnouncementSeverity = 'info' | 'success' | 'warn' | 'error';

const ICONS: Readonly<Record<AnnouncementSeverity, string>> = { info: 'pi pi-info-circle', success: 'pi pi-check-circle', warn: 'pi pi-exclamation-triangle', error: 'pi pi-times-circle' };

/**
 * Where "closed" is remembered. `browser`: in this browser, for this `id` (the notice stays closed
 * after a reload, and a new `id` shows again). `page`: nowhere; the page listens to `onDismiss` and
 * answers with `dismissed`.
 */
export type AnnouncementMemory = 'browser' | 'page';

/** What `onAction` and `onDismiss` carry. */
export interface AnnouncementActionEvent {
  /** The action's address, `null` for a button. */
  readonly href: string | null;
  /** Call `preventDefault()` to follow the link yourself (a router). */
  readonly originalEvent: Event;
}

/** What a content template gets: the notice's own words. */
export interface AnnouncementContentContext {
  readonly $implicit: { readonly title: string; readonly message: string; readonly severity: AnnouncementSeverity };
}

/** Draws the words of the notice in place of the title and message. The icon, the action and the close button stay. */
@Directive({ selector: 'ng-template[oxAnnouncementContent]' })
export class OxAnnouncementContent {
  readonly template = inject<TemplateRef<AnnouncementContentContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxAnnouncementContent, context: unknown): context is AnnouncementContentContext {
    void context;
    return true;
  }
}

/** Where `browser` memory is kept: `localStorage` where there is one (provide your own to keep it elsewhere, or `null` for nowhere). */
export const OX_ANNOUNCEMENT_STORAGE = new InjectionToken<AnnouncementStorage | null>('OX_ANNOUNCEMENT_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

const ANNOUNCEMENT_INSTANCE = new InjectionToken<OxAnnouncement>('ANNOUNCEMENT_INSTANCE');

/**
 * A notice for a period: a title and a message with a severity, shown from `from` until `until`
 * (both optional), with an optional action (a link, or a button) and a close button. Who remembers
 * the close is your choice: by default the browser, per `id`; or the page, through `onDismiss` and
 * `dismissed`. The window opens and closes by itself while the page is open.
 *
 * ```html
 * <ox-announcement id="maintenance-nov" title="Maintenance" message="The app is read-only on Sunday." severity="warn" until="2026-11-09T06:00:00Z" />
 * ```
 */
@Component({
  selector: 'ox-announcement',
  imports: [Bind, ButtonModule, ButtonDirective, Message, NgTemplateOutlet],
  template: `
    @if (visible()) {
      <p-message [styleClass]="cx('message')" [severity]="severity()" size="small" [attr.role]="severity() === 'error' ? 'alert' : 'status'">
        <div [class]="cx('content')" [pBind]="ptm('content')">
          <i [class]="cx('icon') + ' ' + icon()" [pBind]="ptm('icon')" aria-hidden="true"></i>
          <div [class]="cx('copy')" [pBind]="ptm('copy')">
            @if (ownContent(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: { title: title(), message: message(), severity: severity() } }" />
            } @else {
              @if (title()) {
                <strong [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</strong>
              }
              @if (message()) {
                <span [class]="cx('text')" [pBind]="ptm('text')">{{ message() }}</span>
              }
            }
          </div>
          @if (actionLabel()) {
            @if (href(); as address) {
              <a pButton [text]="true" severity="secondary" size="small" [class]="cx('action')" [attr.href]="address" [attr.target]="target()" [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null" (click)="act($event, address)">{{ actionLabel() }}</a>
            } @else {
              <button pButton type="button" [text]="true" severity="secondary" size="small" [class]="cx('action')" (click)="act($event, null)">{{ actionLabel() }}</button>
            }
          }
          @if (dismissible()) {
            <p-button [autofocus]="false" [buttonProps]="noAutofocus" type="button" icon="pi pi-times" severity="secondary" [text]="true" [rounded]="true" size="small" [styleClass]="cx('close')" [pt]="{ root: ptm('close') }" [ariaLabel]="texts().close" (onClick)="dismiss($event)" />
          }
        </div>
      </p-message>
    }
  `,
  providers: [AnnouncementStyle, { provide: ANNOUNCEMENT_INSTANCE, useExisting: OxAnnouncement }, { provide: PARENT_INSTANCE, useExisting: OxAnnouncement }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxAnnouncement extends BaseComponent<AnnouncementPassThrough> {
  componentName = 'OxAnnouncement';
  $pcOxAnnouncement: OxAnnouncement | undefined = inject(ANNOUNCEMENT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AnnouncementStyle);

  /** What the notice is, stable: change it when the notice changes, so a viewer who closed the old one sees the new. Names the remembered "closed". */
  readonly id = input('');
  /** The bold first words. */
  readonly title = input('');
  /** The notice itself. */
  readonly message = input('');
  /** How serious it is. */
  readonly severity = input<AnnouncementSeverity>('info');
  /** The first moment it shows (ISO 8601, epoch milliseconds or a `Date`); none means it already does. A time that cannot be read hides the notice. */
  readonly from = input<AnnouncementTime | null>(null);
  /** The first moment it no longer shows; none means it never ends. */
  readonly until = input<AnnouncementTime | null>(null);
  /** The clock in epoch milliseconds, for a demo or a test; the real one by default. */
  readonly now = input<number | null>(null);
  /** Whether it has a close button. Without one it shows for the whole period. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Who remembers the close: the `browser` (by default) or the `page`. */
  readonly remember = input<AnnouncementMemory>('browser');
  /** Prefix of the remembered key, to keep two apps on one address apart. */
  readonly storageNamespace = input('');
  /** The whole key `browser` memory uses, for a name of your own; by default it is made of `storageNamespace` and `id`. */
  readonly storageKey = input<string | null>(null);
  /** The page's answer: `true` keeps it closed (a page that remembers it in its own way). A notice closed here opens again when this or the `id` changes. */
  readonly dismissed = input(false, { transform: booleanAttribute });
  /** The action's words (already translated); none means no action. */
  readonly actionLabel = input('');
  /** The action's address: a link when given, a button when not. */
  readonly href = input<string | null>(null);
  /** The link's target (`_blank` also gets `rel="noopener noreferrer"`). */
  readonly target = input<string | null>(null);
  /** `oxAnnouncementContent` as an input, for a wrapper that passes its own content on. */
  readonly contentTemplate = input<TemplateRef<AnnouncementContentContext> | null>(null);

  /** The action was pressed. Call `originalEvent.preventDefault()` to take over the link. */
  readonly onAction = output<AnnouncementActionEvent>();
  /** The viewer closed it. With `remember="page"` this is where you remember it. */
  readonly onDismiss = output<string>();

  private readonly storage = inject(OX_ANNOUNCEMENT_STORAGE);
  private readonly contentSlot = contentChild(OxAnnouncementContent);
  /** Optimus writes `autofocus` on every button unless told not to, and a notice on top of a page would then take the focus. */
  protected readonly noAutofocus = { autofocus: false };
  protected readonly icon = computed(() => ICONS[this.severity()]);
  protected readonly ownContent = computed(() => this.contentTemplate() ?? this.contentSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** Closed in this visit; it starts again when the page's answer or the notice changes. */
  private readonly closed = linkedSignal(() => {
    this.id();
    return this.dismissed();
  });
  /** Bumped when the window opens or closes. */
  private readonly clock = signal(0);
  private readonly key = computed(() => this.storageKey() ?? announcementStorageKey(this.id(), this.storageNamespace()));
  /** Whether it shows now: in its period, not closed. */
  protected readonly visible = computed(() => {
    this.clock();
    if (this.closed()) return false;
    if (!isAnnouncementInWindow(this.from(), this.until(), this.now() ?? Date.now())) return false;
    return !(this.dismissible() && this.remember() === 'browser' && this.id() && isAnnouncementDismissed(this.storage, this.key()));
  });

  constructor() {
    super();
    effect((onCleanup) => {
      this.clock();
      const now = this.now() ?? Date.now();
      const boundary = nextAnnouncementBoundary(this.from(), this.until(), now);
      if (boundary === null) return;
      const timer = setTimeout(() => this.clock.update((value) => value + 1), Math.min(boundary - now, 2_147_000_000));
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Closes it, as the close button does. */
  dismiss(event?: Event): void {
    void event;
    if (!this.dismissible()) return;
    this.closed.set(true);
    if (this.remember() === 'browser' && this.id()) rememberAnnouncementDismissal(this.storage, this.key());
    this.onDismiss.emit(this.id());
  }

  protected act(event: Event, href: string | null): void {
    this.onAction.emit({ href, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { close: aria[ANNOUNCEMENT_TRANSLATION_KEYS.close] ?? DEFAULT_TEXTS.close };
  }
}

/** Everything of `ox-announcement`, for a standalone component's `imports`. */
export const OX_ANNOUNCEMENT_IMPORTS = [OxAnnouncement, OxAnnouncementContent] as const;
