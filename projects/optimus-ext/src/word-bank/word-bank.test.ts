import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Optimus } from '@openng/optimus-ui/config';
import { moveTile, placeTile, removeTile } from './word-bank-moves';
import { OxWordBank, WORD_BANK_TRANSLATION_KEYS, type WordBankTile } from './word-bank';

const TILES: WordBankTile[] = [
  { id: 'a', text: 'I' },
  { id: 'b', text: 'drink' },
  { id: 'c', text: 'coffee' },
];

@Component({
  imports: [OxWordBank, FormsModule],
  template: `<ox-word-bank [tiles]="tiles" [(ngModel)]="answer" [status]="status()" [disabled]="disabled()" lang="nl" />`,
})
class ModelHost {
  readonly tiles = TILES;
  answer: readonly string[] = [];
  readonly status = signal<'success' | 'danger' | undefined>(undefined);
  readonly disabled = signal(false);
}

@Component({
  imports: [OxWordBank, ReactiveFormsModule],
  template: `<ox-word-bank [tiles]="tiles" [formControl]="control" />`,
})
class FormHost {
  readonly tiles = TILES;
  readonly control = new FormControl<readonly string[]>(['b']);
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const line = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>('.ox-word-bank-line button')];
const bank = (host: HTMLElement) => [...host.querySelectorAll<HTMLButtonElement>('.ox-word-bank-bank button')];
const said = (host: HTMLElement) => host.querySelector('[role="status"]')?.textContent?.trim();

describe('word-bank moves', () => {
  it('places, removes and moves ids', () => {
    expect(placeTile(['a'], 'b')).toEqual(['a', 'b']);
    expect(placeTile(['a', 'b'], 'b', 0)).toEqual(['b', 'a']);
    expect(removeTile(['a', 'b'], 'a')).toEqual(['b']);
    expect(moveTile(['a', 'b', 'c'], 0, 5)).toEqual(['b', 'c', 'a']);
    const same = ['a'];
    expect(moveTile(same, 0, 0)).toBe(same);
  });
});

describe('OxWordBank', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('moves a tapped tile into the answer, leaving a slot, and writes ngModel and onChange', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(bank(host).map((tile) => tile.textContent?.trim())).toEqual(['I', 'drink', 'coffee']);
    bank(host)[1].click();
    await stable(fixture);
    expect(fixture.componentInstance.answer).toEqual(['b']);
    expect(line(host).map((tile) => tile.textContent?.trim())).toEqual(['drink']);
    expect(bank(host).length).toBe(2);
    expect(host.querySelectorAll('.ox-word-bank-tile-gone').length).toBe(1);
    expect(said(host)).toBe('drink added: drink');
    expect(host.querySelector('.ox-word-bank-empty')).toBeNull();
  });

  it('sends a tapped answer tile back, and announces it', async () => {
    const fixture = TestBed.createComponent(FormHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    line(host)[0].click();
    await stable(fixture);
    expect(fixture.componentInstance.control.value).toEqual([]);
    expect(said(host)).toBe('drink taken out:');
    expect(host.querySelector('.ox-word-bank-empty')?.textContent).toBe('Tap the tiles in order');
  });

  it('presses with Enter and Space as any button does, and emits onChange', async () => {
    const fixture = TestBed.createComponent(OxWordBank);
    fixture.componentRef.setInput('tiles', TILES);
    const events: unknown[] = [];
    fixture.componentInstance.onChange.subscribe((event) => events.push(event.value));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const button = bank(host)[0];
    expect(button.tagName).toBe('BUTTON');
    button.click();
    await stable(fixture);
    bank(host)[0].click();
    expect(events).toEqual([['a'], ['a', 'b']]);
  });

  it('moves a tile in the answer with Alt+arrows and takes it out with Backspace', async () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.control.setValue(['a', 'b', 'c']);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    line(host)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }));
    await stable(fixture);
    expect(fixture.componentInstance.control.value).toEqual(['b', 'a', 'c']);
    expect(said(host)).toBe('I moved to place 2 of 3');
    line(host)[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    await stable(fixture);
    expect(fixture.componentInstance.control.value).toEqual(['b', 'a']);
    line(host)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true }));
    await stable(fixture);
    expect(fixture.componentInstance.control.value).toEqual(['b', 'a']);
  });

  it('names each answer tile with its place, and says a used tile in the bank', async () => {
    const fixture = TestBed.createComponent(FormHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(line(host)[0].getAttribute('aria-label')).toBe('drink, tile 1 of 1 in the answer. Press to take it out; Alt and the arrow keys move it.');
    expect(host.querySelector('.ox-word-bank-bank .p-hidden-accessible')?.textContent).toBe('drink, in the answer');
  });

  it('does nothing when disabled', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    fixture.componentInstance.disabled.set(true);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(bank(host).every((tile) => tile.disabled)).toBe(true);
    bank(host)[0].click();
    await stable(fixture);
    expect(fixture.componentInstance.answer).toEqual([]);
    expect(host.querySelector('ox-word-bank')?.classList).toContain('p-disabled');
  });

  it('marks the line by status, sets lang and takes pass-through attributes', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-word-bank-line')?.classList).not.toContain('ox-word-bank-line-danger');
    fixture.componentInstance.status.set('danger');
    await stable(fixture);
    expect(host.querySelector('.ox-word-bank-line')?.classList).toContain('ox-word-bank-line-danger');
    expect(host.querySelector('.ox-word-bank-line')?.getAttribute('lang')).toBe('nl');

    const bare = TestBed.createComponent(OxWordBank);
    bare.componentRef.setInput('tiles', TILES);
    bare.componentRef.setInput('pt', { tile: { 'data-tile-pt': 'yes' } });
    await stable(bare);
    expect((bare.nativeElement as HTMLElement).querySelector('button')?.getAttribute('data-tile-pt')).toBe('yes');
  });

  it("takes its texts from the texts input or Optimus's translation, and follows a change", async () => {
    const fixture = TestBed.createComponent(OxWordBank);
    fixture.componentRef.setInput('tiles', TILES);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const config = TestBed.inject(Optimus);
    config.setTranslation({
      aria: { [WORD_BANK_TRANSLATION_KEYS.bank]: 'Tegels om uit te kiezen', [WORD_BANK_TRANSLATION_KEYS.added]: '{word} toegevoegd' },
      [WORD_BANK_TRANSLATION_KEYS.empty]: 'Tik de tegels aan',
    } as never);
    await stable(fixture);
    expect(host.querySelector('.ox-word-bank-bank')?.getAttribute('aria-label')).toBe('Tegels om uit te kiezen');
    expect(host.querySelector('.ox-word-bank-empty')?.textContent).toBe('Tik de tegels aan');
    bank(host)[0].click();
    await stable(fixture);
    expect(said(host)).toBe('I toegevoegd');
    config.setTranslation({ aria: { [WORD_BANK_TRANSLATION_KEYS.bank]: 'Choose' } } as never);
    fixture.componentRef.setInput('texts', { answer: 'Mijn antwoord' });
    await stable(fixture);
    expect(host.querySelector('.ox-word-bank-bank')?.getAttribute('aria-label')).toBe('Choose');
    expect(host.querySelector('.ox-word-bank-line')?.getAttribute('aria-label')).toBe('Mijn antwoord');
  });
});
