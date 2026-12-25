import { Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { Slider } from '@openng/optimus-ui/slider';
import { Channels } from './channels';
import { clock, shortCount } from './model';
import { scene } from './pictures';
import { Playback } from './playback';
import { Prefs, QUALITIES, type Quality } from './prefs';
import { Timers } from './timers';
import { View } from './view';

/** How sharp the drawn picture is; a real player asks for another stream. */
const BLUR: Readonly<Partial<Record<string, string>>> = { '480p': 'blur(0.8px)', '160p': 'blur(3px)' };

/**
 * A live stream: play, sound, quality, theatre and full screen, and back to now after a pause. In the corner of another page
 * it is `small`. Put your `<video>` where the picture is.
 */
@Component({
  selector: 'ox-live-stream-player',
  imports: [FormsModule, ProgressSpinner, Slider],
  template: `
    @if (prefs.quality() === 'Sound only') {
      <div class="picture sound">@if (playback.playing()) { <i class="pi pi-headphones" aria-hidden="true"></i><span>Only the sound plays</span> }</div>
    } @else {
      <img class="picture" [src]="picture()" [style.filter]="blur()" [alt]="channel().title" />
    }
    <div class="touch" (click)="press($event)" (dblclick)="small() || fullscreen()"></div>
    @if (playback.loading()) {
      <p-progress-spinner ariaLabel="Loading the stream" strokeWidth="4" [style]="{ width: '3rem', height: '3rem' }" />
    } @else if (!playback.playing()) {
      <button type="button" class="big" aria-label="Play" (click)="playback.toggle()"><i class="pi pi-play" aria-hidden="true"></i></button>
    }
    <div class="top">
      @if (small()) {
        <button type="button" class="title" (click)="view.channel(channel().id)">{{ channel().name }}</button>
        <button type="button" aria-label="Close" (click)="playback.close()"><i class="pi pi-times" aria-hidden="true"></i></button>
      } @else {
        <span class="live">Live</span><span>{{ short(channel().viewers) }} watching</span>
        @if (playback.theatre() || playback.full()) { <strong>{{ channel().title }}</strong> }
      }
    </div>
    <div class="bar">
      <button type="button" [attr.aria-label]="playback.playing() ? 'Pause' : 'Play'" [attr.title]="playback.playing() ? 'Pause (k)' : 'Play (k)'" (click)="playback.toggle()"><i [class]="playback.playing() ? 'pi pi-pause' : 'pi pi-play'" aria-hidden="true"></i></button>
      <button type="button" [attr.aria-label]="playback.sound() ? 'Sound off' : 'Sound on'" [attr.title]="playback.sound() ? 'Sound off (m)' : 'Sound on (m)'" (click)="playback.toggleMuted()"><i [class]="playback.sound() ? (playback.sound() < 50 ? 'pi pi-volume-down' : 'pi pi-volume-up') : 'pi pi-volume-off'" aria-hidden="true"></i></button>
      @if (!small()) {
        <p-slider ariaLabel="Volume" [ngModel]="playback.sound()" (ngModelChange)="playback.setVolume($event)" />
        @if (playback.behind()) {
          <button type="button" class="words" (click)="playback.catchUp()">{{ back() }} behind · Go to live</button>
        } @else {
          <span class="since">{{ since() }}</span>
        }
      }
      <span class="grow"></span>
      @if (small()) {
        <button type="button" aria-label="Back to the channel" title="Back to the channel" (click)="view.channel(channel().id)"><i class="pi pi-window-maximize" aria-hidden="true"></i></button>
      } @else {
        <button type="button" class="words clip" aria-label="Make a clip" title="Make a clip (c)" (click)="clip()"><i class="pi pi-video" aria-hidden="true"></i><span>Clip</span></button>
        <button #cog type="button" aria-haspopup="menu" [attr.aria-expanded]="choosing()" [attr.aria-label]="'Quality, ' + prefs.quality()" title="Quality" (click)="choosing.set(!choosing())"><i class="pi pi-cog" aria-hidden="true"></i></button>
        <button type="button" class="theatre" [attr.aria-pressed]="playback.theatre()" aria-label="Theatre" [attr.title]="playback.theatre() ? 'Leave theatre (t)' : 'Theatre (t)'" (click)="playback.theatre.set(!playback.theatre())"><i class="pi pi-arrows-h" aria-hidden="true"></i></button>
        <button type="button" [attr.aria-label]="playback.full() ? 'Leave full screen' : 'Full screen'" [attr.title]="playback.full() ? 'Leave full screen (f)' : 'Full screen (f)'" (click)="fullscreen()"><i [class]="playback.full() ? 'pi pi-window-minimize' : 'pi pi-expand'" aria-hidden="true"></i></button>
      }
    </div>
    @if (choosing()) {
      <div class="qualities" role="menu" aria-label="Quality" (keydown)="walk($event)" (focusout)="lost($event)">
        @for (quality of qualities; track quality) {
          <button type="button" role="menuitemradio" [attr.aria-checked]="quality === prefs.quality()" (click)="choose(quality)"><i [class]="quality === prefs.quality() ? 'pi pi-check' : 'pi'" aria-hidden="true"></i>{{ quality }}</button>
        }
      </div>
    }
  `,
  host: {
    role: 'region',
    '[attr.aria-label]': "'Stream of ' + channel().name",
    '[class.small]': 'small()',
    '[class.quiet]': 'quiet()',
    '(pointermove)': 'wake()',
    '(focusin)': 'wake()',
    '(pointerleave)': 'leave()',
    '(document:fullscreenchange)': 'changed()',
    '(document:keydown)': 'keys($event)',
  },
  styles: `
    :host { position: relative; display: block; aspect-ratio: 16 / 9; background: #000; color: #fff; overflow: hidden; }
    :host(:fullscreen) { aspect-ratio: auto; }
    .picture { display: block; width: 100%; height: 100%; object-fit: contain; }
    .sound { display: grid; place-content: center; justify-items: center; gap: 0.75rem; }
    .sound i { font-size: 2.5rem; }
    .touch { position: absolute; inset: 0; }
    p-progress-spinner, .big { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
    .top, .bar { position: absolute; inset-inline: 0; display: flex; align-items: center; gap: 0.25rem; padding: 0.5rem 0.75rem; transition: opacity 0.2s; }
    .top { top: 0; gap: 0.625rem; padding-block: 0.75rem 2rem; background: linear-gradient(rgb(0 0 0 / 0.6), transparent); font-size: 0.875rem; pointer-events: none; }
    .top button { pointer-events: auto; }
    .top strong { overflow: hidden; font-size: 1rem; text-overflow: ellipsis; white-space: nowrap; }
    .bar { bottom: 0; padding-top: 2rem; background: linear-gradient(transparent, rgb(0 0 0 / 0.7)); pointer-events: none; }
    .bar > * { pointer-events: auto; }
    :host(.quiet) { cursor: none; }
    :host(.quiet) :is(.top, .bar) { opacity: 0; }
    .live { padding: 0.125rem 0.5rem; border-radius: 4px; background: var(--p-red-600); font-weight: 600; }
    button { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; min-width: 2.25rem; height: 2.25rem; padding: 0 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; white-space: nowrap; cursor: pointer; }
    button:hover { background: rgb(255 255 255 / 0.18); }
    button:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
    button[aria-pressed='true'] { background: rgb(255 255 255 / 0.25); }
    .big { width: 4.5rem; height: 4.5rem; border-radius: 50%; background: rgb(0 0 0 / 0.55); }
    .big:hover { background: rgb(0 0 0 / 0.75); }
    .big i { font-size: 1.5rem; }
    p-slider { width: 5rem; margin: 0 0.75rem 0 0.5rem; }
    .since { font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    .grow { flex: 1; pointer-events: none; }
    .qualities { position: absolute; z-index: 1; right: 0.75rem; bottom: 3.25rem; display: grid; min-width: 9rem; padding: 0.25rem; border-radius: var(--p-content-border-radius); background: rgb(0 0 0 / 0.85); }
    .qualities button { justify-content: flex-start; }
    .qualities i { width: 1rem; font-size: 0.75rem; }
    :host(.small) .top { justify-content: space-between; padding: 0.25rem 0.25rem 1rem; }
    :host(.small) .bar { padding: 1rem 0.25rem 0.25rem; }
    :host(.small) .big { width: 3rem; height: 3rem; }
    :host(.small) .big i { font-size: 1rem; }
    .title { overflow: hidden; font-weight: 600; text-overflow: ellipsis; }
    @media (max-width: 62rem) { .theatre { display: none; } }
    @media (max-width: 30rem) { p-slider, .clip span { display: none; } .bar { padding-inline: 0.25rem; } }
  `,
})
export class Player {
  protected readonly playback = inject(Playback);
  protected readonly prefs = inject(Prefs);
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  private readonly timers = inject(Timers);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly channelId = input.required<string>();
  readonly small = input(false);
  private readonly cog = viewChild<ElementRef<HTMLElement>>('cog');
  protected readonly short = shortCount;
  protected readonly channel = computed(() => this.channels.of(this.channelId()));
  protected readonly picture = computed(() => scene(this.channels.category(this.channel().categoryId).scene, this.channel().hue, this.playback.playing()));
  protected readonly blur = computed(() => (this.playback.loading() ? 'blur(12px)' : (BLUR[this.prefs.quality()] ?? null)));
  protected readonly back = computed(() => clock(this.playback.behind()));
  protected readonly since = computed(() => `${Math.floor(this.channel().minutes / 60) ? `${Math.floor(this.channel().minutes / 60)} h ` : ''}${this.channel().minutes % 60} min`);
  protected readonly qualities = QUALITIES;
  /** The list of qualities is open: inside the player, so it is there in full screen too. */
  protected readonly choosing = signal(false);
  /** The controls went away: nobody touched them for a while. */
  protected readonly quiet = signal(false);
  private readonly stop = signal<(() => void) | undefined>(undefined);

  constructor() {
    effect(() => {
      if (this.choosing()) setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.qualities [aria-checked=true]')?.focus());
    });
    effect(() => {
      if (!this.playback.playing()) this.quiet.set(false);
      else untracked(() => this.rest());
    });
  }

  protected wake(): void {
    this.quiet.set(false);
    this.rest();
  }

  protected leave(): void {
    this.quiet.set(this.playback.playing() && !this.choosing());
  }

  protected choose(quality: Quality): void {
    this.prefs.quality.set(quality);
    this.choosing.set(false);
    this.cog()?.nativeElement.focus();
  }

  protected walk(event: KeyboardEvent): void {
    const all = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.qualities button')];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) all[(all.indexOf(event.target as HTMLElement) + step + all.length) % all.length].focus();
    else if (event.key === 'Escape') {
      this.choosing.set(false);
      this.cog()?.nativeElement.focus();
    } else return;
    event.preventDefault();
  }

  /** Closes when you go somewhere else; the button itself closes it too. */
  protected lost(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (!(event.currentTarget as HTMLElement).contains(to) && to !== this.cog()?.nativeElement) this.choosing.set(false);
  }

  /** A mouse pauses; a finger shows the controls first. */
  protected press(event: MouseEvent): void {
    const touch = (event as PointerEvent).pointerType === 'touch';
    if (this.small() && !touch) this.view.channel(this.channelId());
    else if (touch) this.wake();
    else this.playback.toggle();
  }

  protected clip(): void {
    if (this.playback.full()) this.fullscreen();
    this.view.dialog.set({ kind: 'clip', channelId: this.channelId() });
  }

  protected fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else this.host.nativeElement.requestFullscreen?.().catch(() => this.view.say('Your browser does not allow full screen here'));
  }

  protected changed(): void {
    this.playback.full.set(document.fullscreenElement === this.host.nativeElement);
  }

  protected keys(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (this.small() || this.view.dialog() || event.ctrlKey || event.metaKey || event.altKey || target.closest?.('input, textarea, [contenteditable], [role=menu], [role=slider], [role=combobox]')) return;
    const run = { k: () => this.playback.toggle(), m: () => this.playback.toggleMuted(), t: () => this.playback.theatre.update((on) => !on), f: () => this.fullscreen(), c: () => this.clip() }[event.key.toLowerCase()];
    if (run) {
      event.preventDefault();
      run();
    } else if (event.key === 'Escape' && !event.defaultPrevented) this.playback.theatre.set(false);
  }

  private rest(): void {
    this.stop()?.();
    this.stop.set(this.timers.after(3000, () => {
      const keyboard = this.host.nativeElement.querySelector('.bar :focus-visible');
      this.quiet.set(this.playback.playing() && !keyboard && !this.choosing());
    }));
  }
}
