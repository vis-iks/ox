import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, Injector, ViewEncapsulation, afterNextRender, booleanAttribute, computed, effect, inject, input, linkedSignal, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { TimesIcon } from '@openng/optimus-ui/icons/times';
import { map } from 'rxjs';
import { SnackbarStyle } from './snackbar-style';

/** What just happened, and what somebody can do about it. */
export interface SnackbarMessage {
  readonly text: string;
  /** One thing to do about it: undo it, look at it, try again. */
  readonly action?: { readonly label: string; readonly run: () => void };
  /** How long this one stays, in ms, when that is not the `life` of the snackbar; 0 leaves it. */
  readonly life?: number;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SnackbarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  text?: Record<string, unknown>;
}

const SNACKBAR_INSTANCE = new InjectionToken<OxSnackbar>('SNACKBAR_INSTANCE');

/**
 * One short message at the bottom of the window: what just happened, with a button to undo it. It goes by
 * itself after a while, and waits as long as the pointer or the focus is on it. A new message takes the
 * place of the last one. Use Optimus's toast for news that comes by itself, and for several at once.
 *
 * ```html
 * <ox-snackbar [(message)]="message" />
 * ```
 * ```ts
 * this.message.set({ text: 'Moved to the bin', action: { label: 'Undo', run: () => this.restore(item) } });
 * ```
 *
 * It lies over the whole window. To keep it in a part of the page, give that part `position: relative` and the
 * snackbar `position: absolute`.
 */
@Component({
  selector: 'ox-snackbar',
  imports: [Bind, Button, TimesIcon],
  template: `
    @for (own of shown(); track own.turn) {
      @let message = own.message;
      <div [class]="cx('bar')" [pBind]="ptm('bar')" (pointerenter)="pointed.set(true)" (pointerleave)="pointed.set(false)" (focusin)="enter($event)" (focusout)="focused.set(false)">
        <span [class]="cx('text')" [pBind]="ptm('text')">{{ message.text }}</span>
        @if (message.action; as action) {
          <p-button size="small" [text]="true" [autofocus]="false" [styleClass]="cx('action')" [label]="action.label" (onClick)="close(); action.run()" />
        }
        @if (closable()) {
          <p-button size="small" severity="secondary" [text]="true" [autofocus]="false" [styleClass]="cx('close')" [ariaLabel]="closeLabel()" (onClick)="close()">
            <ng-template #icon><svg data-p-icon="times" aria-hidden="true" /></ng-template>
          </p-button>
        }
      </div>
    }
  `,
  providers: [SnackbarStyle, { provide: SNACKBAR_INSTANCE, useExisting: OxSnackbar }, { provide: PARENT_INSTANCE, useExisting: OxSnackbar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'status' },
  hostDirectives: [Bind],
})
export class OxSnackbar extends BaseComponent<SnackbarPassThrough> {
  componentName = 'OxSnackbar';
  $pcOxSnackbar: OxSnackbar | undefined = inject(SNACKBAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SnackbarStyle);

  /** What it says, `null` for nothing; two-way, because it takes the message away itself. */
  readonly message = model<SnackbarMessage | null>(null);
  /** How long a message stays, in ms; 0 leaves it until somebody closes it. */
  readonly life = input(7000);
  /** Shows a button that closes it. */
  readonly closable = input(true, { transform: booleanAttribute });

  private readonly turn = linkedSignal<SnackbarMessage | null, number>({ source: this.message, computation: (_, before) => (before?.value ?? 0) + 1 });
  /** A list of one, so that each message is a new element: a screen reader says it again, also the same words twice. */
  protected readonly shown = computed(() => (this.message() ? [{ message: this.message()!, turn: this.turn() }] : []));
  protected readonly pointed = linkedSignal({ source: this.message, computation: () => false });
  protected readonly focused = linkedSignal({ source: this.message, computation: () => false });
  protected readonly closeLabel = toSignal(this.config.translationObserver.pipe(map(() => this.config.translation.aria?.close)), { initialValue: this.config.translation.aria?.close });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rendered = inject(Injector);
  /** Where the focus was before it came here. */
  private readonly before = signal<HTMLElement | null>(null);

  constructor() {
    super();
    effect((onCleanup) => {
      const life = this.message() ? (this.message()!.life ?? this.life()) : 0;
      if (!life || this.pointed() || this.focused()) return;
      const timer = setTimeout(() => this.message.set(null), life);
      onCleanup(() => clearTimeout(timer));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected enter({ relatedTarget }: FocusEvent): void {
    if (relatedTarget instanceof HTMLElement && !this.element.contains(relatedTarget)) this.before.set(relatedTarget);
    this.focused.set(true);
  }
  /** Takes the message away, and gives the focus back to where it was, unless the action takes it elsewhere. */
  protected close(): void {
    const before = this.before();
    this.before.set(null);
    this.message.set(null);
    afterNextRender(() => { if (before?.isConnected && this.document.activeElement === this.document.body) before.focus(); }, { injector: this.rendered });
  }
}
