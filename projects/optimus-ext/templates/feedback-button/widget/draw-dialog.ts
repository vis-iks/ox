import { Component, ElementRef, afterRenderEffect, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { OxSwatches } from 'optimus-ext/swatches';
import { Draft } from './draft';
import { Drawing, type Tool } from './drawing';
import { MarkView } from './mark-view';
import { TONES, TYPE_NAMES, boxOf, moved, resized } from './marks';
import type { Mark, Point } from './model';

const TOOLS: readonly { readonly id: Tool; readonly name: string; readonly icon: string; readonly letter?: string }[] = [
  { id: 'choose', name: 'Choose and move', icon: 'pi pi-arrow-up-left' },
  { id: 'box', name: 'Box', icon: 'pi pi-stop' },
  { id: 'arrow', name: 'Arrow', icon: 'pi pi-arrow-up-right' },
  { id: 'pen', name: 'Pen', icon: 'pi pi-pencil' },
  { id: 'text', name: 'Text', icon: '', letter: 'T' },
  { id: 'number', name: 'Number', icon: 'pi pi-hashtag' },
  { id: 'hide', name: 'Hide something', icon: 'pi pi-eye-slash' },
  { id: 'cut', name: 'Cut the picture', icon: 'pi pi-expand' },
];

/** Drawing on a picture of the page: boxes, arrows, words and numbers, a black block over what is private, and cutting. All of it works with the keyboard, too. */
@Component({
  selector: 'ox-feedback-draw',
  imports: [Button, Dialog, FormsModule, MarkView, OxSwatches],
  providers: [Drawing],
  template: `
    <p-dialog modal header="Show where it is" closeAriaLabel="Done" [draggable]="false" [visible]="!!drawing.picture()" (visibleChange)="$event || done()" [closeOnEscape]="false" [style]="{ width: 'min(78rem, 96vw)', height: 'min(58rem, 94dvh)' }" [contentStyle]="{ display: 'flex', flex: '1', minHeight: '0' }">
      @if (drawing.picture(); as picture) {
        <div class="draw" (keydown)="keys($event)">
          <div class="tools" role="toolbar" aria-label="Draw">
            @for (tool of tools; track tool.id) { <p-button size="small" [severity]="drawing.tool() === tool.id ? 'primary' : 'secondary'" [text]="drawing.tool() !== tool.id" [icon]="tool.icon" [label]="tool.letter ?? ''" [ariaLabel]="tool.name" [title]="tool.name" [ariaPressed]="drawing.tool() === tool.id" (onClick)="take(tool.id)" /> }
            <ox-swatches size="small" ariaLabel="Colour" [options]="tones" [ngModel]="drawing.tone()" (ngModelChange)="drawing.paint($event)" />
            <span class="grow"></span>
            @if (drawing.cut()) { <p-button size="small" severity="secondary" [text]="true" label="Whole picture" (onClick)="drawing.uncut()" /> }
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="drawing.mark() ? 'Delete the ' + names[drawing.mark()!.type].toLowerCase() : 'Delete'" title="Delete" [disabled]="!drawing.mark()" (onClick)="drawing.drop()" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" ariaLabel="Undo" title="Undo" [disabled]="!drawing.canUndo()" (onClick)="drawing.undo()" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-refresh" ariaLabel="Redo" title="Redo" [disabled]="!drawing.canRedo()" (onClick)="drawing.redo()" />
          </div>
          <div class="ground">
            <div class="sheet" [style.--shape]="picture.width / picture.height" [style.aspect-ratio]="picture.width / picture.height">
              <svg #paper tabindex="0" role="application" [class]="drawing.tool()" [attr.aria-label]="'Picture to draw on. ' + marksIn()" [attr.viewBox]="'0 0 ' + picture.width + ' ' + picture.height" (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up()" (pointercancel)="up()" (dblclick)="again($event)">
                <image [attr.href]="picture.src" [attr.width]="picture.width" [attr.height]="picture.height" />
                <g [oxFeedbackMarks]="shown()" [width]="picture.width" [chosen]="drawing.chosen()" />
                @if (drawing.cut(); as cut) { <path class="around" fill-rule="evenodd" [attr.d]="'M0 0H' + picture.width + 'V' + picture.height + 'H0ZM' + cut.x + ' ' + cut.y + 'h' + cut.width + 'v' + cut.height + 'h' + -cut.width + 'Z'" /> }
                @for (grip of drawing.grips(); track $index) { <circle class="grip" [attr.data-grip]="$index" [attr.cx]="grip.x" [attr.cy]="grip.y" [attr.r]="drawing.line() * 2.5" [attr.stroke-width]="drawing.line() * 0.75" /> }
              </svg>
              @if (typing(); as at) { <input #words type="text" aria-label="Text on the picture" [style.left.%]="(at.x / picture.width) * 100" [style.top.%]="(at.y / picture.height) * 100" [style.color]="colour()" [style.font-size.cqw]="(drawing.line() * 8 / picture.width) * 100" [value]="old()" (keydown)="typed($event)" (blur)="write(words.value)" /> }
            </div>
          </div>
          <p class="says" role="status">{{ hint() }}</p>
        </div>
      }
      <ng-template #footer><p-button label="Done" (onClick)="done()" /></ng-template>
    </p-dialog>
  `,
  styles: `
    p-dialog { display: contents; }
    .draw { display: flex; flex: 1; flex-direction: column; gap: 0.75rem; min-width: 0; min-height: 0; }
    .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; }
    .tools p-button ::ng-deep button { min-width: 2.25rem; height: 2.125rem; }
    ox-swatches { margin-inline-start: 0.5rem; }
    .grow { flex: 1; }
    .ground { container-type: size; display: grid; flex: 1; place-items: center; min-height: 0; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .sheet { position: relative; container-type: inline-size; width: min(100%, 100cqh * var(--shape)); }
    svg { display: block; width: 100%; height: 100%; outline: none; touch-action: none; cursor: crosshair; }
    svg.choose { cursor: default; }
    svg.choose ::ng-deep [data-mark] { cursor: move; }
    svg:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .around { fill: color-mix(in srgb, var(--p-surface-900), transparent 35%); }
    .grip { fill: var(--p-surface-0); stroke: var(--p-primary-color); cursor: grab; }
    .sheet input { position: absolute; box-sizing: border-box; min-width: 8rem; max-width: 60%; padding: 0; border: 0; border-bottom: 2px solid currentColor; background: color-mix(in srgb, var(--p-surface-0), transparent 15%); font-family: inherit; font-weight: 700; line-height: 1.2; outline: none; transform: translateY(-50%); }
    .says { min-height: 1.25rem; margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class DrawDialog {
  private readonly draft = inject(Draft);
  protected readonly drawing = inject(Drawing);
  protected readonly tools = TOOLS;
  protected readonly tones = TONES;
  protected readonly names = TYPE_NAMES;
  private readonly paper = viewChild<ElementRef<SVGSVGElement>>('paper');
  private readonly words = viewChild<ElementRef<HTMLInputElement>>('words');
  /** Where words are being typed. */
  protected readonly typing = signal<Point | null>(null);
  /** The text that is being changed; none for a new one. */
  private readonly changing = signal<string | null>(null);
  protected readonly old = computed(() => (this.drawing.marks().find(({ id }) => id === this.changing()) as { text?: string } | undefined)?.text ?? '');
  protected readonly shown = computed(() => this.drawing.marks().filter(({ id }) => id !== this.changing()));
  protected readonly colour = computed(() => TONES.find(({ value }) => value === this.drawing.tone())!.color);
  protected readonly marksIn = computed(() => (this.drawing.marks().length ? this.drawing.marks().map(({ type }) => TYPE_NAMES[type]).join(', ') : 'Nothing is drawn yet'));
  protected readonly hint = computed(() => {
    if (this.drawing.mark()) return 'Drag it, or use the arrow keys. With Shift you change its size. Delete takes it away.';
    switch (this.drawing.tool()) {
      case 'choose': return 'Click something you drew, or press Space for the next one.';
      case 'number': return 'Click where the number goes. They count by themselves.';
      case 'text': return 'Click where the words go.';
      case 'hide': return 'Drag over what we may not see. It is taken out of the picture before it is sent.';
      case 'cut': return 'Drag over the part that counts.';
      default: return 'Drag on the picture, or press Enter to put one in the middle.';
    }
  });
  /** What a drag does until the pointer comes up. */
  private readonly dragging = signal<((at: Point) => void) | null>(null);
  /** Where it began on the screen, until it is far enough to be a drag. */
  private readonly began = signal<MouseEvent | null>(null);

  constructor() {
    effect(() => {
      const id = this.draft.drawing();
      untracked(() => {
        const picture = this.draft.pictures().find((own) => own.id === id);
        if (picture) this.drawing.begin(picture);
        else this.drawing.picture.set(null);
      });
    });
    afterRenderEffect(() => this.words()?.nativeElement.focus());
  }

  protected take(tool: Tool): void {
    this.drawing.tool.set(tool);
    this.drawing.chosen.set(null);
  }
  protected done(): void {
    if (!this.drawing.picture()) return;
    this.draft.change(this.drawing.result());
    this.typing.set(null);
    this.draft.drawing.set(null);
  }

  private at({ clientX, clientY }: MouseEvent): Point {
    const [{ left, top, width, height }, picture] = [this.paper()!.nativeElement.getBoundingClientRect(), this.drawing.picture()!];
    const within = (value: number, most: number) => Math.min(Math.max(value, 0), most);
    return { x: within(((clientX - left) / width) * picture.width, picture.width), y: within(((clientY - top) / height) * picture.height, picture.height) };
  }
  protected down(event: PointerEvent): void {
    if (event.button !== 0 || this.typing()) return;
    const { drawing } = this;
    const [at, target, tool] = [this.at(event), event.target as Element, drawing.tool()];
    const grip = target.getAttribute('data-grip');
    const chosen = drawing.mark();
    this.paper()!.nativeElement.setPointerCapture(event.pointerId);
    this.began.set(event);
    if (grip !== null && chosen) this.dragging.set((to) => drawing.making.set(resized(chosen, Number(grip), to)));
    else if (tool === 'choose') {
      const id = target.closest('[data-mark]')?.getAttribute('data-mark') ?? null;
      drawing.chosen.set(id);
      const mark = drawing.mark();
      if (mark) this.dragging.set((to) => drawing.making.set(moved(mark, { x: to.x - at.x, y: to.y - at.y })));
    } else if (tool === 'cut') this.dragging.set((to) => drawing.cutting.set(boxOf(at, to)));
    else if (tool === 'text') {
      event.preventDefault();
      this.typing.set(at);
    } else {
      const mark = drawing.start(tool, at);
      drawing.chosen.set(null);
      drawing.making.set(mark);
      if (tool !== 'number') this.dragging.set((to) => drawing.making.update((own) => (own ? this.longer(own, at, to) : own)));
    }
  }
  private longer(mark: Mark, from: Point, to: Point): Mark {
    if (mark.type === 'pen') return { ...mark, points: [...mark.points, to] };
    return mark.type === 'arrow' ? { ...mark, to } : { ...mark, ...boxOf(from, to) } as Mark;
  }
  protected move(event: PointerEvent): void {
    const began = this.began();
    if (began && Math.hypot(event.clientX - began.clientX, event.clientY - began.clientY) < 3) return;
    this.began.set(null);
    this.dragging()?.(this.at(event));
  }
  protected up(): void {
    this.dragging.set(null);
    if (this.drawing.cutting()) this.drawing.finishCut();
    else this.drawing.finish();
  }
  /** A double click on words changes them. */
  protected again(event: MouseEvent): void {
    const mark = this.drawing.marks().find(({ id }) => id === (event.target as Element).closest('[data-mark]')?.getAttribute('data-mark'));
    if (mark?.type === 'text') this.edit(mark.id, mark.at);
  }
  private edit(id: string, at: Point): void {
    this.changing.set(id);
    this.typing.set(at);
  }
  protected typed(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Enter') this.write((event.target as HTMLInputElement).value);
    else if (event.key === 'Escape') this.write(this.old());
  }
  protected write(text: string): void {
    const at = this.typing();
    if (!at) return;
    const { drawing } = this;
    const old = drawing.marks().find(({ id }) => id === this.changing());
    this.typing.set(null);
    this.changing.set(null);
    if (old?.type === 'text' && old.text === text) return;
    const mark = old ?? drawing.start('text', at);
    if (old && !text.trim()) drawing.drop(old.id);
    else {
      drawing.making.set({ ...mark, text } as Mark);
      drawing.finish();
    }
    this.paper()?.nativeElement.focus();
  }

  protected keys(event: KeyboardEvent): void {
    const { drawing } = this;
    const onPaper = event.target === this.paper()?.nativeElement;
    const [mod, step] = [event.ctrlKey || event.metaKey, drawing.line() * (event.altKey ? 1 : 5)];
    const ways: Readonly<Record<string, Point>> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } };
    if (mod && event.key.toLowerCase() === 'z') (event.shiftKey ? drawing.redo() : drawing.undo());
    else if (mod && event.key.toLowerCase() === 'y') drawing.redo();
    else if (event.key === 'Escape' && drawing.chosen()) drawing.chosen.set(null);
    else if (event.key === 'Escape') this.done();
    else if (!onPaper) return;
    else if (ways[event.key] && drawing.mark()) drawing.nudge(ways[event.key], event.shiftKey);
    else if (event.key === 'Delete' || event.key === 'Backspace') drawing.drop();
    else if (event.key === ' ') drawing.next();
    else if (event.key === 'Enter' && drawing.mark()?.type === 'text') this.edit(drawing.mark()!.id, (drawing.mark() as { at: Point }).at);
    else if (event.key === 'Enter') this.placeOne();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  private placeOne(): void {
    const [tool, picture] = [this.drawing.tool(), this.drawing.picture()!];
    if (tool === 'text') this.typing.set({ x: picture.width / 3, y: picture.height / 2 });
    else if (tool !== 'choose' && tool !== 'cut') this.drawing.place(tool);
  }
}
