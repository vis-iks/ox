import { Injectable, inject } from '@angular/core';
import type { View } from './model';
import { iconOf, titleOf } from './paths';
import { Vault } from './vault';

/** What a tab is called, and its icon. */
@Injectable()
export class Views {
  private readonly vault = inject(Vault);

  title(view: View): string {
    if (view.kind === 'empty') return 'New tab';
    if (view.kind === 'file') return this.name(view.file);
    return view.around ? `Around ${this.name(view.around)}` : 'Graph';
  }
  icon(view: View): string {
    if (view.kind === 'graph') return 'pi pi-share-alt';
    const file = view.kind === 'file' ? this.vault.file(view.file) : undefined;
    return file ? iconOf(file) : 'pi pi-plus';
  }
  private name(id: string): string {
    const file = this.vault.file(id);
    return file ? titleOf(file) : 'Gone';
  }
}
