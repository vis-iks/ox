import { Component, computed, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { Pages } from './pages';
import { Shelf } from './shelf';

/** Chooses the space and the page that something comes under. */
@Component({
  selector: 'ox-wiki-under',
  imports: [FormsModule, Select],
  template: `
    <div class="field"><label [for]="key() + '-space'">Space</label><p-select [inputId]="key() + '-space'" fluid appendTo="body" optionValue="id" optionLabel="name" [options]="spaces()" [ngModelOptions]="{ standalone: true }" [ngModel]="space()" (ngModelChange)="space.set($event); under.set(null)">
      <ng-template #selectedItem let-own><span class="line"><span aria-hidden="true">{{ own.icon }}</span>{{ own.name }}</span></ng-template>
      <ng-template #item let-own><span class="line"><span aria-hidden="true">{{ own.icon }}</span>{{ own.name }}</span></ng-template>
    </p-select></div>
    <div class="field"><label [for]="key() + '-under'">Under</label><p-select [inputId]="key() + '-under'" fluid filter appendTo="body" optionValue="id" optionLabel="name" optionDisabled="no" [options]="places()" [ngModelOptions]="{ standalone: true }" [ngModel]="under() ?? ''" (ngModelChange)="under.set($event || null)">
      <ng-template #item let-own><span class="line" [style.padding-inline-start.rem]="own.level"><span aria-hidden="true">{{ own.icon }}</span>{{ own.name }}</span></ng-template>
    </p-select></div>
  `,
  styles: `:host { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr)); gap: 1rem; } .field { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.375rem; } label { font-size: 0.875rem; font-weight: 500; } .line { display: flex; align-items: center; gap: 0.5rem; }`,
})
export class UnderSelect {
  private readonly pages = inject(Pages);
  private readonly shelf = inject(Shelf);
  readonly key = input.required<string>();
  readonly space = model.required<string>();
  readonly under = model.required<string | null>();
  /** The pages that get another place: they cannot come under themselves. */
  readonly moving = input<readonly string[]>([]);
  protected readonly spaces = computed(() => [...this.pages.writable()]);
  protected readonly places = computed(() => {
    const walk = (nodes: ReturnType<Pages['tree']>, level: number): readonly { id: string; name: string; icon: string; level: number; no: boolean }[] =>
      nodes.flatMap((own) => (own.data!.state === 'live' ? [{ id: own.id, name: own.label, icon: own.icon ?? '', level, no: !this.pages.may(own.data!, 'write') || (this.moving().length > 0 && !this.shelf.takes(this.moving(), this.space(), own.id)) }, ...walk(own.children ?? [], level + 1)] : []));
    return [{ id: '', name: 'At the top of the space', icon: '', level: 0, no: false }, ...walk(this.pages.tree(this.space()), 0)];
  });
}
