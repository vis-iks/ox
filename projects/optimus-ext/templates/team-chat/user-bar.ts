import { Component, computed, inject } from '@angular/core';
import { ME, PRESENCE } from './model';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';
import { Voice } from './voice';

/** You, at the bottom: the call you are in, your status, your microphone and your settings. */
@Component({
  selector: 'ox-team-chat-you',
  imports: [Face, Tool],
  template: `
    @if (voice.roomId(); as roomId) {
      <section aria-label="The call you are in">
        <button type="button" class="call" (click)="view.go(roomId)">
          <strong><i class="pi pi-wave-pulse" aria-hidden="true"></i>{{ voice.connecting() ? 'Connecting …' : 'Voice connected' }}</strong>
          <span>{{ where() }}</span>
        </button>
        <ox-team-chat-tool icon="pi pi-desktop" [label]="voice.sharing() ? 'Stop sharing' : 'Share your screen'" [on]="voice.sharing()" (click)="voice.share(!voice.sharing())" />
        <ox-team-chat-tool icon="pi pi-phone" label="Leave the call" [danger]="true" (click)="voice.leave()" />
      </section>
    }
    <div class="you">
      <button type="button" class="me" aria-label="Your status" (click)="view.dialog.set({ kind: 'status' })">
        <ox-team-chat-face [id]="me" [presence]="true" />
        <span class="words"><span class="name">{{ places.me().name }}</span><span class="status">{{ places.me().status || presence() }}</span></span>
      </button>
      <ox-team-chat-tool [icon]="voice.muted() ? 'pi pi-volume-off' : 'pi pi-microphone'" [label]="voice.muted() ? 'Turn your microphone on' : 'Turn your microphone off'" [danger]="voice.muted()" (click)="voice.toggleMuted()" />
      <ox-team-chat-tool icon="pi pi-headphones" [label]="voice.deafened() ? 'Hear everybody again' : 'Hear nobody'" [danger]="voice.deafened()" (click)="voice.toggleDeafened()" />
      <ox-team-chat-tool icon="pi pi-cog" label="Settings" (click)="view.dialog.set({ kind: 'settings', section: 'profile' })" />
    </div>
  `,
  styles: `
    :host { display: block; flex: none; border-top: 1px solid var(--p-content-border-color); }
    section, .you { display: flex; align-items: center; padding: 0.5rem; }
    section { padding-bottom: 0; }
    button { min-width: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .call { display: grid; flex: 1; padding: 0.25rem 0.5rem; }
    .call strong { display: flex; align-items: center; gap: 0.375rem; color: var(--p-green-600); font-size: 0.875rem; }
    .call span, .status { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.8125rem; text-overflow: ellipsis; white-space: nowrap; }
    .me { display: flex; flex: 1; align-items: center; gap: 0.625rem; padding: 0.25rem 0.375rem; }
    .words { display: grid; min-width: 0; }
    .name { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class UserBar {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly voice = inject(Voice);
  protected readonly me = ME;
  protected readonly presence = computed(() => PRESENCE[this.places.me().presence].label);
  protected readonly where = computed(() => {
    const id = this.voice.roomId() ?? '';
    const space = this.places.spaces().find((own) => own.id === this.places.spaceOf(id));
    return space ? `${this.places.nameOf(id)}, ${space.name}` : this.places.nameOf(id);
  });
}
