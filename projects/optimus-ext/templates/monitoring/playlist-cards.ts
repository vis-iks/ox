import { Component, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Boards } from './boards';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Playlist } from './model';
import { PlaylistDialog } from './playlist-dialog';
import { listed } from './words';

/** Dashboards that follow each other on a screen on the wall. */
@Component({
  selector: 'ox-monitoring-playlists',
  imports: [Button, PlaylistDialog],
  template: `
    <section class="box">
      <header><i class="pi pi-desktop" aria-hidden="true"></i><h2 class="sub grow">On the wall</h2>@if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New playlist" (onClick)="editing.set({ id: '', name: '', boards: [], seconds: 30 })" /> }</header>
      <ul>
        @for (own of boards.playlists(); track own.id) {
          <li class="line">
            <p-button size="small" [rounded]="true" [outlined]="true" icon="pi pi-play" [ariaLabel]="'Start ' + own.name" [disabled]="!own.boards.length" (onClick)="desk.playing.set({ playlist: own.id, at: 0, paused: false })" />
            <div class="grow"><p class="name">{{ own.name }}</p><p class="muted small">{{ own.boards.length ? namesOf(own) + ', ' + own.seconds + ' s each' : 'Nothing in it yet' }}</p></div>
            @if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + own.name" (onClick)="editing.set(own)" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.name" (onClick)="boards.removePlaylist(own.id)" /> }
          </li>
        } @empty { <li class="muted small none">No playlist yet</li> }
      </ul>
    </section>
    <ox-monitoring-playlist [(playlist)]="editing" />
  `,
  styles: [LOOK, `li { gap: 0.75rem; padding: 0.625rem 0.5rem 0.625rem 0.75rem; } li + li { border-top: 1px solid var(--p-content-border-color); } .name { font-weight: 500; }`],
})
export class PlaylistCards {
  protected readonly boards = inject(Boards);
  protected readonly desk = inject(Desk);
  protected readonly editing = signal<Playlist | null>(null);

  protected namesOf({ boards }: Playlist): string {
    return listed(boards.map((id) => this.boards.get(id)?.title ?? '').filter(Boolean));
  }
}
