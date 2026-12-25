import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxReorderList, type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { Book } from './book';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Stage } from './model';
import { SellerFace } from './parts';
import { TemplateEditor } from './template-editor';
import { count, money } from './words';

/** How you sell: the stages with their chances, why deals are lost, the mails you send often, and who has which target. */
@Component({
  selector: 'ox-crm-settings',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, InputNumber, InputText, OxInlineEdit, OxReorderList, SellerFace, TemplateEditor],
  template: `
    <section class="stack tight" aria-label="Stages">
      <div><h2 class="sub">Stages of a deal</h2><p class="muted small">The chance decides what the forecast counts on. A deal that stays longer than usual gets a mark.</p></div>
      <div class="box">
        <div class="row stage head muted small" aria-hidden="true"><span class="grip"></span><span class="grow">Name</span><span class="chance">Chance</span><span class="usual">Usual time</span><span class="many"></span><span class="last"></span></div>
        <div cdkDropList [oxReorderList]="ids()" (onReorder)="reorder($event)">
          @for (stage of desk.openStages(); track stage.id) {
            <div cdkDrag class="row stage" [attr.data-reorder-label]="stage.name">
              <button type="button" cdkDragHandle class="grip" [attr.aria-label]="'Move ' + stage.name" title="Drag, or Alt and an arrow"><i class="pi pi-bars" aria-hidden="true"></i></button>
              <ox-inline-edit class="grow" [ariaLabel]="'Name of ' + stage.name" [value]="stage.name" (onCommit)="change(stage, { name: '' + $event })" />
              <p-inputnumber size="small" inputStyleClass="chance" suffix="%" [ariaLabel]="'Chance in ' + stage.name" [min]="0" [max]="100" [ngModel]="stage.chance" (ngModelChange)="change(stage, { chance: $event ?? 0 })" />
              <p-inputnumber size="small" inputStyleClass="usual" suffix=" days" placeholder="Any time" [ariaLabel]="'Usual days in ' + stage.name" [min]="1" [ngModel]="stage.days" (ngModelChange)="change(stage, { days: $event })" />
              <span class="muted small number many">{{ words(many(stage.id), 'deal') }}</span>
              <p-button class="last" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + stage.name" title="Delete" [disabled]="desk.openStages().length < 2" (onClick)="book.removeStage(stage.id)" />
            </div>
          }
        </div>
      </div>
      <form class="line" (ngSubmit)="add()"><input pInputText pSize="small" name="stage" autocomplete="off" aria-label="New stage" placeholder="New stage" [ngModel]="name()" (ngModelChange)="name.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!name().trim()" /></form>
    </section>
    <section class="stack tight" aria-label="Templates">
      <div><h2 class="sub">Mails you send often</h2><p class="muted small">{{ hint }}</p></div>
      <ox-crm-templates />
    </section>
    <section class="stack tight" aria-label="Reasons">
      <h2 class="sub">Why deals are lost</h2>
      <div class="box">@for (reason of desk.reasons(); track reason) { <div class="row"><span class="grow">{{ reason }}</span><span class="muted small number">{{ words(lost(reason), 'deal') }}</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + reason" title="Delete" [disabled]="desk.reasons().length < 2" (onClick)="removeReason(reason)" /></div> }</div>
      <form class="line" (ngSubmit)="addReason()"><input pInputText pSize="small" name="reason" autocomplete="off" aria-label="New reason" placeholder="New reason" [ngModel]="reason()" (ngModelChange)="reason.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!reason().trim()" /></form>
    </section>
    <section class="stack tight" aria-label="People">
      <h2 class="sub">Who sells</h2>
      <div class="box">@for (own of desk.team; track own.id) { <div class="row person"><ox-crm-seller [id]="own.id" /><span class="grow cut">{{ own.name }}<span class="muted small cut role">{{ own.role }}</span></span><span class="muted small number">{{ euros(own.target) }} a month</span></div> }</div>
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 46rem); align-content: start; gap: 1.75rem; padding-bottom: 2rem; }
      .row { display: flex; align-items: center; gap: 0.75rem; min-height: 3rem; box-sizing: border-box; padding: 0.375rem 0.5rem 0.375rem 1rem; background: var(--p-content-background); }
      .row + .row, .head + div > .row { border-top: 1px solid var(--p-content-border-color); }
      .stage { padding-inline-start: 0.5rem; }
      .head { min-height: 2.25rem; background: var(--p-content-hover-background); }
      .person { padding-inline-end: 1rem; }
      .role { display: block; }
      .grip { display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); cursor: grab; }
      .head .grip { height: auto; }
      button.grip:hover { background: var(--p-content-hover-background); }
      .chance, .stage ::ng-deep .chance { box-sizing: border-box; width: 4.5rem; }
      .usual, .stage ::ng-deep .usual { box-sizing: border-box; width: 6rem; }
      .many { width: 4rem; text-align: end; }
      .last { flex: none; width: 2.1875rem; }
      form input { width: 14rem; }
      @media (max-width: 40rem) { .head, .many { display: none; } .stage { flex-wrap: wrap; } .stage ox-inline-edit { flex-basis: calc(100% - 7rem); } .stage p-inputnumber { order: 1; } .stage p-inputnumber:first-of-type { margin-inline-start: 2.75rem; } }
    `,
  ],
})
export class SettingsPage {
  protected readonly desk = inject(Desk);
  protected readonly book = inject(Book);
  protected readonly words = count;
  protected readonly euros = money;
  protected readonly hint = 'With {first name}, {company} and {me}, which are filled in when you use one.';
  protected readonly ids = computed(() => this.desk.openStages().map(({ id }) => id));
  protected readonly name = signal('');
  protected readonly reason = signal('');

  protected change(stage: Stage, patch: Partial<Stage>): void {
    if (patch.name !== undefined && !patch.name.trim()) return;
    this.desk.stages.update((all) => all.map((own) => (own.id === stage.id ? { ...own, ...patch } : own)));
  }
  /** Won and lost stay at the end. */
  protected reorder(event: ReorderMove): void {
    this.desk.stages.update((all) => [...applyReorder(all.filter(({ end }) => !end), event), ...all.filter(({ end }) => end)]);
  }
  protected add(): void {
    const name = this.name().trim();
    if (!name) return;
    const open = this.desk.openStages();
    this.desk.stages.set([...open, { id: `stage-${Date.now()}`, name, chance: open.at(-1)?.chance ?? 50, days: 14 }, ...this.desk.stages().filter(({ end }) => end)]);
    this.name.set('');
  }
  protected many(id: string): number {
    return this.book.deals().filter(({ stage }) => stage === id).length;
  }
  protected lost(reason: string): number {
    return this.book.deals().filter((own) => own.reason === reason).length;
  }
  protected addReason(): void {
    const reason = this.reason().trim();
    if (reason && !this.desk.reasons().includes(reason)) this.desk.reasons.update((all) => [...all, reason]);
    this.reason.set('');
  }
  protected removeReason(reason: string): void {
    const before = this.desk.reasons();
    this.desk.reasons.set(before.filter((own) => own !== reason));
    this.desk.undoable(`“${reason}” is deleted`, () => this.desk.reasons.set(before));
  }
}
