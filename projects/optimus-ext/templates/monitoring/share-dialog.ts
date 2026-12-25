import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { resolveRange } from 'optimus-ext/time-range';
import { OxCopyField } from 'optimus-ext/copy-field';
import { Clock } from './clock';
import { Current } from './current';
import { DIALOG } from './dialog';
import { download, fileName, toFile } from './file';
import { spread } from './grid';
import { LOOK } from './look';
import { PanelActions } from './panel-actions';

/** A link to a dashboard or to one panel, the way you see it now, and the dashboard as a file. */
@Component({
  selector: 'ox-monitoring-share',
  imports: [Button, Checkbox, DIALOG, FormsModule, OxCopyField],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Share ' + name()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="$event || current.sharing.set(null)">
      @if (open()) {
        <div class="stack">
          <div class="field"><span class="label">Link</span><ox-copy-field [value]="link()" ariaLabel="Link" /></div>
          <label class="line"><p-checkbox [binary]="true" [ngModel]="own().fixed" (ngModelChange)="set({ fixed: $event })" /><span>Always show the time that is on the screen now</span></label>
          @if (current.board()?.variables?.length) { <label class="line"><p-checkbox [binary]="true" [ngModel]="own().values" (ngModelChange)="set({ values: $event })" /><span>With what is picked at the top</span></label> }
          @if (current.dirty()) { <p class="small muted">What you did not save is not in it.</p> }
          @if (!panel()) { <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-download" label="Download as a file" (onClick)="save()" /></div> }
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `label.line { cursor: pointer; }`],
})
export class ShareDialog {
  protected readonly current = inject(Current);
  private readonly actions = inject(PanelActions);
  private readonly clock = inject(Clock);
  protected readonly open = computed(() => this.current.sharing() !== null);
  protected readonly panel = computed(() => (this.current.sharing() ? this.current.board()?.sections.flatMap(({ panels }) => spread(panels, this.current.values())).find(({ key }) => key === this.current.sharing()) : undefined));
  protected readonly name = computed(() => (this.panel() ? this.actions.titleOf(this.panel()!) : (this.current.board()?.title ?? '')));
  protected readonly own = linkedSignal(() => ({ fixed: false, values: true, open: this.open() }));
  /** The address says everything that has to be the same for whoever opens it. */
  protected readonly link = computed(() => {
    const [{ fixed, values }, range] = [this.own(), this.clock.range()];
    const times = fixed ? resolveRange(range, this.clock.now())! : range;
    const all = new URLSearchParams({ from: String(times.from), to: String(times.to) });
    if (values) for (const { name, value } of this.current.board()?.variables ?? []) for (const one of this.current.picked()[name] ?? value) all.append(`var-${name}`, one);
    if (this.panel()) all.set('panel', this.panel()!.key);
    return `https://monitoring.rowseven.example/dashboards/${this.current.id()}?${all}`;
  });

  protected set(patch: Partial<{ fixed: boolean; values: boolean }>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    const own = this.current.saved()!;
    download(fileName(own.title, 'json'), toFile(own));
  }
}
