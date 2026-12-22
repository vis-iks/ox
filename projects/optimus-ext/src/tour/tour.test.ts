import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxTour, type OxTourStep } from './tour';

const STEPS: OxTourStep[] = [
  { title: 'Welcome', text: 'A short walk.' },
  { target: '#tour-target', title: 'Save', text: 'Saves it.' },
  { title: 'Done here', text: 'That is all.' },
];

@Component({
  imports: [OxTour],
  template: `
    <button id="opener" type="button" (click)="open.set(true)">{{ label }}</button>
    <div id="tour-target">{{ label }}</div>
    <ox-tour [steps]="steps" [(open)]="open" [showCard]="showCard" [keyHints]="hints" (onFinish)="events.push('finish')" (onClose)="events.push('close')" (onStepChange)="events.push('step')" />
  `,
})
class Host {
  readonly label = 'x';
  steps = STEPS;
  readonly open = signal(false);
  showCard = true;
  hints = false;
  events: string[] = [];
}

async function render(setup: (host: Host) => void = () => undefined) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}

async function start(fixture: Awaited<ReturnType<typeof render>>) {
  const opener = fixture.nativeElement.querySelector('#opener') as HTMLButtonElement;
  opener.focus();
  fixture.componentInstance.open.set(true);
  for (let round = 0; round < 3; round++) {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return opener;
}

const card = (): HTMLElement | null => document.querySelector('.ox-tour-card');
const buttons = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('.ox-tour-card button')];
const label = (text: string): HTMLButtonElement | undefined => buttons().find((b) => b.textContent?.trim() === text);

describe('OxTour', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('draws nothing while closed', async () => {
    await render();
    expect(card()).toBeNull();
  });

  it('opens a dialog named by its title, modal while it blocks the page, and focuses it', async () => {
    const fixture = await render();
    await start(fixture);
    const dialog = card();
    expect(dialog?.getAttribute('role')).toBe('dialog');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    const title = document.getElementById(dialog?.getAttribute('aria-labelledby') ?? '');
    expect(title?.textContent).toBe('Welcome');
    expect(document.activeElement).toBe(dialog);
    expect(document.querySelector('.ox-tour-count')?.textContent).toBe('1 of 3');
  });

  it('goes on and back, announces the step, and finishes on the last one', async () => {
    const fixture = await render();
    await start(fixture);
    expect(label('Back')).toBeUndefined();
    label('Next')?.click();
    fixture.detectChanges();
    expect(document.querySelector('.ox-tour-title')?.textContent).toBe('Save');
    expect(document.querySelector('.ox-tour-live')?.textContent).toBe('Step 2 of 3: Save');
    expect(document.querySelector('.ox-tour-spot')).not.toBeNull();
    label('Back')?.click();
    fixture.detectChanges();
    expect(document.querySelector('.ox-tour-title')?.textContent).toBe('Welcome');
    label('Next')?.click();
    label('Next')?.click();
    fixture.detectChanges();
    expect(label('Next')).toBeUndefined();
    label('Done')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.events).toContain('finish');
    expect(fixture.componentInstance.open()).toBe(false);
    expect(card()).toBeNull();
  });

  it('moves with the arrow keys', async () => {
    const fixture = await render();
    await start(fixture);
    card()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(document.querySelector('.ox-tour-title')?.textContent).toBe('Save');
    card()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(document.querySelector('.ox-tour-title')?.textContent).toBe('Welcome');
  });

  it('closes on Escape, without finishing, and gives focus back to the opener', async () => {
    const fixture = await render();
    const opener = await start(fixture);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(card()).toBeNull();
    expect(fixture.componentInstance.events).toEqual(['close']);
    expect(document.activeElement).toBe(opener);
  });

  it('keeps Tab inside the card', async () => {
    const fixture = await render();
    await start(fixture);
    const all = buttons();
    all[all.length - 1].focus();
    card()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(all[0]);
  });

  it('shows key hints with ox-kbd on request', async () => {
    const fixture = await render((h) => (h.hints = true));
    await start(fixture);
    expect([...document.querySelectorAll('.ox-tour-hints kbd')].map((k) => k.textContent)).toEqual(['←', '→', 'Esc']);
  });

  it('only highlights without a card, and a click dismisses it', async () => {
    const fixture = await render((h) => {
      h.showCard = false;
      h.steps = [STEPS[1]];
    });
    await start(fixture);
    expect(card()).toBeNull();
    expect(document.querySelector('.ox-tour-spot')).not.toBeNull();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(document.querySelector('.ox-tour-spot')).toBeNull();
  });

  it("takes its texts from Optimus's translation", async () => {
    const fixture = await render();
    const config = TestBed.inject(Optimus);
    config.setTranslation({ oxTourNext: 'Volgende', oxTourStep: '{n} van {total}', aria: { oxTourAnnouncement: 'Stap {n}: {title}' } } as never);
    await start(fixture);
    expect(label('Volgende')).toBeDefined();
    expect(document.querySelector('.ox-tour-count')?.textContent).toBe('1 van 3');
    expect(document.querySelector('.ox-tour-live')?.textContent).toBe('Stap 1: Welcome');
  });
});
