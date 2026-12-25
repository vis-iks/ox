import { type Facts, type Folder, type Item, type KeptFile, type Kind, ME, OWN, type Site } from './model';
import { fromNow } from './words';

/** The browser's own way to hold a small text file. */
const textFile = (id: string, name: string, text: string): KeptFile => ({ id, name, size: text.length, data: `data:text/plain;charset=utf-8,${encodeURIComponent(text)}` });

type More = Partial<Omit<Item, 'since' | 'made' | 'changed' | 'used' | 'removed'>> & { readonly since?: number; readonly made?: number; readonly changed?: number; readonly used?: number | null; readonly removed?: number };
/** One thing to keep; the times are in days from now. */
function thing(id: string, kind: Kind, name: string, facts: Facts, { since, made = -500, changed = since ?? made, used = -9, removed, ...more }: More = {}): Item {
  return {
    id, kind, name, facts, vault: OWN, folder: null, favourite: false, again: false, notes: '', sites: [], own: [], files: [], old: [], by: ME, skip: [], ...more,
    since: fromNow(since ?? made), made: fromNow(made), changed: fromNow(changed), used: used === null ? null : fromNow(used), removed: removed === undefined ? null : fromNow(removed),
  };
}
const site = (address: string, match: Site['match'] = 'domain'): Site => ({ address, match });
const login = (id: string, name: string, user: string, password: string, more: More & { readonly code?: string; readonly at?: string } = {}): Item => {
  const { code, at = `https://${id}.example`, ...rest } = more;
  return thing(id, 'login', name, { user, password, ...(code ? { code } : {}) }, { sites: [site(at)], ...rest });
};
const MAIL = 'mila.verhoeven@postduif.example';
const WORK = 'mila@studiolindhout.example';

export const FOLDERS: readonly Folder[] = [
  { id: 'home', name: 'At home' },
  { id: 'money', name: 'Money' },
  { id: 'shops', name: 'Shops' },
  { id: 'travel', name: 'Travel' },
  { id: 'work', name: 'Work' },
];

