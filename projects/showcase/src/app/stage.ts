import { httpResource } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, linkedSignal, model, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';
import type { ComponentDoc } from './data/docs';
import { Theme } from './theme';
import { type FromFrame, SCENE, type ToFrame } from './frame-messages';
import { titleOf } from './purposes';
import { SCENES } from './scenes';
import { Source } from './source';

const NARROWEST = 320;
/** The strip to drag, beside the example, in px. */
const HANDLE = 14;
const WIDTHS: { label: string; width: number }[] = [
  { label: 'Phone', width: 390 },
  { label: 'Tablet', width: 768 },
  /** All there is. */
  { label: 'Full', width: 0 },
];

/** One component large, with its examples as tabs, at any width, light or dark, beside its code. */
@Component({
  selector: 'sc-stage',
  imports: [FormsModule, SelectButton, Source, TabsModule, ToggleButton],
  template: `
    <div class="bar">
      <p-tabs #examples class="nx-tabs" [value]="current()" (valueChange)="example.set('' + $event)" [scrollable]="true">
        <p-tablist aria-label="Examples">
          @for (tab of tabs(); track tab.id) { <p-tab [value]="tab.id">{{ tab.label }}</p-tab> }
        </p-tablist>
      </p-tabs>
      <div class="tools">
        <span class="size">{{ now() }} px</span>
        <p-selectbutton size="small" [options]="widths" optionLabel="label" optionValue="width" [allowEmpty]="false" [ngModel]="width() ?? 0" (ngModelChange)="width.set($event || null)" />
        <p-togglebutton size="small" onLabel="Dark" offLabel="Dark" onIcon="pi pi-moon" offIcon="pi pi-moon" ariaLabel="Show the example dark" [ngModel]="dark()" (ngModelChange)="dark.set($event)" />
        <p-togglebutton size="small" onLabel="Code" offLabel="Code" onIcon="pi pi-code" offIcon="pi pi-code" ariaLabel="Show the code" [ngModel]="codeOpen()" (ngModelChange)="codeOpen.set($event)" />
      </div>
    </div>
    <div class="stage" [class.split]="codeOpen()" role="tabpanel" [id]="examples.id() + '_tabpanel_' + current()" [attr.aria-labelledby]="examples.id() + '_tab_' + current()">
      <div #floor class="floor">
        <div class="frame" [style.width]="width() === null ? '100%' : width()! + handle + 'px'">
          @for (page of [page()]; track page.address) {
            <iframe #frame [src]="page.url" [title]="title() + ', running'" [style.height.px]="height()" [class.moving]="moving()"></iframe>
          }
          <div
            class="handle"
            role="slider"
            tabindex="0"
            aria-label="Width of the example"
            aria-orientation="horizontal"
            [attr.aria-valuemin]="narrowest"
            [attr.aria-valuemax]="widest()"
            [attr.aria-valuenow]="now()"
            [attr.aria-valuetext]="now() + ' pixels'"
            (pointerdown)="grab($event)"
            (pointermove)="drag($event)"
            (pointerup)="moving.set(false)"
            (pointercancel)="moving.set(false)"
            (keydown)="key($event)"
          ></div>
        </div>
      </div>
      @if (codeOpen()) { <sc-source [code]="code()" /> }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1.5rem; margin-bottom: 1rem; }
    p-tabs { min-width: 0; max-width: 100%; }
    .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .stage { overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); }
    .split { display: grid; gap: 1px; }
    sc-source { max-height: 32rem; }
    .floor { position: relative; min-width: 0; background: var(--p-content-hover-background); }
    .frame { position: relative; box-sizing: border-box; max-width: 100%; margin: 0 auto; padding-right: 0.875rem; }
    iframe { display: block; width: 100%; border: 0; background: var(--p-content-background); }
    .moving { pointer-events: none; }
    .handle { position: absolute; inset: 0 0 0 auto; width: 0.875rem; cursor: ew-resize; touch-action: none; }
    .handle::after { position: absolute; top: calc(50% - 1.25rem); left: 0.3125rem; width: 0.25rem; height: 2.5rem; border-radius: 0.125rem; background: var(--p-text-muted-color); content: ''; }
    .handle:hover::after { background: var(--p-primary-color); }
    .handle:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .size { align-self: center; color: var(--p-text-muted-color); font-size: 0.875rem; line-height: 1; font-variant-numeric: tabular-nums; }
    @media (min-width: 90rem) {
      .split { grid-template-columns: minmax(0, 1fr) minmax(0, 30rem); }
      .split sc-source { position: relative; max-height: none; }
      .split sc-source ::ng-deep pre { position: absolute; inset: 0; }
    }
  `,
  host: { '(window:message)': 'heard($event)' },
})
export class Stage {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  private readonly floor = viewChild.required<ElementRef<HTMLElement>>('floor');
  readonly component = input.required<ComponentDoc>();
  /** The example on the stage: `scene`, or a section of the docs. */
  readonly example = model<string>();

