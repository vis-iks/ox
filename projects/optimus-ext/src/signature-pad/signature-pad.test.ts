import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSignaturePad, SIGNATURE_PAD_TRANSLATION_KEYS } from './signature-pad';

@Component({
  imports: [OxSignaturePad, ReactiveFormsModule],
  // No preset in a test, so the surface has no height token: give it one.
  template: `<ox-signature-pad style="display:block;width:300px" [formControl]="control" [pt]="{ surface: { style: { height: '120px' } } }" />`,
})
class FormHost {
  readonly control = new FormControl<string | null>(null);
}

@Component({
  imports: [OxSignaturePad, FormsModule],
  // No preset in a test, so the surface has no height token: give it one.
  template: `<ox-signature-pad style="display:block;width:300px" [(ngModel)]="value" [disabled]="true" [pt]="{ surface: { style: { height: '120px' } } }" />`,
})
class DisabledHost {
  value: string | null = null;
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function pointer(canvas: HTMLElement, type: string, x: number, y: number): void {
  const box = canvas.getBoundingClientRect();
  canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: box.left + x * box.width, clientY: box.top + y * box.height }));
}

function key(canvas: HTMLElement, name: string): void {
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

async function setup() {
  const fixture = TestBed.createComponent(FormHost);
  await stable(fixture);
  const host = fixture.nativeElement as HTMLElement;
  const canvas = host.querySelector<HTMLCanvasElement>('canvas')!;
  return { fixture, host, canvas, control: fixture.componentInstance.control };
}

describe('OxSignaturePad', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is empty at first: a hint and disabled undo and clear', async () => {
    const { host, control } = await setup();
    expect(host.querySelector('.ox-signature-pad-hint')?.textContent).toContain('Draw here');
    expect([...host.querySelectorAll('button')].every((button) => button.disabled)).toBe(true);
    expect(control.value).toBeNull();
  });

  it('turns a pointer stroke into a PNG value', async () => {
    const { fixture, host, canvas, control } = await setup();
    pointer(canvas, 'pointerdown', 0.2, 0.5);
    pointer(canvas, 'pointermove', 0.4, 0.3);
    pointer(canvas, 'pointermove', 0.6, 0.6);
    pointer(canvas, 'pointerup', 0.6, 0.6);
    await stable(fixture);
    expect(control.value).toMatch(/^data:image\/png;base64,/);
    expect(host.querySelector('.ox-signature-pad-hint')).toBeNull();
  });

  it('undoes and clears, back to null', async () => {
    const { fixture, host, canvas, control } = await setup();
    for (const x of [0.2, 0.6]) {
      pointer(canvas, 'pointerdown', x, 0.5);
      pointer(canvas, 'pointermove', x + 0.1, 0.4);
      pointer(canvas, 'pointerup', x + 0.1, 0.4);
    }
    await stable(fixture);
    const [undo, clear] = [...host.querySelectorAll('button')];
    undo.click();
    await stable(fixture);
    expect(control.value).not.toBeNull();
    undo.click();
    await stable(fixture);
    expect(control.value).toBeNull();
    pointer(canvas, 'pointerdown', 0.3, 0.5);
    pointer(canvas, 'pointerup', 0.3, 0.5);
    await stable(fixture);
    expect(control.value).not.toBeNull();
    clear.click();
    await stable(fixture);
    expect(control.value).toBeNull();
  });

  it('draws with the keyboard: Enter puts the pen down, arrows move it, Enter lifts it', async () => {
    const { fixture, host, canvas, control } = await setup();
    expect(canvas.tabIndex).toBe(0);
    key(canvas, 'Enter');
    for (const arrow of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) key(canvas, arrow);
    expect(control.value).toBeNull();
    key(canvas, 'Enter');
    await stable(fixture);
    expect(control.value).toMatch(/^data:image\/png/);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Pen up');
    key(canvas, 'Backspace');
    await stable(fixture);
    expect(control.value).toBeNull();
  });

  it('clears when the form sets it back to null', async () => {
    const { fixture, host, canvas, control } = await setup();
    pointer(canvas, 'pointerdown', 0.3, 0.5);
    pointer(canvas, 'pointermove', 0.5, 0.5);
    pointer(canvas, 'pointerup', 0.5, 0.5);
    await stable(fixture);
    control.setValue(null);
    await stable(fixture);
    expect(host.querySelector('.ox-signature-pad-hint')).not.toBeNull();
  });

  it('exports a PNG that decodes', async () => {
    const { fixture, canvas, control } = await setup();
    pointer(canvas, 'pointerdown', 0.3, 0.5);
    pointer(canvas, 'pointermove', 0.5, 0.5);
    pointer(canvas, 'pointerup', 0.5, 0.5);
    await stable(fixture);
    const image = new Image();
    image.src = control.value!;
    await image.decode();
    expect(image.width).toBeGreaterThan(0);
  });

  it('ignores input while disabled', async () => {
    const fixture = TestBed.createComponent(DisabledHost);
    await stable(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector<HTMLCanvasElement>('canvas')!;
    expect(canvas.getAttribute('tabindex')).toBeNull();
    pointer(canvas, 'pointerdown', 0.3, 0.5);
    pointer(canvas, 'pointermove', 0.5, 0.5);
    pointer(canvas, 'pointerup', 0.5, 0.5);
    await stable(fixture);
    expect(fixture.componentInstance.value).toBeNull();
  });

  it('reads its texts from Optimus translation', async () => {
    const fixture = TestBed.createComponent(FormHost);
    const config = TestBed.inject(Optimus);
    config.setTranslation({ [SIGNATURE_PAD_TRANSLATION_KEYS.hint]: 'Teken hier', aria: { [SIGNATURE_PAD_TRANSLATION_KEYS.surface]: 'Tekenvlak' } } as never);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-signature-pad-hint')?.textContent).toContain('Teken hier');
    expect(host.querySelector('canvas')?.getAttribute('aria-label')).toBe('Tekenvlak');
  });
});