/** Everything in the vault. Nothing opens anything: the sites, the numbers and the passwords are made up. */
export const ITEMS: readonly Item[] = [
  login('postduif', 'Postduif Mail', MAIL, 'Example!7Kq-tram9Vw', {
    code: 'MADEUPSECRETPOSTDUIF2345', favourite: true, since: -140, made: -1900, used: -0.05, sites: [site('https://mail.postduif.example'), site('https://account.postduif.example/login', 'start')],
    notes: 'This mail address opens nearly everything else. If something is wrong, change this one first.',
    own: [{ name: 'Recovery address', value: 'joris@postduif.example', type: 'text' }, { name: 'Phone PIN', value: '0000-example', type: 'secret' }, { name: 'Ads turned off', value: 'yes', type: 'check' }],
    files: [textFile('f1', 'recovery-codes.txt', 'Made-up recovery codes for the example\n\n1111-aaaa\n2222-bbbb\n3333-cccc\n4444-dddd\n')],
    old: [{ password: 'Example!4Rb-boot2Xy', until: fromNow(-140) }, { password: 'example-duif-2021', until: fromNow(-870) }],
  }),
  login('grachtbank', 'Grachtbank', 'mverhoeven', 'Example#Q4z!mist8Lp3', { code: 'MADEUPSECRETGRACHTBANK77', favourite: true, again: true, folder: 'money', since: -210, used: -1, own: [{ name: 'Customer number', value: '555 0142', type: 'text' }], notes: 'Lost the card? Call +31 6 555 0119, day and night.' }),
  login('boekenplank', 'Boekenplank', MAIL, 'Example-lezen-88', { folder: 'shops', since: -400, used: -20 }),
  login('zonnestroom', 'Zonnestroom', MAIL, 'example!Lamp7Vqz2w', { vault: 'family', folder: 'home', since: -330, used: -32, by: 'joris', sites: [site('https://mijn.zonnestroom.example', 'host')], own: [{ name: 'Contract', value: 'ZS-0000-1234', type: 'text' }] }),
  login('treinreis', 'Treinreis', MAIL, 'Spoor.example.51xKm', { folder: 'travel', favourite: true, since: -88, used: -2, sites: [site('https://www.treinreis.example'), site('https://app.treinreis.example')], own: [{ name: 'Card number', value: '3528 0000 0000 0000', type: 'text' }] }),
  login('schoolplein', 'Schoolplein', 'ouders.fien', 'Example&krijt3Bzt', { vault: 'family', since: -150, used: -4, sites: [site('https://ouders.schoolplein.example')], notes: 'Report sick before half past eight.' }),
  login('kijkdoos', 'Kijkdoos', 'verhoeven-thuis', 'example-popcorn-Zes!41', { vault: 'watching', since: -260, used: -1, own: [{ name: 'Child lock', value: '0000', type: 'secret' }] }),
  login('versmarkt', 'Versmarkt', MAIL, 'Kaas3Example!wortel', { folder: 'shops', since: -75, used: -3, sites: [site('https://www.versmarkt.example')] }),
  login('belastingloket', 'Belastingloket', 'verhoeven-m', 'example%Blauw9Envelop', { again: true, folder: 'money', since: -290, used: -118, sites: [site('https://mijn.belastingloket.example')] }),
  login('zorgzaam', 'Zorgzaam verzekering', MAIL, 'Example=pleister7Rk', { folder: 'money', since: -365, used: -41 }),
  login('codeschuur', 'Codeschuur', 'milaverhoeven', 'Example^schuur!62Qn', { code: 'MADEUPSECRETCODESCHUUR22', folder: 'work', since: -120, used: -0.3, files: [textFile('f2', 'codeschuur-recovery.txt', 'Made-up recovery codes for the example\n\naaaa1111\nbbbb2222\n')] }),
  login('wolkenkast', 'Wolkenkast', MAIL, 'Example~regen4Hoge', { since: -310, used: -6 }),
  login('fotolade', 'Fotolade', MAIL, 'example2019', { since: -1700, made: -1700, used: -60 }),
  login('draaitafel', 'Draaitafel', MAIL, 'Lp!33example+naald', { vault: 'watching', since: -205, used: -0.6 }),
  login('breiclub', 'Breiclub forum', 'steekjelos', 'example-steek-tuin', { since: -640, used: -15 }),
  login('marktplein', 'Marktplein', 'steekjelos', 'example-steek-tuin', { folder: 'shops', since: -700, used: -28 }),
  login('vleugel', 'Vleugel Airlines', MAIL, 'Example@wolk77Trap', { folder: 'travel', since: -430, used: -190, own: [{ name: 'Frequent flyer', value: 'VL 000 142', type: 'text' }] }),
  login('slaaplekker', 'Slaaplekker', MAIL, 'example_Kussen5dons', { folder: 'travel', since: -180, used: -44 }),
  login('ochtendblad', 'Ochtendblad', MAIL, 'Example;krant6Inkt', { since: -510, used: -1, at: 'http://ochtendblad.example/inloggen' }),
  login('stadsbieb', 'Stadsbieb', '20000142', 'Example+plank9Stil', { vault: 'family', since: -1420, made: -1420, used: -12 }),
  login('sportzaal', 'Sportzaal', MAIL, 'welkom-example', { since: -240, used: -8 }),
  login('speelhoek', 'Speelhoek', 'fienix09', 'fakepassword1', { vault: 'watching', since: -95, used: -0.2, by: 'fien' }),
  login('router', 'Router at home', 'admin', 'Example*kelder8Kast', { vault: 'family', folder: 'home', since: -600, used: -77, at: 'http://192.168.1.1' }),
  // The studio.
  login('drukpers', 'Drukpers print shop', WORK, 'Example?papier3Snij', { vault: 'office', folder: 'work', since: -160, used: -5, by: 'sanne' }),
  login('domeinhuis', 'Domeinhuis', WORK, 'Example>naam42Bord', { vault: 'office', folder: 'work', code: 'MADEUPSECRETDOMEINHUIS33', since: -250, used: -21, by: 'sanne' }),
  login('webwerf', 'Webwerf hosting', WORK, 'Example<kraan8Haven', { vault: 'office', folder: 'work', since: -230, used: -2, sites: [site('https://paneel.webwerf.example')] }),
  login('letterwinkel', 'Letterwinkel', 'studio-lindhout', 'example/Serif5rond', { vault: 'office', since: -410, used: -30, by: 'aisha', own: [{ name: 'Licence', value: '5 computers', type: 'text' }] }),
  login('bakkerijvandam', 'Bakkerij Van Dam', 'redactie', 'Example.deeg4Korst!', { vault: 'clients', since: -60, used: -3, by: 'bram', at: 'https://beheer.bakkerijvandam.example' }),
  login('museumdespiegel', 'Museum De Spiegel', 'lindhout', 'example:Lijst7goud9', { vault: 'clients', since: -130, used: -11, by: 'aisha', at: 'https://cms.museumdespiegel.example' }),
  login('theaternoord', 'Theater Noord', 'studio', 'welkom-theater', { vault: 'clients', since: -20, used: -1, by: 'tobias', at: 'https://theaternoord.example/beheer' }),
  login('zakenbank', 'Zakenbank', 'lindhout-01', 'Example!munt6Kluis9', { vault: 'money', since: -190, used: -7, by: 'sanne', at: 'https://inloggen.zakenbank.example' }),
  login('boekhoudhulp', 'Boekhoudhulp', WORK, 'Example$bon5Schoen', { vault: 'money', since: -340, used: -14, by: 'sanne' }),
  // Cards.
  thing('debit', 'card', 'Grachtbank card', { holder: 'M Verhoeven', brand: 'Debit card', number: '0000 1111 2222 3333', ends: '09/28', cvc: '000', pin: '0000' }, { favourite: true, folder: 'money', used: -4, again: true }),
  thing('credit', 'card', 'Travel credit card', { holder: 'M Verhoeven', brand: 'Credit card', number: '0000 4444 5555 6666', ends: endsSoon(), cvc: '111' }, { folder: 'travel', used: -22, notes: 'Covers a rental car up to 30 days.' }),
  thing('fuel', 'card', 'Studio fuel card', { holder: 'Studio Lindhout', brand: 'Fuel card', number: '0000 7777 8888 9999', ends: '03/29', pin: '1111' }, { vault: 'money', used: -16, by: 'sanne' }),
  // Identities.
  thing('me', 'identity', 'Mila', { person: 'Mila Verhoeven', born: '1986-04-12', email: MAIL, phone: '+31 6 555 0142', street: 'Kastanjelaan 14', postcode: '0000 AB', city: 'Voorbeeldstad', country: 'Netherlands', citizen: '000000000', passport: 'EXAMPLE00', licence: '0000000000' }, { used: -13, files: [textFile('f3', 'passport-details.txt', 'There is no passport in this file. It is an example.\n')] }),
  thing('fien-id', 'identity', 'Fien', { person: 'Fien Verhoeven', born: '2010-11-03', street: 'Kastanjelaan 14', postcode: '0000 AB', city: 'Voorbeeldstad', country: 'Netherlands', citizen: '000000001' }, { vault: 'family', used: -70 }),
  // Notes.
  thing('wifi', 'note', 'Wi-Fi at home', {}, { vault: 'family', folder: 'home', favourite: true, used: -10, notes: 'Network: Kastanjelaan\nPassword: example-kastanje-wifi\n\nGuests\nNetwork: Kastanjelaan guests\nPassword: example-welkom-gasten' }),
  thing('shed', 'note', 'Bike lock and shed', {}, { folder: 'home', again: true, used: -36, notes: 'Bike lock: 0-0-0-0\nShed: the key hangs behind the paint.\nSpare bike key: with Joris.' }),
  thing('alarm', 'note', 'Alarm at the studio', {}, { vault: 'office', folder: 'work', used: -26, by: 'sanne', notes: 'On: hold A for three seconds.\nOff: 0000, then the hash key.\n\nIf it goes off by mistake, call +31 6 555 0175 and say the word "example".' }),
  // Keys.
  thing('laptop-key', 'key', 'Laptop', { print: 'SHA256:ExampleOnlyExampleOnlyExampleOnlyExampleOnl', public: 'ssh-ed25519 AAAAexampleexampleexampleexampleexampleexampleexampleexample mila@laptop', private: '-----BEGIN MADE-UP KEY-----\nThis is not a key. It is an example.\nIt opens nothing.\n-----END MADE-UP KEY-----' }, { folder: 'work', used: -0.4, made: -230 }),
  thing('server-key', 'key', 'Studio web server', { print: 'SHA256:AnotherExampleAnotherExampleAnotherExample0', public: 'ssh-ed25519 AAAAanotherexampleanotherexampleanotherexampleanother deploy@studio', private: '-----BEGIN MADE-UP KEY-----\nThis is not a key either.\n-----END MADE-UP KEY-----' }, { vault: 'office', folder: 'work', used: -2, made: -400, by: 'sanne' }),
  // Passkeys.
  thing('postduif-pass', 'passkey', 'Postduif Mail', { user: MAIL, device: 'Phone' }, { sites: [site('https://postduif.example')], made: -45, used: -0.5 }),
  thing('codeschuur-pass', 'passkey', 'Codeschuur', { user: 'milaverhoeven', device: 'Laptop' }, { sites: [site('https://codeschuur.example')], folder: 'work', made: -118, used: -3 }),
  // What the football club shares, once you say yes.
  login('clubdemeeuwen', 'Ticket system', 'kantine', 'Example!fluit4Doel', { vault: 'club-vault', made: -80, used: null, by: 'club-from' }),
  thing('canteen', 'note', 'Canteen rota', {}, { vault: 'club-vault', made: -30, used: null, by: 'club-from', notes: 'Saturday from nine. The key is with Karim.' }),
  // The bin.
  login('oude-fiets', 'Groene Fiets', MAIL, 'example-ketting-3Zw', { since: -900, used: -400, removed: -6, at: 'https://www.groenefiets.example' }),
  thing('old-card', 'card', 'Old bank card', { holder: 'M Verhoeven', brand: 'Debit card', number: '0000 9999 8888 7777', ends: '09/23' }, { removed: -21, used: -480 }),
  thing('camping', 'note', 'Gate code of the campsite', {}, { removed: -27, used: -200, notes: 'Gate: 0000#' }),
];

/** The end of next month, as it is on a card: this one says that it ends soon. */
function endsSoon(): string {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getFullYear()).slice(2)}`;
}
