import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxReferenceChip } from './reference-chip';

@Component({ imports: [OxReferenceChip], template: `<a oxReferenceChip href="#42" icon="pi pi-check" severity="success" status="Closed" label="Map flickers" number="#42"></a><button type="button" oxReferenceChip label="Plan"></button>` })
class Host {}

describe('OxReferenceChip', () => {
  it('reads as its state, title and number on a link, and as a title alone on a button', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [link, button] = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.ox-reference-chip')];
    const read = (element: HTMLElement) => element.textContent?.replace(/\s+/g, ' ').trim();
    expect(read(link)).toBe('Closed: Map flickers #42');
    expect(link.querySelector('i')!.className).toContain('ox-reference-chip-success pi pi-check');
    expect(read(button)).toBe('Plan');
    expect(button.querySelector('i')).toBeNull();
  });
});
