import { Directive, ElementRef, inject, input, output } from '@angular/core';
import { readHref } from './link-text';
import { Walk } from './walk';

/** A link somebody rests on, with its place on the page. */
export interface Rested {
  readonly element: Element;
  readonly target: string;
  readonly heading: string;
}

/**
 * Follows the links to notes and tags in a text, wherever they are in it: a click opens in this tab, with Ctrl or
 * Command (or the middle button) in a new one, with Alt as well beside it.
 */
@Directive({
  selector: '[oxNotesFollow]',
  host: { class: 'follows', '(click)': 'press($event)', '(auxclick)': '$event.button === 1 && press($event)', '(pointerover)': 'over($event)', '(focusin)': 'over($event)' },
})
export class Follow {
  /** The note that the text is of: a link with only a heading stays in it. */
  readonly oxNotesFollow = input<string>('');
  readonly onRest = output<Rested>();
  private readonly walk = inject(Walk);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected press(event: MouseEvent): void {
    if (event.defaultPrevented) return;
    const tag = (event.target as Element).closest<HTMLElement>('[data-tag]')?.dataset['tag'];
    const link = (event.target as Element).closest('a');
    const goal = tag ? { tag } : link && readHref(link.getAttribute('href') ?? '');
    // A text in a text (an embed) has its own directive.
    if (!goal || (event.target as Element).closest('.follows') !== this.host) {
      // In the editor a click puts the caret in a link to a site; with Ctrl it opens.
      return;
    }
    event.preventDefault();
    this.walk.to(goal, event, this.oxNotesFollow());
  }
  protected over(event: Event): void {
    const element = (event.target as Element).closest?.('a.note-link');
    const goal = element && readHref(element.getAttribute('href') ?? '');
    if (element && goal && 'target' in goal) this.onRest.emit({ element, ...goal });
  }
}
