import { TestBed } from '@angular/core/testing';
import { OxLiveStatus } from './live-status';
import { statusParts } from './live-status-model';

describe('statusParts', () => {
  it('fills the parts one after another and stays between nothing and all', () => {
    expect(statusParts(0.625, 4)).toEqual([1, 1, 0.5, 0]);
    expect([statusParts(-1, 2), statusParts(9, 2), statusParts(0.5, 0)]).toEqual([[0, 0], [1, 1], [0.5]]);
  });
});

describe('OxLiveStatus', () => {
  it('reads out its text, and has a bar only with a progress', () => {
    const fixture = TestBed.createComponent(OxLiveStatus);
    fixture.componentRef.setInput('heading', 'Arrives in 4 minutes');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role=status]')!.textContent).toBe('Arrives in 4 minutes');
    expect(host.querySelector('[role=progressbar]')).toBeNull();
    fixture.componentRef.setInput('progress', 0.5);
    fixture.componentRef.setInput('parts', '4');
    fixture.detectChanges();
    const bar = host.querySelector('[role=progressbar]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('50');
    expect(bar.children).toHaveLength(4);
  });
});
