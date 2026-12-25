import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { LOOK } from './look';
import { Pages, type TodoOf } from './pages';
import { TodoRow } from './todo-row';
import { dayFromNow, groupBy, today } from './words';

/** Every task that is written on a page, in one list. Ticking one here ticks it on its page. */
@Component({
  selector: 'ox-wiki-tasks',
  imports: [Checkbox, FormsModule, InputText, OxEmptyState, Select, SelectButton, TodoRow],
  template: `
    <div class="line wrap tools">
      <p-selectbutton size="small" ariaLabel="Whose tasks" [allowEmpty]="false" optionLabel="name" optionValue="id" [options]="whose" [ngModel]="who()" (ngModelChange)="who.set($event)" />
      <input pInputText pSize="small" type="search" placeholder="Find a task" aria-label="Find a task" [ngModel]="words()" (ngModelChange)="words.set($event)" />
      <p-select size="small" ariaLabel="Order" appendTo="body" optionLabel="name" optionValue="id" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
      <label class="line"><p-checkbox binary [ngModel]="done()" (ngModelChange)="done.set($event)" />Also what is done</label>
    </div>
    @for (group of groups(); track group.name) {
      <section class="box" [attr.aria-label]="group.name">
        <header><h2 class="sub" [class.bad]="group.late">{{ group.name }}</h2><span class="muted number">{{ group.todos.length }}</span></header>
        <div class="in">@for (own of group.todos; track own.page.id + '-' + own.at) { <ox-wiki-todo [todo]="own" [paged]="order() !== 'page'" /> }</div>
      </section>
    } @empty { <ox-empty-state [kind]="words() ? 'no-results' : 'empty'" [title]="words() ? 'No task with these words' : 'Nothing left to do'" text="Write a task on a page and name somebody in it with @: it shows up here." icon="pi pi-check-square" [showActionButton]="false" /> }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 60rem; margin-inline: auto; } .tools { gap: 0.5rem 0.75rem; } input { width: 13rem; } .box { container-type: inline-size; } .in { padding: 0.25rem 1rem; } .in > * + * { border-top: 1px solid var(--p-content-border-color); }`],
})
export class TasksPage {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly whose = [{ id: 'me', name: 'For you' }, { id: 'asked', name: 'On your pages' }, { id: 'all', name: 'Everybody' }];
  protected readonly orders = [{ id: 'due', name: 'By day' }, { id: 'page', name: 'By page' }, { id: 'who', name: 'By person' }];
  protected readonly who = signal('me');
  protected readonly order = signal('due');
  protected readonly words = signal('');
  protected readonly done = signal(false);

  protected readonly groups = computed(() => {
    const [who, words, me] = [this.who(), this.words().toLowerCase(), this.desk.viewer()];
    const found = this.pages.todos().filter((own) => (this.done() || !own.done) && (who === 'all' || (who === 'me' ? own.who === me : own.page.owner === me)) && `${own.text} ${own.page.title}`.toLowerCase().includes(words));
    if (this.order() === 'page') return this.by(found, ({ page }) => `${page.icon} ${page.title}`);
    if (this.order() === 'who') return this.by(found, (own) => (own.who ? this.desk.person(own.who).name : 'Nobody yet'));
    const [now, week] = [today(), dayFromNow(7)];
    const open = found.filter((own) => !own.done).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));
    return [
      { name: 'Late', late: true, todos: open.filter(({ due }) => due && due < now) },
      { name: 'This week', late: false, todos: open.filter(({ due }) => due && due >= now && due <= week) },
      { name: 'Later', late: false, todos: open.filter(({ due }) => due && due > week) },
      { name: 'Without a day', late: false, todos: open.filter(({ due }) => !due) },
      { name: 'Done', late: false, todos: found.filter((own) => own.done) },
    ].filter(({ todos }) => todos.length);
  });

  private by(todos: readonly TodoOf[], name: (todo: TodoOf) => string): readonly { name: string; late: boolean; todos: readonly TodoOf[] }[] {
    return groupBy(todos, name).map(([own, all]) => ({ name: own, late: false, todos: all }));
  }
}