  protected readonly widths = WIDTHS;
  protected readonly narrowest = NARROWEST;
  protected readonly handle = HANDLE;
  /** Kept when another example is opened; null is all there is. */
  protected readonly width = signal<number | null>(null);
  protected readonly widest = signal(1200);
  /** The width it has: a chosen one can be more than there is room for. */
  protected readonly now = computed(() => Math.min(this.width() ?? Infinity, this.widest()));
  protected readonly moving = signal(false);
  protected readonly dark = linkedSignal(inject(Theme).dark);
  protected readonly codeOpen = signal(false);
  private readonly name = computed(() => this.component().name);
  protected readonly height = linkedSignal({ source: this.name, computation: (name) => Math.max(320, (SCENES[name]?.height ?? 320) + 64) });
  protected readonly title = computed(() => titleOf(this.component()));

  private readonly sections = computed(() => this.component().sections?.filter((section) => section.examples) ?? []);
  protected readonly tabs = computed(() => [
    ...(SCENES[this.name()] ? [{ id: SCENE, label: 'In use' }] : []),
    ...this.sections().map((section) => ({ id: section.id, label: section.label ?? section.id })),
  ]);
  protected readonly current = computed(() => this.tabs().find((tab) => tab.id === this.example())?.id ?? this.tabs()[0]?.id ?? SCENE);
  protected readonly section = computed(() => this.sections().find((section) => section.id === this.current()));

  private readonly sceneCode = httpResource.text(() => (this.codeOpen() && this.current() === SCENE ? `scenes/${this.name()}.ts` : undefined));
  protected readonly code = computed(() => {
    const section = this.section();
    if (section) return section.examples?.typescript ?? '';
    if (this.sceneCode.error()) return '// The code could not be loaded. Reload the page to try again.';
    return this.sceneCode.hasValue() ? this.sceneCode.value() : '';
  });

  /** Changes with the component only: another example or theme is sent to the page that is already there. */
  protected readonly page = computed(() => {
    const [example, dark] = untracked(() => [this.current(), this.dark()] as const);
    const address = `frame/${encodeURIComponent(this.name())}?example=${encodeURIComponent(example)}&dark=${dark}`;
    // One of our own addresses: a fixed path and an encoded name. A new object would load the frame again.
    return { address, url: this.sanitizer.bypassSecurityTrustResourceUrl(address) };
  });

  constructor() {
    effect(() => this.show());
    const sizes = new ResizeObserver(() => this.measure());
    afterNextRender(() => sizes.observe(this.floor().nativeElement));
    inject(DestroyRef).onDestroy(() => sizes.disconnect());
  }

  protected heard(event: MessageEvent<FromFrame>): void {
    if (event.origin !== location.origin || event.source !== this.frame()?.nativeElement.contentWindow) return;
    if (event.data.ox === 'ready') this.show();
    if (event.data.ox === 'height') this.height.set(Math.min(1600, Math.max(320, event.data.height)));
  }

  protected measure(): void {
    this.widest.set(Math.round(this.floor().nativeElement.clientWidth) - HANDLE);
  }

  protected grab(event: PointerEvent): void {
    this.measure();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.moving.set(true);
  }

  /** The frame is centred, so it grows on both sides. */
  protected drag(event: PointerEvent): void {
    if (!this.moving()) return;
    const box = this.floor().nativeElement.getBoundingClientRect();
    this.resize((event.clientX - (box.left + box.width / 2)) * 2 - HANDLE);
  }

  protected key(event: KeyboardEvent): void {
    this.measure();
    const now = this.now();
    const to = { ArrowLeft: now - 16, ArrowDown: now - 16, ArrowRight: now + 16, ArrowUp: now + 16, PageDown: now - 160, PageUp: now + 160, Home: NARROWEST, End: Infinity }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    this.resize(to);
  }

  private resize(width: number): void {
    this.width.set(width >= this.widest() ? null : Math.max(NARROWEST, Math.round(width)));
  }

  private show(): void {
    const message: ToFrame = { ox: 'show', example: this.current(), dark: this.dark() };
    this.frame()?.nativeElement.contentWindow?.postMessage(message, location.origin);
  }
}
