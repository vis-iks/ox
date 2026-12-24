import type { LogViewerEntry } from 'optimus-ext/log-viewer';
import { BRANCHES, LOG, RELEASES, hoursAgo } from './data-code';
import { historyOf } from './git';
import type { Job, Run, RunCause, RunStatus } from './model';

type Plan = Readonly<Record<string, Readonly<Record<string, readonly (readonly [string, number])[]>>>>;
const start = [['Get the code', 2_000], ['Set up Node 24', 4_000], ['npm ci', 21_000]] as const;
/** Each workflow with its jobs, and per job the steps and how long they take. */
export const WORKFLOWS: Plan = {
  Checks: { Build: [...start, ['npm run build', 34_000]], Types: [...start, ['npx tsc --noEmit', 12_000]], 'Unit tests': [...start, ['npm test', 58_000]], 'Browser tests': [...start, ['Start three browsers', 9_000], ['npm run test:browser', 141_000]] },
  Nightly: { 'Links in the docs': [...start, ['Follow every link', 26_000]], 'Known problems in packages': [...start, ['npm audit', 5_000]] },
  Release: { Publish: [...start, ['npm run build', 34_000], ['npm publish', 8_000]] },
};
/** Which file each workflow is written in. */
export const WORKFLOW_FILES: Readonly<Record<string, string>> = { Checks: 'ci/checks.yml', Release: 'ci/release.yml', Nightly: 'ci/checks.yml' };

/** The jobs of a workflow; `pace` says how busy the computers were, 1 is as planned. */
export function jobsOf(workflow: string, status: RunStatus = 'queued', failing?: string, pace = 1): readonly Job[] {
  return Object.entries(WORKFLOWS[workflow]).map(([name, plan]) => {
    const steps = plan.map(([step, ms]) => [step, Math.max(1, Math.round((ms * pace) / 1000)) * 1000] as const);
    const failed = name === failing;
    return {
      id: name.toLowerCase().replaceAll(' ', '-'),
      name,
      status: failed ? 'failed' : status,
      durationMs: status === 'queued' ? null : steps.reduce((sum, [, ms]) => sum + ms, 0),
      detail: failed ? '1 of 48 tests failed' : undefined,
      steps: steps.map(([step, ms], i) => ({ name: step, status: failed && i === steps.length - 1 ? 'failed' : status, durationMs: status === 'queued' ? null : ms })),
    };
  });
}

const run = (hours: number, workflow: string, cause: RunCause, branch: string, sha: string, title: string, author: string, failing?: string): Run => ({ id: 0, workflow, cause, branch, sha, title, author, at: hoursAgo(hours), attempt: 1, jobs: jobsOf(workflow, 'passed', failing, 0.85 + (parseInt(sha.slice(0, 4), 16) % 40) / 100) });
const hoursOf = (iso: string): number => (Date.now() - Date.parse(iso)) / 3_600_000;

const main = BRANCHES.find(({ name }) => name === 'main')!.head;
const onMain = historyOf(LOG, main);
const known = new Set(onMain.map(({ sha }) => sha));
/** Every push of the last weeks, the nights and the releases, the newest first. */
export const RUNS: readonly Run[] = [
  ...onMain.filter(({ at }) => hoursOf(at) < 500).map((commit) => run(hoursOf(commit.at), 'Checks', 'push', 'main', commit.sha, commit.message, commit.author, commit.message.startsWith('Colours') ? 'Browser tests' : undefined)),
  ...BRANCHES.flatMap(({ name, head }) =>
    historyOf(LOG, head).filter(({ sha }) => !known.has(sha)).map((commit) => run(hoursOf(commit.at), 'Checks', name === 'route-color' || name === 'try-3d' ? 'push' : 'pull request', name, commit.sha, commit.message, commit.author, name === 'sticky-search' && commit.sha === head ? 'Unit tests' : name === 'try-3d' ? 'Types' : undefined)),
  ),
  ...RELEASES.slice(0, 1).map((release) => run(hoursOf(release.at), 'Release', 'push', release.tag, release.sha, release.title, release.author)),
  ...Array.from({ length: 9 }, (_, night) => run(night * 24 + 11, 'Nightly', 'schedule', 'main', (onMain.find(({ at }) => hoursOf(at) > night * 24 + 11) ?? onMain[0]).sha, 'Every night', 'bo', night === 4 ? 'Links in the docs' : undefined)),
]
  .sort((a, b) => b.at.localeCompare(a.at))
  .map((own, i, all) => ({ ...own, id: 4_100 + all.length - i }));

