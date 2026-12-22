import { NgComponentOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, linkedSignal, resource, signal, viewChild } from '@angular/core';
import { loadDemos } from './data/demos';
import { levelOf } from './taxonomy';
import { Theme } from './theme';
import { type FromFrame, SCENE, type ToFrame } from './frame-messages';
import { sceneOf, SCENES } from './scenes';

/** One example alone on a page. The stage shows it in a frame, so its width, theme and overlays are its own. */
@Component({
  selector: 'sc-frame',
  imports: [NgComponentOutlet],
  template: `
    <div #space class="space" [class.page]="scene().page" [style.max-width]="width()" [style.min-height.px]="room() ?? below()">
      <div #box class="box">
      @if (component.hasValue() && component.value(); as example) {
        <ng-container *ngComponentOutlet="example" />
      } @else if (component.error()) {
        <p>This example could not be loaded. Reload the page to try again.</p>
      }
      </div>
    </div>
  `,
  styles: `
    :host { display: grid; align-content: center; justify-items: center; box-sizing: border-box; min-height: 100vh; padding: 2rem 1.25rem; background: var(--p-content-background); }
    .space { width: 100%; min-width: 0; }
    :host:has(> .page) { display: block; padding: 0; }
    /* A page fills the height it is given, so that has to be a height, not a minimum. */
    .page, .page > .box { box-sizing: border-box; height: 100vh; max-width: none; }
    .page > .box { overflow: auto; }
    /* These two are examples of the docs as well, in a box with a height and a border of its own. */
    .page > .box ::ng-deep :is(ox-demo-app-shell-app, ox-demo-map-shell-app) > :first-child { --ox-app-height: 100vh !important; height: 100vh !important; box-sizing: border-box; border: 0 !important; }
  `,
})
export class FramePage {
  private readonly theme = inject(Theme);
  readonly name = input.required<string>();
  readonly example = input<string>();

  private readonly shown = linkedSignal(() => this.example() ?? SCENE);
  private readonly space = viewChild.required<ElementRef<HTMLElement>>('space');
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  protected readonly component = resource({
    params: () => ({ name: this.name(), example: this.shown() }),
    loader: async ({ params }) => (params.example === SCENE ? (await sceneOf(params.name).load()) ?? null : (await loadDemos(params.name)).get(params.example)),
  });
  protected readonly scene = computed(() => sceneOf(this.name()));
  protected readonly room = computed(() => (this.shown() === SCENE ? SCENES[this.name()]?.room : undefined));
  /** The height the example needs to open its lists and pickers; a frame cuts them off, and a list without room covers its own field. */
  protected readonly below = signal(0);
  /** A scene has a width of its own; the other examples get the room their kind of component usually has. */
  protected readonly width = computed(() => {
    const width = SCENES[this.name()]?.width;
    if (this.scene().page) return 'none';
    if (this.shown() === SCENE) return `${this.scene().width}px`;
    if (width) return `${Math.max(480, width)}px`;
    if (this.name().startsWith('map')) return '72rem';
    return { atoms: '30rem', molecules: '48rem', organisms: '72rem' }[levelOf(this.name())?.id ?? 'organisms'];
  });

  constructor() {
    const listen = (event: MessageEvent<ToFrame>): void => {
      if (event.origin !== location.origin || event.source !== parent || event.data?.ox !== 'show') return;
      this.shown.set(event.data.example);
      this.theme.dark.set(event.data.dark);
    };
    addEventListener('message', listen);
    const sizes = new ResizeObserver(() => {
      this.below.set(heightToOpen(this.box().nativeElement));
      this.tell({ ox: 'height', height: Math.ceil(this.space().nativeElement.offsetHeight) + 64 });
    });
    afterNextRender(() => {
      sizes.observe(this.box().nativeElement);
      sizes.observe(this.space().nativeElement);
      this.tell({ ox: 'ready' });
    });
    effect(() => (document.title = `${this.name()}, ${this.shown()}`));
    inject(DestroyRef).onDestroy(() => {
      removeEventListener('message', listen);
      sizes.disconnect();
    });
  }

  private tell(message: FromFrame): void {
    if (parent !== window) parent.postMessage(message, location.origin);
  }
}

/** What a list, and a calendar or another picker, takes at most, in px. */
const LIST = 290;
const PICKER = 420;

/** The height at which every closed control in `box` can open its panel under itself; 0 when there is enough above it. */
function heightToOpen(box: HTMLElement): number {
  const top = box.getBoundingClientRect().top;
  const heights = [...box.querySelectorAll('[role=combobox], [aria-haspopup]:not([aria-haspopup=false])')].map((control) => {
    const place = control.getBoundingClientRect();
    const panel = control.getAttribute('aria-haspopup') === 'dialog' ? PICKER : LIST;
    return place.height && place.top - top < panel ? place.bottom - top + panel : 0;
  });
  return Math.ceil(Math.max(0, ...heights));
}
