import { Injectable, computed, signal } from '@angular/core';
import { gripsOf, lineWidth, moved, resized, worthIt } from './marks';
import type { Box, Mark, MarkType, Picture, Point, Tone } from './model';
import { newId } from './words';

export type Tool = 'choose' | MarkType | 'cut';
interface Sheet {
  readonly marks: readonly Mark[];
  readonly cut: Box | null;
}

/** Drawing on one picture: what is on it, which mark is chosen, and the way back and forth. */
@Injectable()
export class Drawing {
  readonly picture = signal<Picture | null>(null);
  readonly tool = signal<Tool>('box');
  readonly tone = signal<Tone>('red');
  readonly chosen = signal<string | null>(null);
  private readonly sheet = signal<Sheet>({ marks: [], cut: null });
  private readonly past = signal<readonly Sheet[]>([]);
  private readonly future = signal<readonly Sheet[]>([]);
  /** The mark that is being drawn, moved or given another size: on the screen, not in the history. */
  readonly making = signal<Mark | null>(null);
  readonly cutting = signal<Box | null>(null);

  readonly marks = computed(() => {
    const [{ marks }, making] = [this.sheet(), this.making()];
    return !making ? marks : marks.some(({ id }) => id === making.id) ? marks.map((own) => (own.id === making.id ? making : own)) : [...marks, making];
  });
  readonly cut = computed(() => this.cutting() ?? this.sheet().cut);
  readonly mark = computed(() => this.marks().find(({ id }) => id === this.chosen()) ?? null);
  readonly grips = computed(() => (this.mark() ? gripsOf(this.mark()!) : []));
  readonly line = computed(() => lineWidth(this.picture()?.width ?? 1000));
  readonly canUndo = computed(() => this.past().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);

  begin(picture: Picture): void {
    this.picture.set(picture);
    this.sheet.set({ marks: picture.marks, cut: picture.cut ?? null });
    this.past.set([]);
    this.future.set([]);
    this.chosen.set(null);
    this.making.set(null);
    this.cutting.set(null);
  }
  /** The picture with everything on it. */
  readonly result = computed<Picture>(() => ({ ...this.picture()!, ...this.sheet() }));

  private put(next: Partial<Sheet>): void {
    this.past.update((all) => [...all, this.sheet()].slice(-60));
    this.future.set([]);
    this.sheet.update((own) => ({ ...own, ...next }));
  }
  undo(): void {
    this.step(this.past, this.future);
  }
  redo(): void {
    this.step(this.future, this.past);
  }
  private step(from: typeof this.past, to: typeof this.past): void {
    const last = from().at(-1);
    if (!last) return;
    to.update((all) => [...all, this.sheet()]);
    from.update((all) => all.slice(0, -1));
    this.sheet.set(last);
    if (!last.marks.some(({ id }) => id === this.chosen())) this.chosen.set(null);
  }

  /** A new mark that begins at a place and has no size yet. */
  start(type: MarkType, at: Point): Mark {
    const own = { id: newId('mark'), tone: this.tone() };
    switch (type) {
      case 'box':
      case 'hide': return { ...own, type, ...at, width: 0, height: 0 };
      case 'arrow': return { ...own, type, from: at, to: at };
      case 'pen': return { ...own, type, points: [at] };
      case 'text': return { ...own, type, at, text: '' };
      case 'number': return { ...own, type, at };
    }
  }
  /** Keeps what is being made, when it is large enough to be meant. */
  finish(): void {
    const making = this.making();
    this.making.set(null);
    if (!making || !worthIt(making, this.line())) return;
    const { marks } = this.sheet();
    const were = marks.find(({ id }) => id === making.id);
    if (were === making) return;
    this.put({ marks: were ? marks.map((own) => (own.id === making.id ? making : own)) : [...marks, making] });
    this.chosen.set(making.type === 'pen' ? null : making.id);
  }
  finishCut(): void {
    const cut = this.cutting();
    this.cutting.set(null);
    if (cut && cut.width > this.line() * 8 && cut.height > this.line() * 8) this.put({ cut });
    this.tool.set('choose');
  }
  uncut(): void {
    this.put({ cut: null });
  }
  drop(id = this.chosen()): void {
    if (!id) return;
    this.put({ marks: this.sheet().marks.filter((own) => own.id !== id) });
    this.chosen.set(null);
  }
  paint(tone: Tone): void {
    this.tone.set(tone);
    const mark = this.mark();
    if (mark && mark.type !== 'hide' && mark.tone !== tone) this.put({ marks: this.sheet().marks.map((own) => (own.id === mark.id ? { ...own, tone } : own)) });
  }
  /** Moves the chosen mark a little, or its last corner. */
  nudge(by: Point, corner: boolean): void {
    const mark = this.mark();
    if (!mark) return;
    const grips = gripsOf(mark);
    const at = grips.length === 4 ? 2 : 1;
    this.making.set(corner && grips.length ? resized(mark, at, { x: grips[at].x + by.x, y: grips[at].y + by.y }) : moved(mark, by));
    this.finish();
  }
  /** Puts a mark in the middle: drawing without a mouse. */
  place(type: MarkType): void {
    const { width, height } = this.picture()!;
    const [middle, size] = [{ x: width / 2, y: height / 2 }, this.line() * 40];
    const mark = this.start(type, middle);
    this.making.set('from' in mark ? { ...mark, from: { x: middle.x - size, y: middle.y + size / 2 } } : 'width' in mark ? { ...mark, x: middle.x - size / 2, y: middle.y - size / 4, width: size, height: size / 2 } : 'points' in mark ? { ...mark, points: [{ x: middle.x - size / 2, y: middle.y }, { x: middle.x + size / 2, y: middle.y }] } : mark);
    this.finish();
    this.chosen.set(mark.id);
  }
  /** Chooses the next mark, in the order they were drawn. */
  next(): void {
    const { marks } = this.sheet();
    if (marks.length) this.chosen.set(marks[(marks.findIndex(({ id }) => id === this.chosen()) + 1) % marks.length].id);
  }
}
