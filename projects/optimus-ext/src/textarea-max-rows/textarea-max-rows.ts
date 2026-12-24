import { DestroyRef, Directive, afterNextRender, effect, inject, input, numberAttribute } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Textarea } from '@openng/optimus-ui/textarea';

/**
 * `oxMaxRows` on `<textarea pTextarea autoResize>`: grows with its text up to that many lines,
 * then scrolls (a chat or comment composer).
 *
 * It works with Optimus's own `autoResize`, which sets the height to `scrollHeight` and, when that
 * reaches the element's inline `max-height`, pins it there and scrolls. So this directive
 *  - writes the inline `max-height` for N lines (Optimus reads it), and
 *  - after each of Optimus's resizes (`onResize`) adds the border that `scrollHeight` leaves out,
 *    so the field is not 2px short (a scrollbar at the cap, a clipped line in a single-line field).
 * `null` (the default) leaves Optimus's behaviour as it is.
 */
@Directive({
  selector: 'textarea[pTextarea][oxMaxRows]',
  exportAs: 'oxMaxRows',
})
export class OxMaxRows {
  private readonly textarea = inject(Textarea);

  /** The most lines the field grows to before it scrolls; `null` or `0` grows without a limit. */
  readonly oxMaxRows = input<number | null, unknown>(null, {
    transform: (value: unknown) => {
      const rows = numberAttribute(value, 0);
      return rows > 0 ? rows : null;
    },
  });

  constructor() {
    const el = this.textarea.el.nativeElement as HTMLTextAreaElement;

    // Re-measure when the limit changes (and once the field exists): Optimus's resize reads the
    // inline max-height, so set it first, then let Optimus resize and our correction follow.
    effect(() => {
      this.oxMaxRows();
      this.applyLimit(el);
      if (this.textarea.autoResize) this.textarea.resize();
    });

    this.textarea.onResize.pipe(takeUntilDestroyed()).subscribe(() => this.correct(el));

    // A field that is made while it is hidden measures nothing: measure again when it gets a width, or another one.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      let width = el.offsetWidth;
      let frame = 0;
      const observer = new ResizeObserver(() => {
        if (el.offsetWidth === width) return;
        width = el.offsetWidth;
        cancelAnimationFrame(frame);
        // In the next frame: a field that resizes itself inside its own observer is reported as a loop.
        frame = requestAnimationFrame(() => width && this.textarea.autoResize && this.textarea.resize());
      });
      observer.observe(el);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      });
    });
  }

  /** The height of `rows` lines in the field's own box model. */
  private limit(el: HTMLTextAreaElement, rows: number): number {
    const style = getComputedStyle(el);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.2; // `normal` is not a number
    let height = rows * lineHeight;
    if (style.boxSizing === 'border-box') {
      height +=
        Number.parseFloat(style.paddingTop) +
        Number.parseFloat(style.paddingBottom) +
        Number.parseFloat(style.borderTopWidth) +
        Number.parseFloat(style.borderBottomWidth);
    }
    return height;
  }

  private applyLimit(el: HTMLTextAreaElement): void {
    const rows = this.oxMaxRows();
    el.style.maxHeight = rows === null || !this.textarea.autoResize ? '' : `${this.limit(el, rows)}px`;
  }

  /** After Optimus sized the field: add the border it leaves out, keep the cap, scroll only past it. */
  private correct(el: HTMLTextAreaElement): void {
    if (!this.textarea.autoResize) return;
    const rows = this.oxMaxRows();
    this.applyLimit(el); // the font or density may have changed since
    const border = el.offsetHeight - el.clientHeight;
    const wanted = el.scrollHeight + border;
    const max = rows === null ? Infinity : this.limit(el, rows);
    const capped = wanted > max;
    el.style.height = `${capped ? max : wanted}px`;
    el.style.overflowY = capped ? 'auto' : 'hidden';
  }
}
