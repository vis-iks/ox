import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Card } from './card';
import { PROFILES } from './data';
import { gapsFor } from './growth';
import { LOOK } from './look';
import type { Person } from './model';
import { LEVELS } from './names';
import { Staff } from './staff';

const KNOWN = [...new Set(Object.values(PROFILES).flatMap((own) => Object.keys(own)))].sort();

/** What somebody can, beside what the job asks. The mark on the bar is what it asks. */
@Component({
  selector: 'ox-hrm-skills',
  imports: [AutoComplete, Button, Card, FormsModule],
  template: `
    <ox-hrm-card title="Skills">
      <span acts class="muted small">The line is what the job asks</span>
      <ul>
        @for (own of all(); track own.skill) {
          <li>
            <span class="name">{{ own.skill }}</span>
            @if (may()) {
              <span class="bar" role="radiogroup" [attr.aria-label]="own.skill">
                @for (level of levels; track level) { <button type="button" role="radio" [class.on]="level <= own.level" [class.need]="level === own.need" [attr.aria-checked]="level === own.level" [attr.tabindex]="level === (own.level || 1) ? 0 : -1" [attr.aria-label]="words[level]" [title]="words[level]" (click)="set(own.skill, level)" (keydown)="move($event, own.skill, own.level)"></button> }
              </span>
            } @else { <span class="bar" role="img" [attr.aria-label]="words[own.level] + (own.need ? ', the job asks: ' + words[own.need] : '')">@for (level of levels; track level) { <span [class.on]="level <= own.level" [class.need]="level === own.need"></span> }</span> }
            <span class="small muted word">{{ words[own.level] }}</span>
            @if (may() && !own.need) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + own.skill + ' off'" title="Take off" (onClick)="drop(own.skill)" /> }
          </li>
        } @empty { <li class="muted small">Nothing yet.</li> }
      </ul>
      @if (may()) {
        <form class="line" (ngSubmit)="add()"><p-autocomplete class="grow" name="skill" fluid size="small" appendTo="body" placeholder="Another skill" ariaLabel="Another skill" [suggestions]="found()" (completeMethod)="look($event.query)" [ngModel]="text()" (ngModelChange)="text.set($event)" (onSelect)="add()" /><p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" [disabled]="!text().trim()" /></form>
      }
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ul { display: grid; gap: 0.375rem; }
    li { display: grid; grid-template-columns: minmax(0, 1fr) 9rem 7rem 2rem; align-items: center; gap: 0.75rem; min-height: 2rem; }
    .bar { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.1875rem; }
    .bar > * { position: relative; height: 0.5rem; padding: 0; border: 0; background: var(--p-content-border-color); }
    .bar > :first-child { border-radius: 1rem 0 0 1rem; }
    .bar > :last-child { border-radius: 0 1rem 1rem 0; }
    .bar > .on { background: var(--p-primary-color); }
    .bar > .need::after { position: absolute; top: -0.25rem; right: -0.1875rem; width: 2px; height: 1rem; border-radius: 1px; background: var(--p-text-color); content: ''; }
    button { cursor: pointer; }
    button::before { position: absolute; inset: -0.5rem 0; content: ''; }
    form { margin-top: 0.875rem; }
    @container (max-width: 34rem) { li { grid-template-columns: minmax(0, 1fr) 7rem 2rem; } .word { display: none; } }
  `],
})
export class SkillsCard {
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly levels = [1, 2, 3, 4, 5];
  protected readonly words = LEVELS;
  protected readonly may = computed(() => this.staff.may('work', this.person().id));
  protected readonly text = signal('');
  protected readonly found = signal<string[]>([]);
  /** What the job asks first, then the rest. */
  protected readonly all = computed(() => {
    const own = this.person();
    const asked = gapsFor(own, own.role);
    return [...asked, ...Object.entries(own.skills).filter(([skill]) => !asked.some((gap) => gap.skill === skill)).map(([skill, level]) => ({ skill, level, need: 0 })).sort((a, b) => b.level - a.level)];
  });

  protected set(skill: string, level: number): void {
    this.staff.own(this.person().id, { skills: { ...this.person().skills, [skill]: level } });
  }
  protected move(event: KeyboardEvent, skill: string, level: number): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    const next = Math.min(5, Math.max(1, level + step));
    if (!step) return;
    event.preventDefault();
    this.set(skill, next);
    ((event.target as HTMLElement).parentElement!.children[next - 1] as HTMLElement).focus();
  }
  protected look(query: string): void {
    this.found.set(KNOWN.filter((own) => !(own in this.person().skills) && own.toLowerCase().includes(query.toLowerCase())));
  }
  protected add(): void {
    const skill = this.text().trim();
    if (!skill) return;
    if (!(skill in this.person().skills)) this.set(skill, 1);
    this.text.set('');
  }
  protected drop(skill: string): void {
    const { [skill]: _, ...skills } = this.person().skills;
    this.staff.own(this.person().id, { skills }, `${skill} taken off`);
  }
}
