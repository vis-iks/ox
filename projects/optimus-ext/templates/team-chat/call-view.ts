import { Component, computed, inject, input, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { ME } from './model';
import { Face } from './parts';
import { Places } from './places';
import { Voice } from './voice';

/** A voice channel or a call: a tile per person and per shared screen. A press makes one large. */
@Component({
  selector: 'ox-team-chat-call',
  imports: [ButtonModule, Face, Tooltip],
  template: `
    @if (large(); as tile) {
      <div class="large"><button type="button" class="tile screen" [attr.aria-label]="'Make ' + tile.label + ' small'" (click)="focused.set(null)">
        @if (tile.picture) {<img [src]="tile.picture" alt="" />} @else {<ox-team-chat-face [id]="tile.id" size="6rem" [class.speaks]="speaks(tile.id)" />}
        <span class="name">{{ tile.label }}</span>
      </button></div>
    }
    <div class="tiles" [class.strip]="large()">
      @for (tile of small(); track tile.key) {
        <button type="button" class="tile" [class.screen]="tile.picture" [class.speaks]="!tile.picture && speaks(tile.id)" [attr.aria-label]="'Make ' + tile.label + ' large'" (click)="focused.set(tile.key)">
          @if (tile.picture) {<img [src]="tile.picture" alt="" />} @else {<ox-team-chat-face [id]="tile.id" [size]="large() || strip() ? '2.75rem' : '4.5rem'" />}
          <span class="name">@if (!tile.picture && silent(tile.id)) {<i class="pi pi-volume-off" role="img" aria-label="Microphone off"></i>}{{ tile.label }}</span>
        </button>
      } @empty {
        @if (!large()) {
          <p>{{ voice.connecting() && here() ? 'Connecting …' : 'Nobody is here yet. Join, and the others see you.' }}</p>
        }
      }
    </div>
    <div class="bar" role="toolbar" aria-label="Your call">
      @if (here()) {
        <p-button [rounded]="true" [severity]="voice.muted() ? 'danger' : 'secondary'" [icon]="voice.muted() ? 'pi pi-volume-off' : 'pi pi-microphone'" [ariaLabel]="voice.muted() ? 'Turn your microphone on' : 'Turn your microphone off'" [pTooltip]="voice.muted() ? 'Turn your microphone on' : 'Turn your microphone off'" tooltipPosition="top" (onClick)="voice.toggleMuted()" />
        <p-button [rounded]="true" [severity]="voice.deafened() ? 'danger' : 'secondary'" icon="pi pi-headphones" [ariaLabel]="voice.deafened() ? 'Hear everybody again' : 'Hear nobody'" [pTooltip]="voice.deafened() ? 'Hear everybody again' : 'Hear nobody'" tooltipPosition="top" (onClick)="voice.toggleDeafened()" />
        <p-button [rounded]="true" [severity]="voice.sharing() ? 'primary' : 'secondary'" icon="pi pi-desktop" [ariaLabel]="voice.sharing() ? 'Stop sharing' : 'Share your screen'" [pTooltip]="voice.sharing() ? 'Stop sharing' : 'Share your screen'" tooltipPosition="top" (onClick)="share()" />
        <p-button [rounded]="true" severity="danger" icon="pi pi-phone" label="Leave" (onClick)="leave()" />
      } @else {
        <p-button [rounded]="true" icon="pi pi-volume-up" label="Join" (onClick)="voice.join(roomId())" />
      }
    </div>
  `,
  host: { '[class.compact]': 'strip()' },
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; background: var(--p-content-hover-background); }
    :host(.compact) { flex: none; border-bottom: 1px solid var(--p-content-border-color); }
    .tiles { display: grid; flex: 1; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); grid-auto-rows: minmax(10rem, 1fr); gap: 0.75rem; align-content: center; box-sizing: border-box; width: 100%; max-width: 72rem; margin: 0 auto; padding: 1rem; overflow-y: auto; }
    .strip { display: flex; flex: none; justify-content: center; max-width: none; overflow: auto hidden; }
    .strip .tile { flex: 0 0 10rem; height: 6.5rem; }
    .strip .tile:not(.screen), :host(.compact) .tile:not(.screen) { box-sizing: border-box; padding-bottom: 1.75rem; }
    :host(.compact) .tiles { display: flex; justify-content: center; padding-bottom: 0; }
    :host(.compact) .tile { flex: 0 1 11rem; min-width: 7rem; height: 7rem; }
    .large { display: flex; flex: 1; min-height: 0; padding: 1rem 1rem 0; }
    .large .tile { flex: 1; }
    :host(.compact) .large .tile { flex: 1; height: 16rem; }
    .tile { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; padding: 0; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-xl); background: var(--p-content-background); color: inherit; font: inherit; cursor: pointer; }
    .tile.speaks { border-color: var(--p-green-500); box-shadow: 0 0 0 1px var(--p-green-500); }
    ox-team-chat-face.speaks { border-radius: 50%; box-shadow: 0 0 0 3px var(--p-green-500); }
    .tile:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
    .name { position: absolute; bottom: 0.5rem; left: 0.5rem; display: flex; align-items: center; gap: 0.375rem; max-width: calc(100% - 1rem); box-sizing: border-box; padding: 0.125rem 0.5rem; overflow: hidden; border-radius: var(--p-border-radius-md); background: color-mix(in srgb, var(--p-content-background), transparent 10%); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
    .name .pi { color: var(--p-red-500); font-size: 0.8125rem; }
    p { grid-column: 1 / -1; margin: auto; color: var(--p-text-muted-color); }
    .bar { display: flex; flex: none; justify-content: center; gap: 0.5rem; padding: 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
    :host(.compact) .bar { margin-top: 1rem; }
  `,
})
export class CallView {
  protected readonly voice = inject(Voice);
  private readonly places = inject(Places);
  readonly roomId = input.required<string>();
  /** Low, above a conversation. */
  readonly strip = input(false);
  protected readonly focused = signal<string | null>(null);
  protected readonly here = computed(() => this.voice.roomId() === this.roomId());
  private readonly tiles = computed(() =>
    this.voice.peopleIn(this.roomId()).flatMap((id) => {
      const { name } = this.places.person(id);
      const screen = this.voice.screens()[id];
      return [{ key: id, id, label: name, picture: '' }, ...(screen ? [{ key: `screen-${id}`, id, label: id === ME ? screen.title : `${name}: ${screen.title}`, picture: screen.picture }] : [])];
    }),
  );
  protected readonly large = computed(() => this.tiles().find((tile) => tile.key === this.focused()) ?? null);
  protected readonly small = computed(() => this.tiles().filter((tile) => tile !== this.large()));

  protected speaks(id: string): boolean {
    return this.here() && this.voice.speaking() === id;
  }

  protected silent(id: string): boolean {
    return id === ME ? this.voice.muted() : this.voice.silent().includes(id);
  }

  protected share(): void {
    const on = !this.voice.sharing();
    this.voice.share(on);
    this.focused.set(on ? `screen-${ME}` : null);
  }

  protected leave(): void {
    this.voice.leave();
    this.focused.set(null);
  }
}
