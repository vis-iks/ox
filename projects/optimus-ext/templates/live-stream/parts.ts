import { Component, computed, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxNameColor } from 'optimus-ext/name-color';
import { shortCount } from './model';

/** The picture of a channel or person; a ring says that the channel is live. */
@Component({
  selector: 'ox-live-stream-face',
  imports: [Avatar, OxNameColor],
  template: `<p-avatar shape="circle" [class.ring]="live()" [label]="name().charAt(0).toUpperCase()" [oxNameColor]="name()" aria-hidden="true" />`,
  host: { '[style.--size]': 'size()' },
  styles: `
    :host { display: inline-flex; flex: none; }
    p-avatar { width: var(--size); height: var(--size); font-size: calc(var(--size) * 0.44); }
    .ring { outline: 2px solid var(--p-red-500); outline-offset: 2px; }
  `,
})
export class Face {
  readonly name = input.required<string>();
  /** Any CSS length. */
  readonly size = input('2rem');
  readonly live = input(false);
}

/** A button with only an icon; its name shows on hover. `on` for one that is pressed. */
@Component({
  selector: 'ox-live-stream-tool',
  imports: [ButtonModule, Tooltip],
  template: `<p-button type="button" size="small" [icon]="icon()" [severity]="danger() ? 'danger' : on() ? 'primary' : 'secondary'" [text]="true" [rounded]="true" [disabled]="disabled()" [ariaLabel]="label()" [pt]="pt()" [pTooltip]="label()" [tooltipPosition]="side()" [showDelay]="300" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Tool {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly on = input<boolean | null>(null);
  readonly danger = input(false);
  readonly disabled = input(false);
  readonly side = input<'top' | 'bottom'>('top');
  protected readonly pt = computed(() => ({ root: { 'aria-pressed': this.on() } }));
}

/** A red dot and how many watch. */
@Component({
  selector: 'ox-live-stream-count',
  template: `<i aria-hidden="true"></i>{{ long() ? viewers().toLocaleString('en') : short() }}<span class="hidden"> watching</span>`,
  styles: `
    :host { position: relative; display: inline-flex; flex: none; align-items: center; gap: 0.375rem; font-size: 0.875rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    i { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--p-red-500); }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
})
export class Count {
  readonly viewers = input.required<number>();
  readonly long = input(false);
  protected readonly short = computed(() => shortCount(this.viewers()));
}

/** What a stream is about, in a few words. */
@Component({
  selector: 'ox-live-stream-tags',
  template: `
    @for (tag of tags(); track tag) {
      <span>{{ tag }}</span>
    }
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    span { padding: 0.125rem 0.5rem; border-radius: 1rem; background: var(--p-content-hover-background); color: var(--p-text-muted-color); font-size: 0.8125rem; white-space: nowrap; }
  `,
})
export class Tags {
  readonly tags = input.required<readonly string[]>();
}

const RELATIVE = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto', style: 'narrow' });
/** `5 min ago`, `yesterday`, `12 Mar`: short, for a list. */
export function when(at: number, now = Date.now()): string {
  const minutes = Math.round((now - at) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return RELATIVE.format(-minutes, 'minute');
  if (minutes < 24 * 60) return RELATIVE.format(-Math.round(minutes / 60), 'hour');
  if (minutes < 7 * 24 * 60) return RELATIVE.format(-Math.round(minutes / 1440), 'day');
  return new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
/** The whole date, for a title. */
export const fullDate = (at: number): string => new Date(at).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
export const timeOf = (at: number): string => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** The day and hour of a planned stream. */
export function slotDate(day: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + day);
  date.setHours(hour, 0, 0, 0);
  return date;
}
