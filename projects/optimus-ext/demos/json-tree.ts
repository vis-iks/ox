import { Component, signal } from '@angular/core';
import { type JsonCopied, OxJsonTree } from 'optimus-ext/json-tree';

const POD = {
  apiVersion: 'v1',
  kind: 'Pod',
  metadata: { name: 'api-7d9f', labels: { app: 'api', tier: 'backend' } },
  spec: {
    containers: [{ name: 'api', image: 'registry.local/api:1.4.2', ports: [{ containerPort: 8080 }], readinessProbe: null }],
    restartPolicy: 'Always',
  },
  status: { ready: true, restarts: 0 },
};

/**
 * Basic
 * A collapsible, keyboard-driven tree of any JSON value; `initialDepth` is how many levels start open.
 */
@Component({
  selector: 'ox-demo-json-tree-basic',
  imports: [OxJsonTree],
  template: `<ox-json-tree [value]="pod" ariaLabel="Pod manifest" [initialDepth]="2" />`,
})
export class JsonTreeBasicDemo {
  readonly pod = POD;
}

/**
 * Copying
 * Copy path and Copy value act on the active line; `onCopy` reports what was copied and whether the clipboard took it.
 */
@Component({
  selector: 'ox-demo-json-tree-copy',
  imports: [OxJsonTree],
  template: `
    <ox-json-tree [value]="pod" ariaLabel="Pod manifest" [initialDepth]="1" (onCopy)="last.set($event)" />
    @if (last(); as copy) {
      <p>{{ copy.ok ? 'Copied' : 'Not copied' }}: {{ copy.text }}</p>
    }
  `,
})
export class JsonTreeCopyDemo {
  readonly pod = POD;
  readonly last = signal<JsonCopied | null>(null);
}
