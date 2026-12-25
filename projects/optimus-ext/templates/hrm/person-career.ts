import { Component, computed, inject, input, viewChild } from '@angular/core';
import { AimsCard } from './aims-card';
import { CoursesCard } from './courses-card';
import { GrowthCard } from './growth-card';
import { LOOK } from './look';
import type { Person } from './model';
import { PathCard } from './path-card';
import { SkillsCard } from './skills-card';
import { Staff } from './staff';

/** Where somebody comes from, what they can, and where they want to go. */
@Component({
  selector: 'ox-hrm-career',
  imports: [AimsCard, CoursesCard, GrowthCard, PathCard, SkillsCard],
  template: `
    <div class="stack"><ox-hrm-path [person]="person()" /><ox-hrm-skills [person]="person()" /></div>
    <div class="stack">
      @if (work()) { <ox-hrm-growth [person]="person()" /><ox-hrm-aims [person]="person()" /><ox-hrm-courses [person]="person()" [wanted]="learn()" (wantedChange)="growth()?.learn.set($event)" /> }
    </div>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1.25rem; } .stack { gap: 1.25rem; } @container (max-width: 52rem) { :host { grid-template-columns: minmax(0, 1fr); } }`],
})
export class PersonCareer {
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly work = computed(() => this.staff.may('work', this.person().id));
  protected readonly growth = viewChild(GrowthCard);
  protected readonly learn = computed(() => this.growth()?.learn() ?? null);
}
