#!/usr/bin/env node
// Shoots a component's demo in presets, light and dark, at two widths. The showcase must be running (`npm start`).
//   node shoot.mjs <folder> <component> [demo]
// The demo is the part of its class after the component's name, in lower case: `basic` (default), `selection`.
// Environment: BASE (http://localhost:4200), PRESETS (Aura,Lara,Nora,Material), WIDTHS (820,390), HEIGHT (600),
// ACT: what to do first, as `hover@selector|click@selector|key@Tab`.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const { chromium } = createRequire(join(root, 'package.json'))('playwright');
const [folder, component, demo = 'basic'] = process.argv.slice(2);
if (!component) throw new Error('usage: shoot.mjs <folder> <component> [demo]');
const { BASE = 'http://localhost:4200', PRESETS = 'Aura,Lara,Nora,Material', WIDTHS = '820,390', HEIGHT = '600', ACT = '' } = process.env;
mkdirSync(folder, { recursive: true });

const jobs = PRESETS.split(',').flatMap((preset) => [false, true].flatMap((dark) => WIDTHS.split(',').map((width) => ({ preset, dark, width: Number(width) }))));
const browser = await chromium.launch();
const shoot = async ({ preset, dark, width }) => {
  const context = await browser.newContext({ viewport: { width, height: Number(HEIGHT) }, deviceScaleFactor: 1.5 });
  await context.addInitScript((name) => localStorage.setItem('ox-showcase-theme', JSON.stringify({ preset: name, primary: 'emerald', surface: null })), preset);
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log('page error:', error.message));
  await page.goto(`${BASE}/frame/${component}?example=${demo}&dark=${dark}`, { waitUntil: 'load' });
  await page.waitForSelector('.box > *');
  await page.waitForTimeout(400);
  for (const step of ACT.split('|').filter(Boolean)) {
    const [action, target] = [step.slice(0, step.indexOf('@')), step.slice(step.indexOf('@') + 1)];
    if (action === 'key') await page.keyboard.press(target);
    else await page.locator(target).first()[action]();
    await page.waitForTimeout(250);
  }
  const file = join(folder, `${component}-${demo}-${preset}-${dark ? 'dark' : 'light'}-${width}.png`);
  await page.screenshot({ path: file });
  console.log(file);
  await context.close();
};
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await shoot(jobs.shift()); }));
await browser.close();
