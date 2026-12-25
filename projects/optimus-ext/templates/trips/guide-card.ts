import { Component, computed, input } from '@angular/core';
import { CITIES } from './kinds';
import { LOOK } from './look';
import type { Guide } from './model';
import { PictureView, PlaceLink } from './parts';
import { count, sum } from './words';

/** A guide in a list. */
@Component({
  selector: 'ox-trips-guide-card',
  imports: [PictureView, PlaceLink],
  template: `<a [oxPlace]="{ page: 'guides', guide: guide().id }"><ox-trips-picture [of]="guide().picture" /><span class="text"><span class="muted small">{{ facts() }}</span><strong>{{ guide().title }}</strong><span class="muted small">By {{ guide().by }}</span></span></a>`,
  styles: [LOOK, `
    :host { display: grid; }
    a { display: grid; grid-template-rows: auto 1fr; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); overflow: clip; color: inherit; text-decoration: none; transition: box-shadow 150ms; }
    a:hover { box-shadow: var(--p-overlay-popover-shadow); }
    a:hover strong { color: var(--p-primary-color); }
    ox-trips-picture { height: 8rem; }
    .text { display: grid; align-content: start; gap: 0.25rem; padding: 0.75rem 1rem 0.875rem; }
    strong { font-weight: 600; line-height: 1.4; }
  `],
})
export class GuideCard {
  readonly guide = input.required<Guide>();
  protected readonly facts = computed(() => `${CITIES[this.guide().city].name}, ${count(sum(this.guide().parts.map(({ places }) => places.length)), 'place')}`);
}
