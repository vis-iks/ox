/** A made-up page of a made-up site, to try the browser window on. */
export interface WebPage {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  /** Signing in, or making an account. */
  readonly kind: 'in' | 'new';
  /** Whose look it has: the domain of the site it is, or pretends to be. */
  readonly look: string;
  readonly text: string;
  /** What there is to see here, for whoever tries it. */
  readonly try: string;
  /** Offers a passkey too. */
  readonly passkey?: true;
}
export const WEB_PAGES: readonly WebPage[] = [
  { id: 'versmarkt', name: 'Versmarkt', address: 'https://www.versmarkt.example/inloggen', kind: 'in', look: 'versmarkt.example', text: 'Sign in to order', try: 'One login fits. Fill it in and sign in.' },
  { id: 'codeschuur', name: 'Codeschuur', address: 'https://codeschuur.example/login', kind: 'in', look: 'codeschuur.example', text: 'Sign in to your code', try: 'It asks for a code too, and it takes a passkey.', passkey: true },
  { id: 'grachtbank', name: 'Grachtbank', address: 'https://www.grachtbank.example/mijn', kind: 'in', look: 'grachtbank.example', text: 'Your bank along the canal', try: 'This login asks for your main password first.' },
  { id: 'fake', name: 'Grachtbank?', address: 'https://grachtbank-veilig.example/mijn', kind: 'in', look: 'grachtbank.example', text: 'Your bank along the canal', try: 'It looks the same, but look at the address.' },
  { id: 'zakenbank', name: 'Zakenbank', address: 'https://inloggen.zakenbank.example', kind: 'in', look: 'zakenbank.example', text: 'For companies', try: 'You may fill this one in, but not see it.' },
  { id: 'fiets', name: 'Groene Fiets', address: 'https://www.groenefiets.example/nieuw', kind: 'new', look: 'groenefiets.example', text: 'Make an account', try: 'A new account: let the generator fill in the password, then save it.' },
];
