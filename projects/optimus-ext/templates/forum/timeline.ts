import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import type { Post } from './model';

/** Where you are in a long topic: drag the handle or press the arrow keys to go to another post. */
@Component({
  selector: 'ox-forum-timeline',
  imports: [Button, OxTimeAgo],
  template: `
    <button type="button" class="edge" (click)="go(0)">{{ dateOf(posts()[0]) }}</button>
    <div #rail class="rail" (pointerdown)="grab($event)" (pointermove)="drag($event)" (pointerup)="drop()" (pointercancel)="held.set(null)">
      <div class="handle" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Post" aria-valuemin="1" [attr.aria-valuemax]="posts().length" [attr.aria-valuenow]="shown() + 1" [attr.aria-valuetext]="shown() + 1 + ' of ' + posts().length + ', ' + dateOf(posts()[shown()])" [style.top.%]="posts().length > 1 ? (shown() / (posts().length - 1)) * 100 : 0" (keydown)="key($event)">
        <span class="at"><strong>{{ shown() + 1 }} / {{ posts().length }}</strong><span>{{ dateOf(posts()[shown()]) }}</span></span>
      </div>
    </div>
    <button type="button" class="edge" (click)="go(posts().length - 1)"><ox-time-ago [at]="posts()[posts().length - 1].at" format="narrow" /> ago</button>
    @if (left() !== null) {
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-undo" [label]="'Back to ' + (left()! + 1)" (onClick)="back()" />
    }
  `,
  styles: `
    :host { display: grid; justify-items: start; gap: 0.625rem; font-size: 0.875rem; }
    .edge { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: var(--p-text-muted-color); font: inherit; cursor: pointer; }
    .edge:hover { color: var(--p-text-color); }
    .edge:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .rail { position: relative; width: 9rem; height: 14rem; margin-block: 1.25rem; cursor: pointer; touch-action: none; }
    .rail::before { position: absolute; inset-block: -1.25rem; inset-inline-start: 0; width: 1px; background: var(--p-content-border-color); content: ''; }
    .handle { position: absolute; inset-inline-start: 0; height: 2.75rem; border-inline-start: 3px solid var(--p-primary-color); border-radius: 2px; transform: translate(-1px, -50%); cursor: grab; }
    .handle:active { cursor: grabbing; }
    .handle:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 3px; }
    .at { display: grid; padding-inline-start: 0.75rem; white-space: nowrap; user-select: none; }
    .at > span { color: var(--p-text-muted-color); }
    strong { font-weight: 600; font-variant-numeric: tabular-nums; }
  `,
})
export class Timeline {
  readonly posts = input.required<readonly Post[]>();
  /** The post you are at, from 0. */
  readonly current = input.required<number>();
  readonly onGo = output<number>();
  private readonly rail = viewChild.required<ElementRef<HTMLElement>>('rail');
  /** The post under the handle while it is dragged. */
  protected readonly held = signal<number | null>(null);
  /** Where you were before you jumped. */
  protected readonly left = signal<number | null>(null);
  protected readonly shown = computed(() => Math.min(this.held() ?? this.current(), this.posts().length - 1));

  protected dateOf(post: Post): string {
    return new Date(post.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
  }

  protected go(index: number): void {
    if (Math.abs(index - this.current()) > 3) this.left.set(this.current());
    this.onGo.emit(index);
  }

  protected back(): void {
    this.onGo.emit(this.left()!);
    this.left.set(null);
  }

  protected grab(event: PointerEvent): void {
    this.rail().nativeElement.setPointerCapture?.(event.pointerId);
    this.held.set(this.at(event));
  }

  protected drag(event: PointerEvent): void {
    if (this.held() !== null) this.held.set(this.at(event));
  }

  protected drop(): void {
    const index = this.held();
    this.held.set(null);
    if (index !== null) this.go(index);
  }

  protected key(event: KeyboardEvent): void {
    const last = this.posts().length - 1;
    const next = { ArrowDown: this.current() + 1, ArrowUp: this.current() - 1, PageDown: this.current() + 10, PageUp: this.current() - 10, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.go(Math.max(0, Math.min(next, last)));
  }

  private at(event: PointerEvent): number {
    const box = this.rail().nativeElement.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min((event.clientY - box.top) / box.height, 1)) * (this.posts().length - 1));
  }
}
