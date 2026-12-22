import { Component, signal } from '@angular/core';
import { type KeyValueRow, OxKeyValueEditor } from 'optimus-ext/key-value-editor';

/**
 * Basic
 * Controlled: `rows` in, the whole new list out through `onChange`. Each row has an on/off switch, a key, a value and a remove button.
 */
@Component({
  selector: 'ox-demo-key-value-editor-basic',
  imports: [OxKeyValueEditor],
  template: `<ox-key-value-editor ariaLabel="Headers" [rows]="rows()" (onChange)="rows.set($event)" keyPlaceholder="Header" valuePlaceholder="Value" />`,
})
export class KeyValueEditorBasicDemo {
  readonly rows = signal<readonly KeyValueRow[]>([
    { key: 'Accept', value: 'application/json', enabled: true },
    { key: 'X-Debug', value: '1', enabled: false },
  ]);
}

/**
 * Secrets, without switches
 * `secrets` adds a lock per row that masks the value and a button to show it; `toggles` off removes the switch.
 */
@Component({
  selector: 'ox-demo-key-value-editor-secrets',
  imports: [OxKeyValueEditor],
  template: `
    <ox-key-value-editor
      ariaLabel="Variables"
      keyLabel="Name"
      valueLabel="Setting"
      addLabel="Add variable"
      emptyText="No variables yet."
      secrets
      [toggles]="false"
      [rows]="rows()"
      (onChange)="rows.set($event)"
    />
  `,
})
export class KeyValueEditorSecretsDemo {
  readonly rows = signal<readonly KeyValueRow[]>([
    { key: 'DATABASE_URL', value: 'postgres://app@db/app', enabled: true },
    { key: 'API_TOKEN', value: 's3cr3t-token', enabled: true, secret: true },
  ]);
}
