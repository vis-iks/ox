import { Component, computed, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';

interface Token {
  readonly text: string;
  readonly kind: 'comment' | 'string' | 'word' | 'tag' | 'plain';
}

/** Enough of TypeScript and Angular's templates to find your way by colour; a template is not one long string. */
const TOKENS =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"[^"\n]*")|\b(import|from|export|class|const|readonly|return|new|type|as|function|if|else|this|async|await|true|false|null|void|extends|for|of|let)\b|(<\/?[a-z][\w-]*|@(?:Component|for|if|else|switch|case|empty))/g;

function tokens(code: string): readonly Token[] {
  const out: Token[] = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    if (match.index > end) out.push({ text: code.slice(end, match.index), kind: 'plain' });
    out.push({ text: match[0], kind: match[1] ? 'comment' : match[2] ? 'string' : match[3] ? 'word' : 'tag' });
    end = match.index + match[0].length;
  }
  if (end < code.length) out.push({ text: code.slice(end), kind: 'plain' });
  return out;
}

@Component({
  selector: 'sc-source',
  imports: [Button],
  template: `
    <p-button class="copy" size="small" severity="secondary" [outlined]="true" icon="pi pi-copy" [label]="said()" (onClick)="copy()" />
    <pre tabindex="0" role="region" aria-label="Code"><code class="nx-code">@for (token of tokens(); track $index) {<span [class]="token.kind">{{ token.text }}</span>}</code></pre>
  `,
  styles: `
    :host { color-scheme: light; position: relative; display: block; min-width: 0; background: var(--p-content-background); color: var(--p-text-color); }
    :host-context(.app-dark) { color-scheme: dark; }
    pre { box-sizing: border-box; height: 100%; max-height: inherit; margin: 0; padding: 1.25rem; overflow: auto; line-height: 1.6; tab-size: 2; }
    .copy { position: absolute; z-index: 1; top: 0.75rem; right: 0.75rem; }
    .comment { color: var(--p-text-muted-color); }
    .string { color: light-dark(var(--p-green-700), var(--p-green-300)); }
    .word { color: light-dark(var(--p-purple-700), var(--p-purple-300)); }
    .tag { color: light-dark(var(--p-blue-700), var(--p-blue-300)); }
  `,
})
export class Source {
  readonly code = input.required<string>();
  protected readonly tokens = computed(() => tokens(this.code()));
  protected readonly said = signal('Copy');

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.said.set('Copied');
    } catch {
      this.said.set('Could not copy');
    }
    setTimeout(() => this.said.set('Copy'), 1500);
  }
}
