import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMiniMonth } from 'optimus-ext/mini-month';
import { Daily } from './daily';
import { Desk } from './desk';
import { Links } from './links';
import { LOOK } from './look';
import { splitNote } from './properties';
import { whereOf } from './walk';
import { count, dateOf, formatDate, today } from './words';

/** A small month: a day with a dot has a note, and a press on another day makes one. Under it the last days. */
@Component({
  selector: 'ox-notes-days',
  imports: [Button, OxMiniMonth],
  template: `
    <ox-mini-month [date]="daily.day()" [marked]="daily.marked()" (onDayClick)="daily.open($event.date, whereOf($event.originalEvent))" />
    <div class="line steps">
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-angle-left" ariaLabel="Daily note before" (onClick)="daily.step(-1)" />
      <p-button class="grow" size="small" severity="secondary" [outlined]="true" [fluid]="true" label="Today" (onClick)="daily.open()" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-angle-right" ariaLabel="Daily note after" (onClick)="daily.step(1)" />
    </div>
    <ul>
      @for (day of last(); track day.id) {
        <li><button type="button" class="plain focus" [attr.aria-current]="desk.file()?.id === day.id ? 'page' : null" (click)="desk.openFile(day.id, whereOf($event))"><span class="line"><strong class="grow cut">{{ day.name }}</strong>@if (day.todo) { <span class="muted tiny">{{ day.todo }}</span> }</span><span class="muted tiny says">{{ day.says }}</span></button></li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; padding: 0.25rem 0.75rem 2rem; }
    ox-mini-month { justify-self: center; width: 100%; max-width: 20rem; }
    li .plain { display: grid; padding: 0.5rem; border-radius: var(--p-content-border-radius); }
    li .plain:hover { background: var(--p-content-hover-background); }
    li [aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    li [aria-current] .muted { color: inherit; opacity: 0.85; }
    li strong { font-size: 0.875rem; font-weight: 600; }
    .says { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
  `],
})
export class DaysPanel {
  protected readonly daily = inject(Daily);
  protected readonly desk = inject(Desk);
  private readonly links = inject(Links);
  protected readonly whereOf = whereOf;
  protected readonly last = computed(() =>
    this.daily.days().slice(0, 14).map((day) => {
      const file = this.daily.note(day)!;
      const open = this.links.facts(file).tasks.filter(({ done }) => !done).length;
      const says = splitNote(file.text).body.split('\n').find((line) => line.trim() && !/^(#|[-*+] |\||>)/.test(line)) ?? '';
      return { id: file.id, name: day === today() ? 'Today' : formatDate(dateOf(day), 'dddd D MMMM'), todo: open ? count(open, 'open task') : '', says: says.replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/[*=`]/g, '') };
    }),
  );
}
