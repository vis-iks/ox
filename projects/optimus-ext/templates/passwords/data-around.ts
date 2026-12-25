import type { Device, Help, Made, Notice, Sent } from './model';
import { fromNow } from './words';

const noFile = { file: null, covered: false, password: '', note: '', most: null, off: false };
export const SENT: readonly Sent[] = [
  { ...noFile, id: 'wifi-guests', name: 'Wi-Fi for the house sitter', kind: 'text', text: 'Network: Kastanjelaan guests\nPassword: example-welkom-gasten', covered: true, note: 'The router is in the hall cupboard.', made: fromNow(-2), ends: fromNow(5), most: 5, seen: 2 },
  { ...noFile, id: 'contract', name: 'Lease of the studio', kind: 'file', text: '', file: { id: 's1', name: 'lease-studio.txt', size: 61, data: `data:text/plain;charset=utf-8,${encodeURIComponent('This is an example. There is no lease of a studio in here.\n')}` }, password: 'example', made: fromNow(-0.4), ends: fromNow(1.1), seen: 0 },
  { ...noFile, id: 'door', name: 'Code of the front door', kind: 'text', text: 'Today it is 0000, then the bell.', made: fromNow(-0.1), ends: fromNow(0.12), most: 1, seen: 0 },
  { ...noFile, id: 'server', name: 'Login for the test server', kind: 'text', text: 'user: test\npassword: example-only', covered: true, made: fromNow(-9), ends: fromNow(-2), most: 1, seen: 1 },
];

export const HELP: readonly Help[] = [
  { id: 'joris', name: 'Joris Verhoeven', email: 'joris@postduif.example', way: 'out', right: 'take', days: 7, state: 'ready', asked: null },
  { id: 'sanne', name: 'Sanne Lindhout', email: 'sanne@studiolindhout.example', way: 'out', right: 'see', days: 14, state: 'asked', asked: fromNow(-9.3) },
  { id: 'nadia', name: 'Nadia Kuipers', email: 'nadia@postduif.example', way: 'out', right: 'see', days: 30, state: 'invited', asked: null },
  { id: 'riet', name: 'Riet de Boer', email: 'riet.deboer@postduif.example', way: 'in', right: 'see', days: 3, state: 'ready', asked: null },
  { id: 'henk', name: 'Henk de Boer', email: 'henk.deboer@postduif.example', way: 'in', right: 'see', days: 7, state: 'given', asked: fromNow(-8) },
];
/** What Henk keeps, for whoever he trusts with it. */
export const HELPED: Readonly<Record<string, readonly { readonly name: string; readonly user: string; readonly password: string }[]>> = {
  henk: [{ name: 'Grachtbank', user: 'hdeboer', password: 'example-kluis-Henk1' }, { name: 'Postduif Mail', user: 'henk.deboer@postduif.example', password: 'example-duiventil-Henk2' }, { name: 'Zonnestroom', user: 'henk.deboer@postduif.example', password: 'example-dakpan-Henk3' }],
  riet: [{ name: 'Postduif Mail', user: 'riet.deboer@postduif.example', password: 'example-geranium-Riet1' }, { name: 'Zorgzaam verzekering', user: 'riet.deboer', password: 'example-breinaald-Riet2' }],
};

export const DEVICES: readonly Device[] = [
  { id: 'here', name: 'This browser', icon: 'pi pi-desktop', app: 'Latchkey for the web', where: 'Voorbeeldstad', seen: fromNow(0), here: true },
  { id: 'phone', name: 'Mila’s phone', icon: 'pi pi-mobile', app: 'Phone app', where: 'Voorbeeldstad', seen: fromNow(-0.03) },
  { id: 'laptop', name: 'Laptop of the studio', icon: 'pi pi-desktop', app: 'Browser extension', where: 'Voorbeeldstad', seen: fromNow(-0.4) },
  { id: 'tablet', name: 'Tablet in the kitchen', icon: 'pi pi-tablet', app: 'Tablet app', where: 'Voorbeeldstad', seen: fromNow(-61) },
];
/** A device that wants in now and waits for a yes. */
export const KNOCKING: Device = { id: 'new-phone', name: 'New phone', icon: 'pi pi-mobile', app: 'Phone app', where: 'Voorbeeldstad', seen: fromNow(-0.002) };

export const NOTICES: readonly Notice[] = [
  { id: 'n1', title: 'Boekenplank lost its passwords', body: 'Yours is one of them. Change it, and everywhere else you use it.', icon: 'pi pi-exclamation-triangle', at: fromNow(-0.08), read: false, place: { page: 'check', part: 'leaked' } },
  { id: 'n2', title: 'Riet said yes', body: 'Let them in when the four words on their screen are the same as yours.', icon: 'pi pi-user-plus', at: fromNow(-0.2), read: false, place: { page: 'share', circle: 'home' } },
  { id: 'n3', title: 'Sanne asked for access to your vault', body: 'It opens for them by itself unless you refuse.', icon: 'pi pi-heart', at: fromNow(-9.3), read: true, place: { page: 'help' } },
  { id: 'n4', title: 'Somebody opened “Wi-Fi for the house sitter”', body: 'It can be opened three more times.', icon: 'pi pi-send', at: fromNow(-1.2), read: true, place: { page: 'send' } },
];

export const MADE: readonly Made[] = [
  { text: 'example-Kq7!vTz2mWp9', at: fromNow(-1.1) },
  { text: 'example-lantern-tulip-harbor-seven', at: fromNow(-6) },
  { text: 'mila.verhoeven+comet@postduif.example', at: fromNow(-14) },
];
