import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Albums } from './albums';
import { Desk } from './desk';
import { Library } from './library';
import { LOOK } from './look';
import type { Photo } from './model';
import { Nothing } from './nothing';
import { Picture } from './parts';
import { type Twins, twinsOf } from './tidying';
import { count, longDay, size, sum } from './words';

/** The same picture more than once, side by side. The best one is proposed, and albums keep what you keep. */
@Component({
  selector: 'ox-photos-doubles',
  imports: [Button, Nothing, Picture],
  template: `
    @if (all().length) {
      <div class="line wrap top"><p class="muted grow">{{ sum() }}</p><p-button icon="pi pi-check" label="Keep the best of each" (onClick)="keepAll()" /></div>
      <ul>
        @for (group of all(); track group.id) {
          <li>
            @for (own of group.photos; track own.id) {
              <div class="one" [class.best]="$first">
                <button type="button" class="plain" [attr.aria-label]="'Open ' + own.name" (click)="open(group, own)"><ox-photos-picture [photo]="own" />@if ($first) { <span class="mark"><i class="pi pi-check" aria-hidden="true"></i>Best</span> }</button>
                <div><p class="cut" [title]="own.name">{{ own.name }}</p><p class="muted small">{{ facts(own) }}</p><p class="muted small">{{ where(own) }}</p></div>
                <p-button size="small" severity="secondary" [outlined]="true" label="Keep this one" (onClick)="keep(group, own)" />
              </div>
            }
          </li>
        }
      </ul>
    } @else { <ox-photos-nothing icon="pi pi-check-circle" title="No doubles" text="Every photo is here once." /> }
  `,
  styles: [LOOK, `
    :host { display: block; }
    .top { gap: 0.75rem; margin-bottom: 1.25rem; }
    .top .grow { flex-basis: 15rem; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(27rem, 100%), 1fr)); gap: 1rem; }
    li { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 0.75rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .one { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.5rem; }
    .one button { position: relative; }
    ox-photos-picture { aspect-ratio: 4 / 3; border-radius: var(--p-border-radius-md); }
    .best ox-photos-picture { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .mark { position: absolute; inset: 0.375rem auto auto 0.375rem; display: inline-flex; align-items: center; gap: 0.25rem; padding: 0 0.5rem; border-radius: 1rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color); font-size: 0.75rem; font-weight: 600; line-height: 1.375rem; }
    .mark i { font-size: 0.6875rem; }
  `],
})
export class Doubles {
  private readonly albums = inject(Albums);
  private readonly library = inject(Library);
  private readonly desk = inject(Desk);
  protected readonly all = computed(() => twinsOf(this.library.mine()));
  protected readonly sum = computed(() => `${count(this.all().length, 'photo')} more than once. Keeping one of each frees ${size(sum(this.all().flatMap(({ photos }) => photos.slice(1).map(({ bytes }) => bytes))))}.`);
  protected readonly facts = (own: Photo): string => `${size(own.bytes)}, ${own.width} × ${own.height}`;
  protected readonly where = (own: Photo): string => { const many = this.albums.withPhoto(own.id).length; return `Added ${longDay(own.added)}${many ? `, in ${count(many, 'album')}` : ''}`; };

  protected open({ photos }: Twins, own: Photo): void {
    this.desk.view(photos.map(({ id }) => id), own.id);
  }
  protected keep({ photos }: Twins, own: Photo): void {
    this.albums.keepOne([{ keep: own.id, all: photos.map(({ id }) => id) }]);
  }
  protected keepAll(): void {
    this.albums.keepOne(this.all().map(({ photos }) => ({ keep: photos[0].id, all: photos.map(({ id }) => id) })));
  }
}
