import { Component, computed, inject, input } from '@angular/core';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Card } from './card';
import { LOOK } from './look';
import type { Person, Sizes } from './model';
import { Staff } from './staff';

const PIECES = [{ id: 'shirt', name: 'Shirt and jacket' }, { id: 'trousers', name: 'Trousers' }, { id: 'shoes', name: 'Safety shoes' }, { id: 'gloves', name: 'Gloves' }] as const;

/** The sizes to order work clothes in. */
@Component({
  selector: 'ox-hrm-clothes',
  imports: [Card, OxInlineEdit],
  template: `<ox-hrm-card title="Work clothes"><dl>@for (piece of pieces; track piece.id) { <div><dt class="muted small">{{ piece.name }}</dt><dd class="strong"><ox-inline-edit size="small" [ariaLabel]="'Size of ' + piece.name.toLowerCase()" [value]="sizes()[piece.id]" [display]="sizes()[piece.id] || '–'" (onCommit)="set(piece.id, '' + $event)" /></dd></div> }</dl></ox-hrm-card>`,
  styles: [LOOK, `:host { display: block; } dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem 1rem; }`],
})
export class ClothesCard {
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly pieces = PIECES;
  protected readonly sizes = computed<Sizes>(() => this.person().sizes ?? { shirt: '', trousers: '', shoes: '', gloves: '' });
  protected set(piece: keyof Sizes, value: string): void {
    this.staff.own(this.person().id, { sizes: { ...this.sizes(), [piece]: value.trim() } });
  }
}
