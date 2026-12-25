import { Component, ElementRef, inject, input, model, output } from '@angular/core';
import { HANDLES, type Handle, pull } from './crop';
import type { Frame } from './model';

/** The frame around the piece you keep: drag a side, a corner or the whole of it, or use the arrow keys on each. */
@Component({
  selector: 'ox-photos-crop-frame',
  template: `
    <div class="frame" role="group" aria-label="The piece you keep" tabindex="0" [style.left.%]="frame().x * 100" [style.top.%]="frame().y * 100" [style.width.%]="frame().w * 100" [style.height.%]="frame().h * 100" (pointerdown)="grab($event, 'move')" (keydown)="key($event, 'move')">
      <span class="lines" aria-hidden="true"></span>
      @for (own of handles; track own.id) { <button type="button" [class]="own.id" [attr.aria-label]="own.name" (pointerdown)="grab($event, own.id)" (keydown)="key($event, own.id)"></button> }
    </div>
  `,
  styles: `
    :host { position: absolute; inset: 0; overflow: visible; touch-action: none; }
    .frame { position: absolute; box-sizing: border-box; border: 1px solid #fff; box-shadow: 0 0 0 200vmax rgb(0 0 0 / 0.62); cursor: move; outline: none; }
    .frame:focus-visible { border-color: var(--p-primary-color); }
    .lines { position: absolute; inset: 0; opacity: 0.45; pointer-events: none; background: linear-gradient(90deg, transparent calc(100% / 3 - 0.5px), #fff 0 calc(100% / 3 + 0.5px), transparent 0 calc(200% / 3 - 0.5px), #fff 0 calc(200% / 3 + 0.5px), transparent 0), linear-gradient(transparent calc(100% / 3 - 0.5px), #fff 0 calc(100% / 3 + 0.5px), transparent 0 calc(200% / 3 - 0.5px), #fff 0 calc(200% / 3 + 0.5px), transparent 0); }
    button { position: absolute; width: 1.75rem; height: 1.75rem; padding: 0; border: 0; background: none; translate: -50% -50%; }
    button::after { content: ''; position: absolute; inset: 0.5rem; border-radius: 50%; background: #fff; box-shadow: 0 0 3px rgb(0 0 0 / 0.6); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -4px; border-radius: 50%; }
    .nw, .w, .sw { left: 0; } .n, .s { left: 50%; } .ne, .e, .se { left: 100%; }
    .nw, .n, .ne { top: 0; } .w, .e { top: 50%; } .sw, .s, .se { top: 100%; }
    .nw, .se { cursor: nwse-resize; } .ne, .sw { cursor: nesw-resize; } .n, .s { cursor: ns-resize; } .w, .e { cursor: ew-resize; }
    .n::after, .s::after { inset: 0.625rem 0.25rem; border-radius: 1rem; } .w::after, .e::after { inset: 0.25rem 0.625rem; border-radius: 1rem; }
  `,
})
export class CropFrame {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly frame = model.required<Frame>();
  /** Width : height the frame has to keep, in shares of the picture. */
  readonly shape = input<number | null>(null);
  /** A pull is over: the moment to remember for undo. */
  readonly settled = output<void>();
  protected readonly handles = HANDLES;

  protected grab(event: PointerEvent, handle: Handle): void {
    if (event.button) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).focus();
    const [from, box] = [this.frame(), this.host.getBoundingClientRect()];
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    const move = (own: PointerEvent): void => this.frame.set(pull(from, handle, (own.clientX - event.clientX) / box.width, (own.clientY - event.clientY) / box.height, this.shape()));
    const stop = (): void => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', stop);
      target.removeEventListener('pointercancel', stop);
      this.settled.emit();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', stop);
    target.addEventListener('pointercancel', stop);
  }
  protected key(event: KeyboardEvent, handle: Handle): void {
    const step = event.shiftKey ? 0.05 : 0.01;
    const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key] ?? [0, 0];
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();
    this.frame.set(pull(this.frame(), handle, dx, dy, this.shape()));
    this.settled.emit();
  }
}
