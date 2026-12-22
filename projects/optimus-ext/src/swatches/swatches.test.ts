import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OxSwatches, type Swatch } from './swatches';

const COLOURS: Swatch[] = [
  { value: 'red', color: '#e11d48', label: 'Red' },
  { value: 'green', color: '#16a34a', label: 'Green' },
  { value: 'blue', color: '#2563eb', label: 'Blue' },
];

@Component({
  imports: [OxSwatches, FormsModule],
  template: `<ox-swatches [options]="options" [(ngModel)]="colour" ariaLabel="Colour" [size]="size()" />`,
})
class ModelHost {
  readonly options = COLOURS;
  colour: string | undefined = 'green';
  readonly size = signal<'small' | undefined>(undefined);
}

@Component({
  imports: [OxSwatches, ReactiveFormsModule],
  template: `<ox-swatches [options]="options" [formControl]="control" ariaLabel="Colour" />`,
})
class FormHost {
  readonly options = COLOURS;
  readonly control = new FormControl<string | null>('red');
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function radios(host: HTMLElement): HTMLButtonElement[] {
  return [...host.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
}

describe('OxSwatches', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a named radio group with one radio per colour, the chosen one checked and tabbable', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const root = (fixture.nativeElement as HTMLElement).querySelector('ox-swatches') as HTMLElement;
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(root.getAttribute('aria-label')).toBe('Colour');
    const list = radios(root);
    expect(list.map((radio) => radio.getAttribute('aria-label'))).toEqual(['Red', 'Green', 'Blue']);
    expect(list.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(list.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
    expect(list[1].classList).toContain('ox-swatches-swatch-checked');
  });

  it('can be reached by Tab when nothing is chosen yet', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    fixture.componentInstance.colour = undefined;
    await stable(fixture);
    expect(radios(fixture.nativeElement).map((radio) => radio.tabIndex)).toEqual([0, -1, -1]);
  });

  it('writes a click back to ngModel', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    radios(fixture.nativeElement)[2].click();
    await stable(fixture);
    expect(fixture.componentInstance.colour).toBe('blue');
  });

  it('moves the choice with the arrow keys, wrapping around', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const [, green] = radios(fixture.nativeElement);
    green.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await stable(fixture);
    expect(fixture.componentInstance.colour).toBe('blue');
    radios(fixture.nativeElement)[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await stable(fixture);
    expect(fixture.componentInstance.colour).toBe('red');
  });

  it('works with a reactive form control, and disables with it', async () => {
    const fixture = TestBed.createComponent(FormHost);
    await stable(fixture);
    radios(fixture.nativeElement)[1].click();
    expect(fixture.componentInstance.control.value).toBe('green');
    fixture.componentInstance.control.disable();
    await stable(fixture);
    expect(radios(fixture.nativeElement).every((radio) => radio.disabled)).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('ox-swatches')?.classList).toContain('p-disabled');
  });

  it('emits onChange and takes the small size and pass-through attributes', async () => {
    const fixture = TestBed.createComponent(OxSwatches);
    fixture.componentRef.setInput('options', COLOURS);
    fixture.componentRef.setInput('size', 'small');
    fixture.componentRef.setInput('pt', { swatch: { 'data-swatch': 'yes' } });
    const picked: unknown[] = [];
    fixture.componentInstance.onChange.subscribe((event) => picked.push(event.value));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('ox-swatches-sm');
    radios(host)[0].click();
    expect(picked).toEqual(['red']);
    expect(radios(host)[0].getAttribute('data-swatch')).toBe('yes');
  });
});