const dim = (text: string) => `\u001b[2m${text}\u001b[0m`;
const good = (text: string) => `\u001b[32m${text}\u001b[0m`;
const bad = (text: string) => `\u001b[31m${text}\u001b[0m`;
const PASS: Readonly<Record<string, readonly string[]>> = {
  'Get the code': [dim('$ git fetch --depth 1'), 'HEAD is now at {sha} {title}'],
  'Set up Node 24': ['Found in the cache', 'node v24.11.0, npm 11.6.1'],
  'npm ci': [dim('$ npm ci'), 'added 212 packages, and audited 213 packages in 19s', good('found 0 vulnerabilities')],
  'npm run build': [dim('$ npm run build'), 'src/index.ts → dist/index.js', 'dist/index.js   18.4 kB, 6.9 kB zipped', good('Built in 31.2 s')],
  'npx tsc --noEmit': [dim('$ npx tsc --noEmit'), good('No errors')],
  'npm test': [dim('$ npm test'), ...['map', 'search', 'route', 'speed', 'panel'].map((name, i) => `${good('✓')} tests/${name}.test.ts (${[9, 14, 11, 2, 12][i]} tests)`), `${good('48 passed')} (48)`],
  'Start three browsers': ['chromium 143', 'firefox 145', 'webkit 26'],
  'npm run test:browser': [dim('$ npm run test:browser'), ...['chromium', 'firefox', 'webkit'].map((name) => `${good('✓')} ${name} (16 tests)`), good('48 passed')],
  'Follow every link': [dim('$ npm run links'), '31 links in 6 pages', good('All of them open')],
  'npm audit': [dim('$ npm audit'), good('found 0 vulnerabilities')],
  'npm publish': [dim('$ npm publish'), good('+ town-map@1.4.0')],
};
const FAIL: Readonly<Record<string, readonly string[]>> = {
  'npm test': [dim('$ npm test'), ...['map', 'search', 'route', 'speed'].map((name, i) => `${good('✓')} tests/${name}.test.ts (${[9, 14, 11, 2][i]} tests)`), `${bad('✗ FAIL')} tests/panel.test.ts > keeps the search in view`, `${bad('Error:')} Test timed out in 5000ms.`, '  at tests/panel.test.ts:5:1', `${bad('1 failed')} | 47 passed (48)`],
  'npx tsc --noEmit': [dim('$ npx tsc --noEmit'), `${bad('error TS1005:')} '}' expected.`, bad('Found 1 error.')],
  'npm run test:browser': [dim('$ npm run test:browser'), `${good('✓')} chromium (16 tests)`, `${good('✓')} firefox (16 tests)`, `${bad('✗ FAIL')} webkit > the map is dark on a dark page`, `${bad('Error:')} expected #18181b, got #ffffff`, `${bad('1 failed')} | 47 passed`],
  'Follow every link': [dim('$ npm run links'), `${bad('404')} docs/start.md → https://tiles.example.org/help`, bad('1 link does not open')],
};
/** What a job wrote so far, step by step. */
export function logOf(run: Run, job: Job): readonly { readonly name: string; readonly status: RunStatus; readonly durationMs: number | null; readonly lines: readonly LogViewerEntry[] }[] {
  let at = Date.parse(run.at);
  return job.steps.map((step) => {
    const words = step.status === 'queued' || step.status === 'skipped' ? [] : ((step.status === 'failed' ? FAIL[step.name] : PASS[step.name]) ?? []);
    const shown = step.status === 'running' ? words.slice(0, 1) : words;
    const lines = shown.map((message, i) => ({ id: `${job.id}-${step.name}-${i}`, time: new Date(at + i * 900).toISOString(), message: message.replace('{sha}', run.sha.slice(0, 7)).replace('{title}', run.title) }));
    at += step.durationMs ?? 0;
    return { ...step, lines };
  });
}
