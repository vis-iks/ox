import { By } from '@angular/platform-browser';
import { PasswordsPage } from '../templates/passwords';
import { Account } from '../templates/passwords/account';
import { Checks } from '../templates/passwords/checks';
import { Clip } from '../templates/passwords/clip';
import { bytesOf, codeAt, lettersOf, readKey } from '../templates/passwords/codes';
import { parseCsv, toCsv } from '../templates/passwords/csv';
import { ITEMS } from '../templates/passwords/data';
import { Filters } from '../templates/passwords/filters';
import { type Found, isThere, readCsv, readFile, toJson, toRows } from '../templates/passwords/formats';
import { Frame } from '../templates/passwords/frame';
import { Helping, opensAt } from '../templates/passwords/helping';
import { EXAMPLE_PASSWORD, EXAMPLE_PIN, Lock } from '../templates/passwords/lock';
import { type NameWish, type PasswordWish, chance, makeName, makePassword, makePhrase } from '../templates/passwords/making';
import { domainOf, looksLike, matches } from '../templates/passwords/matching';
import type { Item, Match, Place } from '../templates/passwords/model';
import { Safe } from '../templates/passwords/safe';
import { seal, unseal } from '../templates/passwords/seal';
import { Sending } from '../templates/passwords/sending';
import { Sharing } from '../templates/passwords/sharing';
import { makeKeys, printOf } from '../templates/passwords/ssh';
import { bitsOf, strengthOf } from '../templates/passwords/strength';
import { troublesOf } from '../templates/passwords/troubles';
import { dropFiles, openPage } from '../testing/page';

