import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { Docs } from './data/docs';
import { LevelIcon } from './level-icons';
import { LEVELS, type LevelId, levelOf, nameOfOne } from './taxonomy';
import { BASIC_DOCS, componentsOf, GROUPS, titleOf } from './purposes';
import { sceneOf } from './scenes';
import { Tile } from './tile';

/**
 * Everything for one purpose on one sheet, each component running at the size it has in an app. A
 * cell grows from the width of what is in it, so a row is always full and nothing is scaled.
 */
@Component({
  selector: 'sc-purpose',
  imports: [FormsModule, LevelIcon, RouterLink, SelectButton, Tag, Tile],
  template: `
    @if (purpose(); as purpose) {
      @if (choices().length > 2) {
        <p-selectbutton [options]="choices()" optionLabel="label" optionValue="id" [allowEmpty]="false" size="small" [ngModel]="level()" (ngModelChange)="level.set($event)">
          <ng-template #item let-choice>
            @if (choice.id !== 'all') { <sc-level-icon [level]="choice.id" /> }
            {{ choice.label }}
          </ng-template>
        </p-selectbutton>
      }

      <ul class="sheet">
        @for (item of shown(); track item.name) {
          <li class="cell" [style.flex-basis]="'calc(' + item.width + 'px + 4rem)'">
            <sc-tile [name]="item.name" [style.max-width.px]="item.width" />
            <div class="caption">
              <h2><a [routerLink]="['/component', item.name]">{{ item.title }}</a></h2>
              @if (item.level; as level) { <p-tag severity="secondary"><sc-level-icon [level]="level.id" /> {{ one(level) }}</p-tag> }
            </div>
          </li>
        }
      </ul>
    } @else {
      <p>There is no group with this name.</p>
    }
  `,
  styles: `
    p-selectbutton { display: inline-flex; margin-bottom: 1.25rem; }
    ul { margin: 0; padding: 0; list-style: none; }

    .sheet { display: flex; flex-wrap: wrap; gap: 1px; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); }
    .cell { position: relative; display: flex; flex: 1 1 20rem; flex-direction: column; min-width: min(100%, 15rem); box-sizing: border-box; padding: 2rem 2rem 1.25rem; background: var(--p-content-background); }
    sc-tile { flex: 1; width: 100%; margin: 0 auto 1.75rem; }
    .caption { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .caption h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    .caption a { color: inherit; text-decoration: none; }
    .caption a::after { position: absolute; inset: 0; content: ''; }
    .caption a:focus-visible { outline: none; }
    .cell:hover .caption a { color: var(--p-primary-color); }
    .cell:hover .caption a::after { box-shadow: inset 0 0 0 1px var(--p-primary-color); }
    .caption a:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  `,
})
export class PurposePage {
  private readonly docs = inject(Docs);
  /** From the route. */
  readonly purposeId = input.required<string>({ alias: 'purpose' });
  protected readonly level = signal<LevelId | 'all'>('all');
  protected readonly one = nameOfOne;

  protected readonly purpose = computed(() => GROUPS.find((purpose) => purpose.id === this.purposeId()));
  protected readonly all = computed(() => {
    const purpose = this.purpose();
    const docs = new Map([...this.docs.components(), ...BASIC_DOCS].map((component) => [component.name, component]));
    return (purpose ? componentsOf(purpose) : []).flatMap((name) => {
      const doc = docs.get(name);
      return doc ? [{ name, title: titleOf(doc), level: levelOf(name), width: sceneOf(name).width }] : [];
    });
  });
  protected readonly choices = computed(() => {
    const levels = LEVELS.map((level) => ({ id: level.id, name: level.name, count: this.all().filter((item) => item.level?.id === level.id).length }));
    return [{ id: 'all', name: 'All', count: this.all().length }, ...levels.filter((level) => level.count)].map(({ id, name, count }) => ({ id, label: `${name} ${count}` }));
  });
  protected readonly shown = computed(() => this.all().filter((item) => this.level() === 'all' || item.level?.id === this.level()));
}
