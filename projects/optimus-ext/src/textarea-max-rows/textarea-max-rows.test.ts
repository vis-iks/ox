import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxMaxRows } from './textarea-max-rows';

@Component({
  imports: [Textarea, OxMaxRows, FormsModule],
  template: `<textarea pTextarea autoResize [oxMaxRows]="max()" [rows]="1" [ngModel]="text()" (ngModelChange)="text.set($event)" style="line-height: 20px; padding: 4px 8px; border: 1px solid; box-sizing: border-box; width: 200px; font-size: 14px"></textarea>`,
})
class Host {
  readonly max = signal<number | null>(3);
  readonly text = signal('');
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = (fixture.nativeElement as HTMLElement).querySelector('textarea') as HTMLTextAreaElement;
  const type = async (text: string) => {
    el.value = text;
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  return { fixture, el, type };
}

describe('OxMaxRows', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('caps the field at N lines, border and padding included', async () => {
    const { el } = await setup();
    expect(el.style.maxHeight).toBe(`${3 * 20 + 8 + 2}px`);
  });

  it('grows with the text below the cap and does not scroll', async () => {
    const { el, type } = await setup();
    await type('a\nb');
    expect(el.offsetHeight).toBe(2 * 20 + 8 + 2); // the border is included, not 2px short
    expect(el.style.overflowY).toBe('hidden');
  });

  it('stops at the cap and scrolls past it', async () => {
    const { el, type } = await setup();
    await type('1\n2\n3\n4\n5\n6');
    expect(el.offsetHeight).toBe(3 * 20 + 8 + 2);
    expect(el.style.overflowY).toBe('auto');
    expect(el.scrollHeight).toBeGreaterThan(el.clientHeight);
  });

  it('shrinks again when the text is cleared', async () => {
    const { el, type } = await setup();
    await type('1\n2\n3\n4\n5');
    await type('');
    expect(el.offsetHeight).toBe(20 + 8 + 2);
  });

  it('follows a change of the limit, and null removes it', async () => {
    const { fixture, el, type } = await setup();
    await type('1\n2\n3\n4\n5');
    fixture.componentInstance.max.set(2);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.offsetHeight).toBe(2 * 20 + 8 + 2);
    fixture.componentInstance.max.set(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.style.maxHeight).toBe('');
    expect(el.offsetHeight).toBe(5 * 20 + 8 + 2);
  });

  it('gets its height when it was made while hidden', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'none';
    fixture.detectChanges();
    await fixture.whenStable();
    host.style.display = '';
    const el = host.querySelector('textarea')!;
    await vi.waitFor(() => expect(el.offsetHeight).toBeGreaterThanOrEqual(28));
  });
});