async function open(place?: Place) {
  const copied = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  const own = await openPage(PasswordsPage);
  const { injector } = own.fixture.debugElement;
  const stores = { account: injector.get(Account), checks: injector.get(Checks), clip: injector.get(Clip), filters: injector.get(Filters), frame: injector.get(Frame), helping: injector.get(Helping), lock: injector.get(Lock), safe: injector.get(Safe), sending: injector.get(Sending), sharing: injector.get(Sharing) };
  const { frame, safe } = stores;
  const stable = () => own.fixture.whenStable();
  const go = async (next: Place) => { frame.go(next); await stable(); };
  const type = async (selector: string, text: string) => {
    const field = document.querySelector<HTMLInputElement>(selector);
    expect(field, selector).not.toBeNull();
    field!.value = text;
    field!.dispatchEvent(new Event('input'));
    await stable();
  };
  const key = async (name: string, on: Element = document.body) => { on.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await stable(); };
  /** A button of the dialog that is open. */
  const answer = async (text: string) => {
    const button = [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].find((one) => (one.getAttribute('aria-label') ?? one.textContent!).trim() === text);
    expect(button, text).toBeDefined();
    button!.click();
    await stable();
  };
  const undo = async () => { await stable(); expect(frame.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  const text = (selector: string) => document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const item = (id: string): Item => safe.item(id)!;
  const dialogs = () => document.querySelectorAll('[role=dialog]').length;
  if (place) await go(place);
  return { ...own, ...stores, copied, stable, go, type, key, answer, undo, text, item, dialogs };
}
const WISH: PasswordWish = { length: 20, upper: true, lower: true, digits: true, signs: true, leastDigits: 3, leastSigns: 2, clear: true };
const NOTHING_KNOWN = { passwords: [], sites: {}, steps: [] };
const a = (id: string, change: Partial<Item> = {}): Item => ({ ...ITEMS.find((own) => own.id === id)!, ...change });

describe('passwords template', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  describe('codes that change', () => {
    it('gives the codes of the standard, in each of its hashes', async () => {
      const secret = (many: number) => lettersOf(new TextEncoder().encode('1234567890'.repeat(7).slice(0, many)));
      const at = (time: number, many: number, algorithm: string) => codeAt(readKey(`otpauth://totp/x?secret=${secret(many)}&digits=8&algorithm=${algorithm}`)!, time * 1000);
      expect(await at(59, 20, 'SHA1')).toBe('94287082');
      expect(await at(1111111109, 20, 'SHA1')).toBe('07081804');
      expect(await at(59, 32, 'SHA256')).toBe('46119246');
      expect(await at(59, 64, 'SHA512')).toBe('90693936');
    });

    it('reads the letters with spaces and in lower case, and refuses what is no secret', () => {
      expect(bytesOf('gezd gnbv gy3t qojq')).toEqual(new TextEncoder().encode('1234567890'));
      expect(readKey('JBSWY3DPEHPK3PXP')).toMatchObject({ digits: 6, period: 30, hash: 'SHA-1' });
      expect(readKey('otpauth://totp/x?secret=JBSWY3DPEHPK3PXP&period=60')?.period).toBe(60);
      expect([readKey('hello 189'), readKey('ABC'), readKey('')]).toEqual([null, null, null]);
    });
  });

  describe('the generator', () => {
    it('keeps to the length, the least of each kind and the letters that are easy to tell apart', () => {
      for (let time = 0; time < 200; time++) {
        const made = makePassword(WISH);
        expect(made).toHaveLength(20);
        expect(made.match(/\d/g)!.length).toBeGreaterThanOrEqual(3);
        expect(made.match(/[^a-zA-Z\d]/g)!.length).toBeGreaterThanOrEqual(2);
        expect(made).toMatch(/[a-z]/);
        expect(made).toMatch(/[A-Z]/);
        expect(made).not.toMatch(/[0Oo1lI]/);
      }
      expect(makePassword({ ...WISH, upper: false, lower: false, signs: false, length: 6 })).toMatch(/^\d{6}$/);
      expect(makePassword({ ...WISH, upper: false, lower: false, digits: false, signs: false })).toBe('');
    });

    it('draws again instead of favouring the low numbers', () => {
      const draws = [0xffffffff, 7];
      const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((box) => { (box as unknown as Uint32Array)[0] = draws.shift()!; return box; });
      expect(chance(10)).toBe(7);
      expect(random).toHaveBeenCalledTimes(2);
    });

    it('makes phrases and user names', () => {
      const phrase = makePhrase({ words: 5, between: '.', capital: true, digit: true });
      expect(phrase.split('.')).toHaveLength(5);
      expect(phrase).toMatch(/^([A-Z][a-z]+\d?\.?)+$/);
      expect(phrase.match(/\d/g)).toHaveLength(1);
      const wish: NameWish = { way: 'plus', email: 'mila@postduif.example', domain: '@own.example', capital: true, digit: false };
      expect(makeName(wish)).toMatch(/^mila\+[a-z]+\d{3}@postduif\.example$/);
      expect(makeName({ ...wish, way: 'domain' })).toMatch(/^[a-z]+\d{3}@own\.example$/);
      expect(makeName({ ...wish, way: 'words' })).toMatch(/^([A-Z][a-z]+){2}$/);
    });

    it('is not fooled by a word in disguise, and likes length', () => {
      expect(strengthOf('P@ssw0rd1').level).toBe(0);
      expect(strengthOf('aaaaaaaaaaaaaaaaaaaa').level).toBe(0);
      expect(strengthOf('qwertyuiop123456').level).toBe(0);
      expect(bitsOf('welkom2024')).toBeLessThan(bitsOf('xk7Rv9qLz2'));
      expect(strengthOf(makePassword(WISH))).toMatchObject({ level: 4, name: 'Strong' });
      expect(strengthOf('')).toMatchObject({ level: 0, bits: 0 });
    });
  });

  describe('which site', () => {
    it('compares an address in six ways', () => {
      const on = (address: string, match: Match, page: string) => matches({ address, match }, page);
      expect(on('https://mail.shop.example', 'domain', 'https://shop.example/x')).toBe(true);
      expect(on('https://mail.shop.example', 'host', 'https://shop.example/x')).toBe(false);
      expect(on('https://shop.example:8443', 'host', 'https://shop.example')).toBe(false);
      expect(on('https://shop.example/login', 'start', 'https://shop.example/login/two')).toBe(true);
      expect(on('https://shop.example/login', 'exact', 'https://shop.example/login/two')).toBe(false);
      expect(on('^https://.+\\.shop\\.example/', 'pattern', 'https://a.shop.example/')).toBe(true);
      expect(on('(', 'pattern', 'https://shop.example')).toBe(false);
      expect(on('https://shop.example', 'never', 'https://shop.example')).toBe(false);
    });

    it('does not take a neighbour or a disguise for the real one', () => {
      expect([domainOf('a.b.shop.co.uk'), domainOf('http://192.168.1.1/x'), domainOf('not an address')]).toEqual(['shop.co.uk', '192.168.1.1', '']);
      const site = { address: 'https://grachtbank.example', match: 'domain' as const };
      expect(matches(site, 'https://grachtbank.example.thief.example')).toBe(false);
      expect(matches(site, 'https://nietgrachtbank.example')).toBe(false);
      expect(looksLike('https://grachtbank-veilig.example', ITEMS)?.id).toBe('grachtbank');
      expect(looksLike('https://www.grachtbank.example', [a('grachtbank')])).toBeUndefined();
    });
  });

  describe('files', () => {
    it('reads commas, quotes and new lines inside a cell, and writes them back', () => {
      const rows = [['name', 'note'], ['a,b', 'say "hi"\nand go'], ['', 'x']];
      expect(parseCsv(toCsv(rows))).toEqual(rows);
      expect(parseCsv('﻿a,b\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
    });

    it('knows the columns of others, and sees what is there already', () => {
      const [login, note] = readCsv('folder,type,name,notes,login_uri,login_username,login_password,login_totp\nWork,login,Shop,,https://shop.example,mila,"a,b",JBSWY3DPEHPK3PXP\n,note,Idea,Hello,,,,');
      expect(login).toMatchObject({ folder: 'Work', draft: { kind: 'login', name: 'Shop', facts: { user: 'mila', password: 'a,b', code: 'JBSWY3DPEHPK3PXP' }, sites: [{ address: 'https://shop.example', match: 'domain' }] } });
      expect(note.draft).toMatchObject({ kind: 'note', name: 'Idea', notes: 'Hello' });
      expect(readFile('this,is\nnot,it')).toBeNull();
      expect(readFile('{"other": 1}')).toBeNull();
      const { password, user } = a('postduif').facts;
      expect(isThere(readCsv(`url,username,password\nhttps://postduif.example,${user},${password}`)[0], ITEMS)).toBe(true);
      expect(isThere(login, ITEMS)).toBe(false);
    });

    it('brings everything back from a file of its own, and logins and notes from a CSV', () => {
      const folders = [{ id: 'money', name: 'Money' }];
      const found = readFile(toJson([a('grachtbank'), a('debit')], folders)) as readonly Found[];
      expect(found.map(({ folder, draft }) => [folder, draft.kind, draft.facts, draft.again])).toEqual([a('grachtbank'), a('debit')].map(({ kind, facts, again }) => ['Money', kind, facts, again]));
      const rows = readCsv(toRows([a('grachtbank'), a('debit'), a('wifi')], folders));
      expect(rows.map(({ draft }) => draft.name)).toEqual(['Grachtbank', 'Wi-Fi at home']);
      expect(rows[0].draft.facts.password).toBe(a('grachtbank').facts.password);
    });

    it('locks a file so that only its password opens it', async () => {
      const file = await seal('a secret text', 'right', 1000);
      expect(JSON.stringify(file)).not.toContain('secret');
      expect((await seal('a secret text', 'right', 1000)).data).not.toBe(file.data);
      expect(await unseal(file, 'right')).toBe('a secret text');
      expect(await unseal(file, 'wrong')).toBeNull();
      expect(await unseal({ ...file, data: `A${file.data.slice(1)}` === file.data ? `B${file.data.slice(1)}` : `A${file.data.slice(1)}` }, 'right')).toBeNull();
    });

    it('makes a key pair with the fingerprint that ssh would show', async () => {
      const keys = (await makeKeys('mila@laptop'))!;
      expect(keys.public).toMatch(/^ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI\S+ mila@laptop$/);
      expect(keys.private).toContain('PRIVATE KEY');
      expect(await printOf(keys.public)).toBe(keys.print);
      expect(keys.print).toMatch(/^SHA256:[\w+/]{43}$/);
      expect(await printOf('no key')).toBeNull();
    });
  });

  describe('what is wrong with a login', () => {
    it('finds each trouble, and leaves out what you said is all right', () => {
      const time = Date.now();
      const fine = a('versmarkt', { since: new Date(time).toISOString() });
      const of = (items: readonly Item[], known = {}) => troublesOf(items, { ...NOTHING_KNOWN, ...known }, time);
      expect(of([fine]).get('versmarkt')).toEqual([]);
      expect(of([fine, { ...fine, id: 'other' }]).get('versmarkt')).toEqual(['twice']);
      expect(of([{ ...fine, since: '2015-01-01T00:00:00.000Z' }]).get('versmarkt')).toEqual(['old']);
      expect(of([{ ...fine, facts: { password: 'welkom' }, sites: [{ address: 'http://shop.example', match: 'domain' }] }]).get('versmarkt')).toEqual(['weak', 'plain']);
      expect(of([{ ...fine, sites: [{ address: 'http://192.168.1.1', match: 'domain' }] }]).get('versmarkt')).toEqual([]);
      expect(of([fine], { steps: ['versmarkt.example'], passwords: [fine.facts.password] }).get('versmarkt')).toEqual(['leaked', 'steps']);
      expect(of([{ ...fine, skip: ['steps'] }], { steps: ['versmarkt.example'] }).get('versmarkt')).toEqual([]);
    });

    it('stops saying that a site lost its passwords once yours is newer', () => {
      const known = { ...NOTHING_KNOWN, sites: { 'versmarkt.example': '2025-05-01T00:00:00.000Z' } };
      const since = (moment: string) => troublesOf([a('versmarkt', { since: moment })], known, Date.parse('2025-06-01')).get('versmarkt');
      expect(since('2025-04-01T00:00:00.000Z')).toEqual(['leaked']);
      expect(since('2025-05-02T00:00:00.000Z')).toEqual([]);
    });
  });

  describe('the lock', () => {
    it('opens on the vault, closes with one press and leaves nothing on the screen', async () => {
      const { host, press, lock, frame, stable } = await open();
      expect(host.querySelectorAll('ox-passwords-row').length).toBeGreaterThan(40);
      frame.editing.set({ id: 'postduif', kind: 'login' });
      await stable();
      lock.lock();
      await stable();
      expect(host.querySelector('ox-app-shell')).toBeNull();
      expect(document.body.textContent).not.toContain('Postduif');
      await press('Use the main password');
      expect(host.textContent).toContain(EXAMPLE_PASSWORD);
      expect(frame.editing()).toBeNull();
    });

    it('takes the PIN five times, and then only the main password', async () => {
      const { lock, stable, text, type, press, host } = await open();
      lock.lock();
      await stable();
      for (let time = 0; time < 5; time++) expect(lock.openWithPin('1111')).toBe(false);
      await stable();
      expect(lock.openWithPin(EXAMPLE_PIN)).toBe(false);
      expect(text('ox-passwords-door')).toContain('Main password');
      await type('#passwords-main', 'not this');
      await press('Unlock');
      expect(text('[role=alert]')).toContain('not your main password');
      await type('#passwords-main', EXAMPLE_PASSWORD);
      await press('Unlock');
      expect(host.querySelector('ox-passwords-vault')).not.toBeNull();
    });

    it('locks by itself when nobody touches it, and not when that is off', async () => {
      const { lock } = await open();
      const later = Date.now() + 16 * 60_000;
      lock.after.set(null);
      const time = vi.spyOn(Date, 'now').mockReturnValue(later);
      await new Promise((done) => setTimeout(done, 1100));
      expect(lock.door()).toBe('open');
      lock.after.set(15);
      await vi.waitFor(() => expect(lock.door()).toBe('locked'), 3000);
      time.mockRestore();
    });

    it('asks for a code after signing out when two steps are on', async () => {
      const { lock, stable, type, press, text } = await open();
      lock.steps.set('JBSWY3DPEHPK3PXP');
      lock.lock('out');
      await stable();
      await type('#passwords-main', EXAMPLE_PASSWORD);
      await press('Sign in');
      expect(lock.door()).toBe('out');
      await type('#passwords-step', 'abcdef');
      await press('Go on');
      await vi.waitFor(() => expect(text('[role=alert]')).toContain('not the code'));
      await type('#passwords-step', await codeAt(readKey('JBSWY3DPEHPK3PXP')!, Date.now()));
      await press('Go on');
      await vi.waitFor(() => expect(lock.door()).toBe('open'));
    });
  });

  describe('the vault', () => {
    it('searches names, user names and sites, and never passwords', async () => {
      const { type, filters, item, press, frame } = await open({ page: 'vault', view: 'all' });
      const field = 'ox-passwords-list input[type=search]';
      await type(field, 'theaternoord.example');
      expect(filters.shown().map(({ id }) => id)).toEqual(['theaternoord']);
      await type(field, item('postduif').facts.password!);
      expect(filters.shown()).toEqual([]);
      frame.see('folder:money');
      await type(field, 'steek');
      await press('Search everything');
      expect(filters.shown().map(({ id }) => id)).toEqual(expect.arrayContaining(['breiclub', 'marktplein']));
    });

    it('shows a password letter by letter, and covers it when you open something else', async () => {
      const { press, text, item, frame, stable } = await open({ page: 'vault', view: 'all', item: 'versmarkt' });
      expect(text('ox-passwords-item')).not.toContain(item('versmarkt').facts.password);
      await press('Show: Password');
      expect(text('ox-passwords-item ox-passwords-letters').replace(/ /g, '')).toBe(item('versmarkt').facts.password);
      frame.open('wolkenkast');
      await stable();
      frame.open('versmarkt');
      await stable();
      expect(document.querySelector('ox-passwords-item ox-passwords-letters')).toBeNull();
    });

    it('copies a password and empties the clipboard after a while, but leaves a user name on it', async () => {
      const { press, copied, clip, item, frame, host } = await open({ page: 'vault', view: 'all', item: 'versmarkt' });
      await press('Copy: User name');
      expect(copied).toHaveBeenLastCalledWith(item('versmarkt').facts.user);
      expect(clip.now()).toBeNull();
      clip.after.set(1);
      await press('Copy: Password');
      expect(copied).toHaveBeenLastCalledWith(item('versmarkt').facts.password);
      expect(frame.message()?.text).toContain('leaves the clipboard');
      expect(host.querySelector('.held')).not.toBeNull();
      await vi.waitFor(() => expect(copied).toHaveBeenLastCalledWith(''), 4000);
      expect(clip.now()).toBeNull();
    });

    it('asks for the main password before it shows what you protected, once while it is open', async () => {
      const { press, type, answer, lock, copied, item, text } = await open({ page: 'vault', view: 'all', item: 'grachtbank' });
      await press('Copy: Password');
      expect(copied).not.toHaveBeenCalled();
      await type('#passwords-again', 'wrong');
      await answer('Go on');
      expect(text('#passwords-again-wrong')).toContain('not your main password');
      await type('#passwords-again', EXAMPLE_PASSWORD);
      await answer('Go on');
      expect(copied).toHaveBeenLastCalledWith(item('grachtbank').facts.password);
      await press('Show: Password');
      expect(lock.asking()).toBeNull();
    });

    it('does not show, copy or change what you may only fill in', async () => {
      const { host, key, copied, frame, safe } = await open({ page: 'vault', view: 'all', item: 'zakenbank' });
      expect(host.querySelector('[aria-label="Show: Password"]')).toBeNull();
      await key('p');
      await key('e');
      expect(copied).not.toHaveBeenCalled();
      expect(frame.editing()).toBeNull();
      expect(safe.copy(['zakenbank'])).toBeNull();
      expect(safe.remove(['zakenbank'])).toBe(false);
      expect(frame.message()?.text).toContain('Sanne');
    });

    it('adds a login, and says what is missing first', async () => {
      const { key, type, answer, safe, text, undo } = await open({ page: 'vault', view: 'folder:travel' });
      const many = safe.live().length;
      await key('n');
      expect(text('.p-dialog-title')).toBe('New login');
      expect(document.querySelector<HTMLButtonElement>('.p-dialog-footer [title="Give it a name first"] button, .p-dialog-footer button:disabled')).not.toBeNull();
      await type('#passwords-name', 'Bus and tram');
      await type('#passwords-fact-password', 'Example!tram5lijn');
      await answer('Add');
      expect(safe.live().at(-1)).toMatchObject({ name: 'Bus and tram', folder: 'travel', facts: { password: 'Example!tram5lijn' } });
      await undo();
      expect(safe.live()).toHaveLength(many);
    });

    it('keeps the earlier password, and asks before it throws a change away', async () => {
      const { frame, stable, type, answer, item, undo, dialogs } = await open();
      const before = item('versmarkt').facts.password!;
      frame.editing.set({ id: 'versmarkt', kind: 'login' });
      await stable();
      await type('#passwords-fact-password', 'Example!nieuw7Mand');
      await answer('Cancel');
      expect(dialogs()).toBe(1);
      await answer('Go on writing');
      await answer('Save');
      expect(item('versmarkt').old[0].password).toBe(before);
      await undo();
      expect(item('versmarkt')).toMatchObject({ facts: { password: before }, old: [] });
    });

    it('puts a password of the generator in the field', async () => {
      const { frame, stable, answer } = await open();
      frame.editing.set({ kind: 'login' });
      await stable();
      await answer('Make a password');
      const made = document.querySelector('ox-passwords-maker ox-passwords-letters')!.textContent!.replace(/\s/g, '');
      await answer('Use this one');
      expect(document.querySelector<HTMLInputElement>('#passwords-fact-password')!.value).toBe(made);
      expect(document.querySelector('ox-passwords-maker')).toBeNull();
    });

    it('does things with many at once, and says which it had to leave', async () => {
      const { safe, filters, press, stable, item, undo, frame } = await open({ page: 'vault', view: 'all' });
      filters.picked.set(['versmarkt', 'fotolade', 'zakenbank']);
      await stable();
      await press('Move to the bin');
      expect(safe.bin().map(({ id }) => id)).toEqual(expect.arrayContaining(['versmarkt', 'fotolade']));
      expect(item('zakenbank').removed).toBeNull();
      expect(frame.message()?.text).toBe('2 items moved to the bin. 1 other is not yours to change');
      await undo();
      expect(item('versmarkt').removed).toBeNull();
    });

    it('moves to a new folder, and says who can open it in a shared vault', async () => {
      const { frame, stable, answer, type, item, fixture, text } = await open();
      frame.moving.set(['versmarkt']);
      await stable();
      const select = () => fixture.debugElement.query(By.css('ox-passwords-move p-select'));
      select().triggerEventHandler('ngModelChange', 'new');
      await stable();
      await type('#passwords-new-folder', 'Food');
      await answer('Move');
      expect(item('versmarkt').folder).toBeTruthy();
      frame.moving.set(['versmarkt']);
      await stable();
      fixture.debugElement.query(By.css('ox-passwords-move p-selectbutton')).triggerEventHandler('ngModelChange', 'vault');
      await stable();
      select().triggerEventHandler('ngModelChange', 'watching');
      await stable();
      expect(text('ox-passwords-move')).toContain('Joris and Fien can open it too');
      await answer('Move');
      expect(item('versmarkt').vault).toBe('watching');
    });

    it('walks through the list with the keys, but not behind a dialog', async () => {
      const { key, frame, filters, stable, item } = await open({ page: 'vault', view: 'all', item: 'postduif' });
      const [first, second] = filters.shown();
      frame.open(first.id);
      await stable();
      await key('j');
      expect(frame.place().item).toBe(second.id);
      await key('f');
      expect(item(second.id).favourite).toBe(!second.favourite);
      frame.moving.set([second.id]);
      await stable();
      await key('Delete');
      expect(item(second.id).removed).toBeNull();
      frame.moving.set(null);
    });

    it('puts something back from the bin, or deletes it for good', async () => {
      const { press, safe, item, undo } = await open({ page: 'vault', view: 'bin', item: 'oude-fiets' });
      expect(safe.daysLeft(item('oude-fiets'))).toBe(24);
      await press('Put back');
      expect(item('oude-fiets').removed).toBeNull();
      await undo();
      await press('Empty the bin');
      expect(safe.bin()).toEqual([]);
      await undo();
      expect(safe.bin()).toHaveLength(3);
    });
  });

  describe('the check', () => {
    it('leads from a leaked password to a new one', async () => {
      const { checks, press, answer, item, frame } = await open({ page: 'check' });
      expect(checks.list('leaked').map(({ id }) => id)).toContain('boekenplank');
      const [urgent, score] = [checks.urgent(), checks.score()];
      await press('Begin with Boekenplank');
      expect(frame.fixing()).toBe('boekenplank');
      await answer('Save it');
      expect(checks.of('boekenplank')).not.toContain('leaked');
      expect(strengthOf(item('boekenplank').facts.password!).level).toBe(4);
      expect(checks.urgent()).toBe(urgent - 1);
      expect(checks.score()).toBeGreaterThan(score);
    });

    it('names the other login with the same password, and can leave one out', async () => {
      const { checks, item, press, undo } = await open({ page: 'check', part: 'twice' });
      expect(checks.twins(item('breiclub')).map(({ name }) => name)).toEqual(['Marktplein']);
      await press('Leave Marktplein out of this check');
      expect(checks.skipped('twice').map(({ id }) => id)).toEqual(['marktplein']);
      await undo();
      expect(checks.skipped('twice')).toEqual([]);
    });
  });

  describe('sharing', () => {
    it('gives the most of what somebody has by name and through their groups', async () => {
      const { sharing } = await open();
      const right = (vault: string, id: string) => sharing.rightOf(sharing.vault(vault), sharing.circle('studio')!.members.find((own) => own.id === id));
      expect(right('clients', 'tobias')).toBe('change');
      expect(right('clients', 'yuna')).toBe('fill');
      expect(right('office', 'yuna')).toBeNull();
      expect(right('money', 'pieter')).toBeNull();
      sharing.saveGroup('studio', 'Freelancers', ['yuna'], 'freelance');
      sharing.setRight('clients', 'people', 'yuna', 'see');
      expect(right('clients', 'yuna')).toBe('see');
    });

    it('lets somebody in after the words, and always keeps one person who looks after it', async () => {
      const { sharing, stable, go, answer, frame, text } = await open();
      const riet = () => sharing.circle('home')!.members.find(({ id }) => id === 'riet')!;
      expect(sharing.openers(sharing.vault('family')).map(({ member }) => member.id)).not.toContain('riet');
      await go({ page: 'share', circle: 'home' });
      sharing.form.set({ what: 'letIn', circle: 'home', id: 'riet' });
      await stable();
      expect(text('[role=dialog]')).toContain(riet().words.split(' ')[0]);
      await answer('They are the same');
      expect(sharing.openers(sharing.vault('family')).map(({ member }) => member.id)).toContain('riet');
      const [mila, joris] = sharing.circle('home')!.members;
      sharing.setRuns('home', joris, false);
      sharing.remove('home', mila);
      expect(sharing.circle('home')!.members).toHaveLength(4);
      expect(frame.message()?.text).toContain('first');
    });

    it('invites several people at once, and nobody twice', async () => {
      const { sharing } = await open();
      expect(sharing.invite('studio', ['noa.smit@letters.example', 'BRAM@studiolindhout.example', 'noa.smit@letters.example', 'ed@x.example'], false, ['design'], { office: 'see' })).toBe(2);
      const [noa] = sharing.circle('studio')!.members.slice(-2);
      expect(noa).toMatchObject({ name: 'Noa Smit', state: 'invited', groups: ['design'] });
      expect(sharing.vault('office').people[noa.id]).toBe('see');
      expect(sharing.openers(sharing.vault('office')).map(({ member }) => member.id)).not.toContain(noa.id);
    });

    it('shows what others share once you join, and brings your things home when a vault goes', async () => {
      const { press, safe, sharing, item, undo } = await open({ page: 'share' });
      expect(safe.item('clubdemeeuwen')).toBeUndefined();
      await press('Join');
      expect(item('clubdemeeuwen').name).toBe('Ticket system');
      expect(sharing.may(item('clubdemeeuwen'), 'change')).toBe(false);
      safe.removeVault('family');
      expect(item('router').vault).toBe('own');
      await undo();
      expect(item('router').vault).toBe('family');
    });
  });

  describe('sending and emergencies', () => {
    it('ends a link after the last time it may be opened', async () => {
      const { press, sending, text } = await open({ page: 'send', send: 'door' });
      await press('Open');
      expect(text('ox-passwords-receive pre')).toContain('0000');
      expect(sending.state(sending.get('door')!)).toBe('used');
      await press('Back to everything you sent');
      expect(sending.open().map(({ id }) => id)).not.toContain('door');
    });

    it('asks the receiver for the password, and makes a new link from the form', async () => {
      const { press, type, text, go, sending, stable, answer } = await open({ page: 'send', send: 'contract' });
      await type('#passwords-receive', 'wrong');
      await press('Open');
      expect(text('[role=alert]')).toContain('not the password');
      expect(sending.get('contract')!.seen).toBe(0);
      await type('#passwords-receive', 'example');
      await press('Open');
      expect(text('ox-passwords-receive')).toContain('lease-studio.txt');
      await go({ page: 'send' });
      sending.editing.set('new');
      await stable();
      await type('#passwords-send-name', 'Alarm');
      await type('#passwords-send-text', 'Hold A');
      await answer('Make the link');
      expect(sending.sent()[0]).toMatchObject({ name: 'Alarm', text: 'Hold A', seen: 0 });
      expect(sending.ready()).toBe(sending.sent()[0].id);
    });

    it('lets somebody in when nobody refused in time, and not before', async () => {
      const { helping, undo } = await open({ page: 'help' });
      const sanne = () => helping.mine().find(({ id }) => id === 'sanne')!;
      expect(Date.parse(opensAt(sanne()))).toBeGreaterThan(Date.now());
      helping.refuse(sanne());
      expect(sanne().state).toBe('ready');
      await undo();
      expect(sanne().state).toBe('asked');
      helping.all.update((all) => all.map((own) => (own.id === 'sanne' ? { ...own, days: 9 } : own)));
      await vi.waitFor(() => expect(sanne().state).toBe('given'), 2000);
    });
  });

  describe('in the browser', () => {
    it('fills in a login and its code, and signs in', async () => {
      const { press, text, host } = await open({ page: 'browser', part: 'codeschuur' });
      await press('Fill in');
      await press('Sign in');
      expect(text('ox-passwords-web-page')).toContain('One more step');
      await press('Fill in the code');
      await vi.waitFor(() => expect(host.querySelector<HTMLInputElement>('ox-passwords-web-page input')!.value).toMatch(/^\d{6}$/));
      await press('Go on');
      await vi.waitFor(() => expect(text('ox-passwords-web-page')).toContain('You are signed in'));
    });

    it('has nothing for a page that only looks like your bank', async () => {
      const { text, host } = await open({ page: 'browser', part: 'fake' });
      expect(text('ox-passwords-extension')).toContain('This looks like Grachtbank, but it is not');
      expect([...host.querySelectorAll('ox-passwords-extension button')].map((button) => button.textContent!.trim())).not.toContain('Fill in');
    });

    it('keeps a new account', async () => {
      const { type, press, safe, text } = await open({ page: 'browser', part: 'fiets' });
      await type('#passwords-web-user', 'mila@verhoeven.example');
      await type('#passwords-web-password', 'Example!ketting9Zadel');
      await press('Make the account');
      await press('Save');
      expect(safe.live().at(-1)).toMatchObject({ name: 'Groene Fiets', facts: { user: 'mila@verhoeven.example' }, sites: [{ address: 'https://www.groenefiets.example', match: 'domain' }] });
      expect(text('ox-passwords-extension')).toContain('mila@verhoeven.example');
    });
  });

  describe('settings', () => {
    it('shows what is in a file before it adds anything', async () => {
      const { press, safe, undo, text } = await open({ page: 'settings', part: 'import' });
      const many = safe.live().length;
      await press('Try it with an example');
      expect(text('ox-passwords-settings-import')).toContain('has 3 items. You have 1 of them already');
      expect(safe.live()).toHaveLength(many);
      await press('Add 2 items');
      expect(safe.live()).toHaveLength(many + 2);
      await undo();
      expect(safe.live()).toHaveLength(many);
    });

    it('exports a locked file after the main password, without what you may only fill in', async () => {
      const files: Blob[] = [];
      vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => { files.push(file as Blob); return 'data:,'; });
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
      const { type, host, stable, answer, item } = await open({ page: 'settings', part: 'export' });
      await type('#passwords-export', 'for the file');
      host.querySelector<HTMLElement>('ox-passwords-settings-export button[type=submit]')!.click();
      await stable();
      expect(files).toEqual([]);
      await type('#passwords-again', EXAMPLE_PASSWORD);
      await answer('Go on');
      await vi.waitFor(() => expect(files).toHaveLength(1), 5000);
      const text = await files[0].text();
      expect(text).not.toContain('Postduif');
      const inside = (await unseal(JSON.parse(text), 'for the file'))!;
      expect(inside).toContain(item('postduif').facts.password);
      expect(inside).not.toContain(item('zakenbank').facts.password);
    });
  });

  it('shows the list first on a phone, and one item after that', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((media) => Object.assign(new EventTarget(), { media, matches: /max-width/.test(media), addListener: () => undefined, removeListener: () => undefined }) as unknown as MediaQueryList);
    const { host, frame, stable } = await open();
    expect(frame.place().item).toBeUndefined();
    host.querySelector<HTMLElement>('ox-passwords-row a, ox-passwords-row button')!.click();
    await stable();
    expect(host.querySelector('ox-passwords-item')).not.toBeNull();
  });

  it('keeps files that are dropped on an item, up to 5 MB', async () => {
    const { frame, safe, stable, go } = await open();
    const { id } = safe.items().find((own) => !own.removed && !own.files.length)!;
    await go({ page: 'vault', view: 'all', item: id });
    dropFiles('ox-passwords-files section', new File([new Uint8Array(5_000_001)], 'film.mov'));
    await stable();
    expect(frame.message()?.text).toBe('film.mov is larger than 5 MB');
    dropFiles('ox-passwords-files section', new File(['x'], 'codes.txt', { type: 'text/plain' }));
    await vi.waitFor(() => expect(safe.items().find((own) => own.id === id)!.files.map(({ name }) => name)).toEqual(['codes.txt']));
  });
});
