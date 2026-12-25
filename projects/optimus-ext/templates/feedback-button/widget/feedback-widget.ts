import { A11yModule } from '@angular/cdk/a11y';
import { Component, ElementRef, afterRenderEffect, booleanAttribute, computed, effect, inject, input, model, untracked, viewChild } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { Camera } from './camera';
import { CheckView } from './check-view';
import { DoneView } from './done-view';
import { Draft } from './draft';
import { DrawDialog } from './draw-dialog';
import { ErrorLog } from './facts';
import { FormView } from './form-view';
import { MineView } from './mine-view';
import { type Answers, type FeedbackApi, type FeedbackSetup, type KindId, SETUP } from './model';
import { SentView } from './sent-view';
import { Pointer } from './pointer';
import { StartView } from './start-view';

/**
 * A button for any page, that opens a form to report a problem, ask for something, or ask how it works.
 * Put it once at the end of your app and give it an `api` that talks to your server:
 *
 *     <ox-feedback-widget #feedback [api]="feedbackApi" [page]="router.url" [more]="{ Version: version }" />
 *
 * Open it from a menu with `feedback.start()`, and from a message about something that failed with
 * `feedback.start('problem', { happened: 'The export failed' })`. This folder is all it needs.
 */
@Component({
  selector: 'ox-feedback-widget',
  imports: [A11yModule, Badge, Button, CheckView, DoneView, DrawDialog, FormView, MineView, SentView, Pointer, StartView],
  providers: [Camera, Draft, ErrorLog],
  template: `
    @let own = setup();
    @if (own.place !== 'none' && !camera.away() && !draft.drawing() && !(open() && (screen.phone() || own.place === 'edge'))) {
      <div class="button" [class]="own.place">
        <p-button #button [severity]="own.colour === 'primary' ? 'primary' : own.colour" [rounded]="own.place !== 'edge'" [icon]="open() ? 'pi pi-times' : own.icon" [label]="open() ? '' : own.label" [ariaLabel]="open() ? 'Close ' + name() : name() + (news() ? ', ' + news() + ' with news' : '')" [ariaExpanded]="open()" ariaHasPopup="dialog" (onClick)="toggle()" />
        @if (news() && !open()) { <p-badge class="news" severity="danger" [value]="news()" aria-hidden="true" /> }
      </div>
    }
    @if (shown()) {
      @if (screen.phone()) { <div class="behind" (click)="open.set(false)"></div> }
      <section class="panel" [class]="screen.phone() ? 'sheet' : own.place" role="dialog" aria-labelledby="feedback-title" [attr.aria-modal]="screen.phone() ? 'true' : null" [cdkTrapFocus]="screen.phone()" (keydown.escape)="$event.stopPropagation(); open.set(false)">
        <header>
          @if (back()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" ariaLabel="Back" title="Back" (onClick)="goBack()" /> }
          <h2 #heading id="feedback-title" tabindex="-1">{{ title() }}</h2>
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" title="Close" (onClick)="open.set(false)" />
        </header>
        <div #body class="body">
          @switch (draft.view()) {
            @case ('form') { <ox-feedback-form [api]="api()" [setup]="own" [page]="page()" [more]="more()" (solved)="finish()" /> }
            @case ('check') { <ox-feedback-check [api]="api()" [setup]="own" /> }
            @case ('done') { <ox-feedback-done (closed)="open.set(false); draft.view.set('start')" /> }
            @case ('mine') { <ox-feedback-mine [api]="api()" /> }
            @case ('one') { <ox-feedback-sent [api]="api()" /> }
            @default { <ox-feedback-start [api]="api()" [setup]="own" /> }
          }
        </div>
      </section>
    }
    @if (draft.pointing()) { <ox-feedback-pointer /> }
    <ox-feedback-draw />
  `,
  styles: `
    :host { display: contents; }
    .button { position: fixed; z-index: 1000; }
    .button.bottom-end { inset: auto 1.5rem 1.5rem auto; }
    .button.bottom-start { inset: auto auto 1.5rem 1.5rem; }
    .button.edge { top: 50%; right: 0; rotate: -90deg; translate: 0 -50%; transform-origin: 100% 100%; }
    .button.edge ::ng-deep button { border-end-start-radius: 0; border-end-end-radius: 0; }
    .button:not(.edge) ::ng-deep button { min-width: 2.75rem; height: 2.75rem; box-shadow: var(--p-overlay-popover-shadow); }
    .news { position: absolute; top: -0.375rem; right: -0.375rem; }
    .edge .news { rotate: 90deg; }
    .panel { position: fixed; display: flex; flex-direction: column; z-index: 1001; box-sizing: border-box; width: 25rem; max-height: min(44rem, 100dvh - 7rem); border: 1px solid var(--p-overlay-modal-border-color); border-radius: var(--p-overlay-modal-border-radius); background: var(--p-overlay-modal-background); color: var(--p-overlay-modal-color); box-shadow: var(--p-overlay-modal-shadow); animation: rise 0.16s ease-out; }
    .panel:is(.bottom-end, .none) { inset: auto 1.5rem 5.25rem auto; }
    .panel.none { bottom: 1.5rem; }
    .panel.bottom-start { inset: auto auto 5.25rem 1.5rem; }
    .panel.edge { top: 50%; right: 1.5rem; translate: 0 -50%; }
    .panel.sheet { inset: auto 0 0; width: auto; max-height: 92dvh; border-width: 1px 0 0; border-end-start-radius: 0; border-end-end-radius: 0; }
    .behind { position: fixed; inset: 0; z-index: 1001; background: var(--p-mask-background); touch-action: none; }
    header { display: flex; align-items: center; gap: 0.25rem; padding: 0.75rem 0.75rem 0.5rem 1.25rem; }
    header:has(p-button:first-child) { padding-inline-start: 0.75rem; }
    h2 { flex: 1; min-width: 0; margin: 0; font-size: 1.125rem; font-weight: 600; outline: none; }
    .body { flex: 1; min-height: 0; padding: 0.25rem 1.25rem 1.25rem; overflow: auto; overscroll-behavior: contain; }
    @keyframes rise { from { opacity: 0; transform: translateY(0.5rem); } }
    @media (prefers-reduced-motion: reduce) { .panel { animation: none; } }
  `,
  host: { 'data-feedback-out': '', '(document:keydown)': 'keys($event)' },
})
export class FeedbackWidget {
  readonly api = input.required<FeedbackApi>();
  readonly setup = input<FeedbackSetup>(SETUP);
  /** Where in the app somebody is. */
  readonly page = input(typeof document === 'undefined' ? '' : document.title);
  /** What only your app knows and helps to solve a problem: the version, who is signed in. */
  readonly more = input<Readonly<Record<string, string>>>({});
  /** The name the draft is kept under in the browser; `null` keeps it only as long as the page is open. */
  readonly keep = input<string | null>('feedback-draft');
  /** Takes the shortcut away for now, for a page with a dialog open. */
  readonly quiet = input(false, { transform: booleanAttribute });
  readonly open = model(false);

