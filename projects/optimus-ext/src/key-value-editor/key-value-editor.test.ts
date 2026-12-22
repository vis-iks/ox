import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { KEY_VALUE_EDITOR_TRANSLATION_KEYS, OxKeyValueEditor } from './key-value-editor';
import { type KeyValueRow, patchRow } from './key-value-rows';

@Component({
  imports: [OxKeyValueEditor],
  template: `<ox-key-value-editor [rows]="rows()" (onChange)="rows.set($event)" [toggles]="toggles()" [secrets]="secrets()" ariaLabel="Headers" emptyText="Nothing yet" [pt]="{ add: { 'data-x': 'add' } }" />`,
})
class Host {
  readonly rows = signal<KeyValueRow[]>([
    { key: 'Accept', value: 'json', enabled: true },
    { key: 'Token', value: 's3cret', enabled: false, secret: true },
  ]);
  readonly toggles = signal(true);
  readonly secrets = signal(true);
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function inputs(host: HTMLElement): HTMLInputElement[] {
  return [...host.querySelectorAll<HTMLInputElement>('input.p-inputtext')];
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

describe('patchRow', () => {
  it('changes one row and leaves the others', () => {
    const rows: KeyValueRow[] = [{ key: 'a', value: '1', enabled: true }, { key: 'b', value: '2', enabled: true }];
    expect(patchRow(rows, 1, { value: 'x' })).toEqual([rows[0], { key: 'b', value: 'x', enabled: true }]);
  });
});

describe('OxKeyValueEditor', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a named group with a heading row and a key and value box per row', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Headers');
    expect(host.querySelectorAll('.ox-key-value-editor-head').length).toBe(4);
    expect(host.textContent).toContain('Key');
    const boxes = inputs(host);
    expect(boxes.map((box) => box.value)).toEqual(['Accept', 'json', 'Token', 's3cret']);
    expect(boxes[3].type).toBe('password');
    expect(boxes[1].type).toBe('text');
    expect(host.querySelector('.ox-key-value-editor-off')).not.toBeNull();
    expect(host.querySelector('[data-x="add"]')).not.toBeNull();
  });

  it('emits the whole new list on an edit, an add and a remove', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    type(inputs(host)[0], 'Accept-Language');
    await stable(fixture);
    expect(fixture.componentInstance.rows()[0].key).toBe('Accept-Language');
    expect(fixture.componentInstance.rows()[1].key).toBe('Token');

    host.querySelector<HTMLButtonElement>('.ox-key-value-editor-add button')!.click();
    await stable(fixture);
    expect(fixture.componentInstance.rows().length).toBe(3);
    expect(fixture.componentInstance.rows()[2]).toEqual({ key: '', value: '', enabled: true });

    host.querySelectorAll<HTMLButtonElement>('.ox-key-value-editor-remove button')[0].click();
    await stable(fixture);
    expect(fixture.componentInstance.rows().map((row) => row.key)).toEqual(['Token', '']);
  });

  it('reveals a secret value on its eye button, and marks and unmarks a lock', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const reveal = host.querySelector<HTMLButtonElement>('.ox-key-value-editor-reveal button')!;
    expect(reveal.getAttribute('aria-label')).toBe('Show the value of Token');
    reveal.click();
    await stable(fixture);
    expect(inputs(host)[3].type).toBe('text');
    expect(host.querySelector('.ox-key-value-editor-reveal button')?.getAttribute('aria-label')).toBe('Hide the value of Token');

    const locks = host.querySelectorAll<HTMLButtonElement>('.ox-key-value-editor-secret button');
    locks[0].click();
    await stable(fixture);
    expect(fixture.componentInstance.rows()[0].secret).toBe(true);
    host.querySelectorAll<HTMLButtonElement>('.ox-key-value-editor-secret button')[1].click();
    await stable(fixture);
    expect(fixture.componentInstance.rows()[1].secret).toBeUndefined();
  });

  it('turns a row on and off with its switch, and can leave switches and locks out', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const switches = host.querySelectorAll<HTMLInputElement>('p-toggleswitch input');
    expect(switches.length).toBe(2);
    expect(switches[0].getAttribute('aria-label')).toBe('Use Accept');
    switches[1].click();
    await stable(fixture);
    expect(fixture.componentInstance.rows()[1].enabled).toBe(true);
    fixture.componentInstance.toggles.set(false);
    fixture.componentInstance.secrets.set(false);
    await stable(fixture);
    expect(host.querySelector('p-toggleswitch')).toBeNull();
    expect(host.querySelector('.ox-key-value-editor-secret button')).toBeNull();
  });

  it('shows the empty text without rows, and takes its words from the Optimus translation', async () => {
    TestBed.inject(Optimus).setTranslation({ aria: { [KEY_VALUE_EDITOR_TRANSLATION_KEYS.remove]: 'Verwijder {key}' }, [KEY_VALUE_EDITOR_TRANSLATION_KEYS.add]: 'Rij toevoegen' } as never);
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-key-value-editor-remove button')?.getAttribute('aria-label')).toBe('Verwijder Accept');
    expect(host.textContent).toContain('Rij toevoegen');
    fixture.componentInstance.rows.set([]);
    await stable(fixture);
    expect(host.querySelector('.ox-key-value-editor-empty')?.textContent).toBe('Nothing yet');
    expect(host.querySelector('.ox-key-value-editor-head')).toBeNull();
  });
});
