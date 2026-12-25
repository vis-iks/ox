import { Component, computed, inject, input } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';
import { timeAgo } from 'optimus-ext/time-ago';
import { seenAs } from './model';
import { Places } from './places';

/** Somebody's picture, with a dot that says whether they are there. */
@Component({
  selector: 'ox-team-chat-face',
  imports: [OxPersonAvatar],
  template: `
    <ox-person-avatar decorative [name]="who().name" [size]="size()" />
    @if (presence()) { <span class="dot" [class]="who().presence" role="img" [attr.aria-label]="label()"></span> }
  `,
  host: { '[style.--size]': 'size()' },
  styles: `
    :host { position: relative; display: inline-flex; flex: none; }
    .dot { position: absolute; right: -2px; bottom: -2px; box-sizing: border-box; width: max(0.75rem, calc(var(--size) * 0.3)); height: max(0.75rem, calc(var(--size) * 0.3)); border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-surface-400); }
    .online { background: var(--p-green-500); }
    .away { background: var(--p-orange-400); }
    .busy { background: var(--p-red-500); }
  `,
})
export class Face {
  private readonly places = inject(Places);
  readonly id = input.required<string>();
  /** Any CSS length. */
  readonly size = input('2rem');
  readonly presence = input(false);
  protected readonly who = computed(() => this.places.person(this.id()));
  protected readonly label = computed(() => seenAs(this.who().presence));
}

/** A button with only an icon; its name shows on hover. `on` for one that is pressed. */
@Component({
  selector: 'ox-team-chat-tool',
  imports: [ButtonModule, Tooltip],
  template: `<p-button type="button" size="small" [icon]="icon()" [severity]="danger() ? 'danger' : on() ? 'primary' : 'secondary'" [text]="true" [rounded]="true" [disabled]="disabled()" [ariaLabel]="label()" [pt]="pt()" [pTooltip]="label()" tooltipPosition="top" [showDelay]="300" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Tool {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly on = input<boolean | null>(null);
  readonly danger = input(false);
  readonly disabled = input(false);
  protected readonly pt = computed(() => ({ root: { 'aria-pressed': this.on() } }));
}

/** `5m ago`, `yesterday`, `12 Mar`: short, for a list. */
export const when = (iso: string, now?: number): string => timeAgo(iso, now, { locale: 'en-GB', format: 'narrow', dateAfter: 7 });
/** The whole date, for a title. */
export const fullDate = (iso: string): string => new Date(iso).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
