import type { FeedbackSetup } from './widget/model';

/** A value as somebody would write it in TypeScript. */
const written = (value: unknown): string => (Array.isArray(value) ? `[${value.map(written).join(', ')}]` : typeof value === 'string' ? `'${value.replace(/[\\']/g, '\\$&')}'` : String(value));

/** What goes in an app for this button: only what differs from how it is by itself. */
export function codeFor(setup: FeedbackSetup, usual: FeedbackSetup): string {
  const own = (Object.keys(setup) as (keyof FeedbackSetup)[]).filter((key) => JSON.stringify(setup[key]) !== JSON.stringify(usual[key]));
  return [
    `import { FeedbackWidget } from './feedback/feedback-widget';`,
    ...(own.length ? [`import { type FeedbackSetup, SETUP } from './feedback/model';`] : []),
    '',
    '@Component({',
    `  selector: 'app-root',`,
    '  imports: [FeedbackWidget, RouterOutlet],',
    '  template: `',
    '    <router-outlet />',
    `    <ox-feedback-widget [api]="feedback"${own.length ? ' [setup]="setup"' : ''} [page]="router.url" />`,
    '  `,',
    '})',
    'export class App {',
    '  readonly feedback = inject(YourFeedbackApi);',
    '  readonly router = inject(Router);',
    ...(own.length ? ['  readonly setup: FeedbackSetup = {', '    ...SETUP,', ...own.map((key) => `    ${key}: ${written(setup[key])},`), '  };'] : []),
    '}',
  ].join('\n');
}
