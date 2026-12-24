import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxLightbox } from 'optimus-ext/lightbox';
import { OxLinkPreview } from 'optimus-ext/link-preview';
import { OxVideoPlayer, OxVideoPlayerStill } from 'optimus-ext/video-player';
import type { Post } from './model';
import { PollCard } from './poll';
import { Feed } from './store';

/** What a post shows besides its words: pictures, a video, a link or a poll, behind a cover when it has to be. */
@Component({
  selector: 'ox-community-feed-media',
  imports: [Button, OxLightbox, OxLinkPreview, OxVideoPlayer, OxVideoPlayerStill, PollCard],
  host: { '[class.large]': 'large()' },
  template: `
    @let own = post();
    @if (own.pictures?.length) {
      @let picture = own.pictures![at()];
      <div class="frame" role="group" aria-label="Pictures" (keydown.arrowRight)="step(1)" (keydown.arrowLeft)="step(-1)">
        <button type="button" class="picture" [class.covered]="covered()" [attr.aria-label]="covered() ? null : 'Look closer: ' + (picture.caption || own.title)" [disabled]="covered()" (click)="large.set(true)"><img [src]="picture.src" [alt]="picture.caption || own.title" /></button>
        @if (covered()) {
          <span class="cover"><p-button severity="secondary" icon="pi pi-eye" [label]="own.sensitive ? 'Show sensitive picture' : 'Show spoiler'" (onClick)="shown.set(true)" /></span>
        } @else if (own.pictures!.length > 1) {
          @if (at() > 0) { <p-button class="before" severity="secondary" [rounded]="true" size="small" icon="pi pi-chevron-left" ariaLabel="Previous picture" (onClick)="step(-1)" /> }
          @if (at() < own.pictures!.length - 1) { <p-button class="after" severity="secondary" [rounded]="true" size="small" icon="pi pi-chevron-right" ariaLabel="Next picture" (onClick)="step(1)" /> }
          <span class="count" aria-live="polite">{{ at() + 1 }} / {{ own.pictures!.length }}</span>
        }
      </div>
      @if (!covered() && picture.caption) { <p class="caption">{{ picture.caption }}</p> }
      @if (large()) { <ox-lightbox [items]="slides()" [index]="at()" (indexChange)="at.set($event)" [(open)]="large" [infoOpen]="false" /> }
    }
    @if (own.video; as video) {
      <div class="frame"><ox-video-player [hotkeys]="false" [src]="video.src ?? null" [duration]="video.seconds" [ariaLabel]="own.title">
        @if (!video.src) {
          <ng-template oxVideoPlayerStill let-time>
            <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              @if (video.scene === 'owl') {
                <rect width="640" height="360" fill="hsl(230 40% 14%)" /><circle cx="520" cy="80" r="34" fill="hsl(48 60% 88%)" />
                <g [attr.transform]="'translate(' + turn(time, 0.6) * 6 + ' 0)'"><path d="M270 300C240 200 260 120 320 120S400 200 370 300Z" fill="hsl(32 40% 62%)" /><path d="M320 128C280 128 274 172 320 204 366 172 360 128 320 128Z" fill="hsl(38 60% 92%)" /><circle cx="303" cy="160" r="7" /><circle cx="337" cy="160" r="7" /></g>
                @for (ring of [0, 1, 2]; track ring) { <circle cx="320" cy="186" [attr.r]="40 + ((time * 60 + ring * 70) % 210)" fill="none" stroke="hsl(48 60% 88%)" stroke-width="2" [attr.opacity]="0.5 - ((time * 60 + ring * 70) % 210) / 420" /> }
                <path d="M0 304H640" stroke="hsl(28 30% 26%)" stroke-width="18" />
              } @else {
                <rect width="640" height="360" [attr.fill]="'hsl(' + (200 + time * 1.5) + ' 55% ' + (80 - time * 0.8) + '%)'" />
                <circle cx="470" [attr.cy]="60 + time * 2.4" r="26" fill="hsl(42 90% 80%)" />
                @for (hill of [0, 1, 2, 3, 4]; track hill) { <ellipse [attr.cx]="((hill * 220 - time * 40) % 1100 + 1100) % 1100 - 160" cy="300" rx="190" ry="110" fill="hsl(140 24% 42%)" /> }
                <rect y="270" width="640" height="90" fill="hsl(130 24% 30%)" />
                @for (post of [0, 1, 2, 3]; track post) { <rect [attr.x]="((post * 200 - time * 260) % 800 + 800) % 800 - 40" y="120" width="8" height="170" fill="hsl(30 14% 24%)" /> }
                <path d="M0 0H640V360H0ZM40 34V300Q40 316 56 316H584Q600 316 600 300V34Q600 24 590 24H50Q40 24 40 34Z" fill="hsl(24 22% 24%)" fill-rule="evenodd" />
              }
            </svg>
          </ng-template>
        }
      </ox-video-player></div>
    }
    @if (own.link; as link) { <ox-link-preview [href]="link.href" [title]="link.title" [description]="link.text" [image]="link.image ?? null" /> }
    @if (own.poll; as poll) { <ox-community-feed-poll [poll]="poll" [question]="own.title" (onVote)="feed.choose(own.id, $event)" /> }
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; min-width: 0; }
    :host:empty { display: none; }
    .frame { position: relative; overflow: hidden; border-radius: var(--p-content-border-radius); }
    .picture { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
    .picture:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .picture:disabled { cursor: default; }
    img { display: block; width: 100%; max-height: 32rem; aspect-ratio: 16 / 9; object-fit: cover; }
    .covered img { filter: blur(28px); transform: scale(1.1); }
    .cover { position: absolute; inset: 0; display: grid; place-items: center; }
    .before, .after { position: absolute; top: 50%; transform: translateY(-50%); }
    .before { inset-inline-start: 0.75rem; }
    .after { inset-inline-end: 0.75rem; }
    .count { position: absolute; top: 0.75rem; inset-inline-end: 0.75rem; padding: 0.125rem 0.625rem; border-radius: 1rem; background: rgb(0 0 0 / 0.6); color: #fff; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    .caption { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    svg { display: block; width: 100%; height: 100%; }
  `,
})
export class PostMedia {
  protected readonly feed = inject(Feed);
  readonly post = input.required<Post>();
  protected readonly at = signal(0);
  protected readonly large = signal(false);
  protected readonly shown = signal(false);
  protected readonly covered = computed(() => (!!this.post().spoiler || !!this.post().sensitive) && !this.shown());
  protected readonly slides = computed(() => (this.post().pictures ?? []).map((own, i) => ({ id: `${this.post().id}-${i}`, title: own.caption || this.post().title, src: own.src, alt: own.caption, width: 1600, height: 900 })));

  protected step(by: number): void {
    this.at.update((at) => Math.max(0, Math.min(at + by, (this.post().pictures?.length ?? 1) - 1)));
  }

  protected turn(time: number, speed: number): number {
    return Math.sin(time * speed * Math.PI);
  }
}
