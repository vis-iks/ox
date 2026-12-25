import { CdkConnectedOverlay, type ConnectedPosition } from '@angular/cdk/overlay';
import { Component, effect, signal, untracked } from '@angular/core';
import type { SuggestionProps } from '@tiptap/suggestion';
import type { LinkChoice } from './link-choices';

let next = 0;
/** The list of notes under the caret, with the look of the one of `ox-rich-text`. */
@Component({
  selector: 'ox-notes-suggest',
  imports: [CdkConnectedOverlay],
  template: `
    <span class="p-hidden-accessible" role="status">{{ said() }}</span>
    @if (place(); as origin) {
      <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="true" [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayPush]="true">
        <ul class="ox-rich-text-list" role="listbox" [id]="id" aria-label="Notes to link to" style="width: min(26rem, calc(100vw - 1rem))">
          @for (choice of choices(); track choice.id; let at = $index) {
            <li role="option" class="ox-rich-text-option" [class.ox-rich-text-option-active]="at === active()" [id]="id + '-' + at" [attr.aria-selected]="at === active()" (mousedown)="$event.preventDefault(); pick(at)" (mouseenter)="active.set(at)">
              <i class="ox-rich-text-option-icon {{ choice.icon }}" aria-hidden="true"></i><span class="ox-rich-text-option-label">{{ choice.label }}</span><span class="ox-rich-text-option-description">{{ choice.detail }}</span>
            </li>
          }
        </ul>
      </ng-template>
    }
  `,
})
export class SuggestList {
  protected readonly id = `ox-notes-suggest-${++next}`;
  protected readonly choices = signal<readonly LinkChoice[]>([]);
  protected readonly place = signal<{ readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null>(null);
  protected readonly active = signal(0);
  protected readonly said = signal('');
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ];
  private readonly props = signal<SuggestionProps<LinkChoice> | null>(null);

  constructor() {
    effect(() => {
      const row = `${this.id}-${this.active()}`;
      if (untracked(this.place)) setTimeout(() => document.getElementById(row)?.scrollIntoView({ block: 'nearest' }));
    });
  }

  show(props: SuggestionProps<LinkChoice> | null): void {
    this.props.set(props);
    const box = props?.items.length ? props.clientRect?.() : null;
    this.place.set(box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null);
    this.choices.set(props?.items ?? []);
    this.active.set(0);
    this.say();
  }
  key(event: KeyboardEvent): boolean {
    const many = this.choices().length;
    if (!this.place()) return false;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') this.active.update((at) => (at + (event.key === 'ArrowDown' ? 1 : many - 1)) % many);
    else if ((event.key === 'Enter' && !event.isComposing) || event.key === 'Tab') this.pick(this.active());
    else if (event.key === 'Escape') {
      event.stopPropagation();
      this.show(null);
    } else return false;
    this.say();
    return true;
  }
  protected pick(at: number): void {
    const choice = this.choices()[at];
    if (choice) this.props()?.command(choice);
  }
  /** The caret stays in the text, so the line that would be picked is spoken. */
  private say(): void {
    const choice = this.choices()[this.active()];
    this.said.set(this.place() && choice ? `${choice.label}, ${choice.detail}. ${this.active() + 1} of ${this.choices().length}` : '');
  }
}