  protected readonly draft = inject(Draft);
  protected readonly camera = inject(Camera);
  protected readonly screen = injectScreen();
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly button = viewChild<string, ElementRef<HTMLElement>>('button', { read: ElementRef });
  protected readonly shown = computed(() => this.open() && !this.camera.away() && !this.draft.drawing());
  protected readonly news = computed(() => this.api().mine().filter(({ news }) => news).length);
  protected readonly name = computed(() => this.setup().label || 'Feedback');
  protected readonly back = computed(() => !['start', 'done'].includes(this.draft.view()));
  protected readonly title = computed(() => {
    switch (this.draft.view()) {
      case 'form': return this.draft.kind()?.title ?? '';
      case 'check': return 'Look it over';
      case 'done': return 'It arrived';
      case 'mine': return 'What you sent';
      case 'one': return 'What came of it';
      default: return this.setup().title;
    }
  });

  constructor() {
    effect(() => {
      const place = this.keep();
      untracked(() => this.draft.keepAt(place));
    });
    // A new step begins at its top, with the focus on its heading for who hears the page.
    let before = this.draft.view();
    afterRenderEffect(() => {
      const now = this.draft.view();
      if (this.shown()) this.heading()?.nativeElement.focus({ preventScroll: true });
      if (now !== before) this.body()?.nativeElement.scrollTo({ top: 0 });
      before = now;
    });
    // Closed, the keyboard goes on where it was, or at the button.
    let was: Element | null = null;
    let open = false;
    afterRenderEffect(() => {
      if (this.open() === open) return;
      open = !open;
      if (open) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      const back = was && was !== document.body && was.isConnected ? (was as HTMLElement) : this.button()?.nativeElement.querySelector('button');
      back?.focus({ preventScroll: true });
    });
    effect(() => {
      if (this.open()) was = document.activeElement;
    });
  }

  /** Opens it, at the start or straight at the questions of one kind, with answers that are known already. */
  start(kind?: KindId, answers?: Answers): void {
    if (kind) this.draft.begin(kind, answers);
    else if (this.draft.view() !== 'form') this.draft.view.set('start');
    this.open.set(true);
  }
  /** Opens what somebody sent, or all of it. */
  follow(id?: string): void {
    this.draft.looking.set(id ?? null);
    this.draft.view.set(id ? 'one' : 'mine');
    this.open.set(true);
  }
  protected toggle(): void {
    if (this.open()) this.open.set(false);
    else this.start();
  }
  protected goBack(): void {
    const { view } = this.draft;
    view.set(view() === 'check' ? 'form' : view() === 'one' ? 'mine' : 'start');
  }
  /** Somebody was helped before sending anything. */
  protected finish(): void {
    this.draft.clear();
    this.draft.view.set('start');
    this.open.set(false);
  }
  protected keys(event: KeyboardEvent): void {
    if (!this.setup().keys || this.quiet() || event.key.toLowerCase() !== 'f' || !event.shiftKey || !(event.ctrlKey || event.metaKey) || this.draft.drawing() || this.draft.pointing()) return;
    event.preventDefault();
    this.toggle();
  }
}
