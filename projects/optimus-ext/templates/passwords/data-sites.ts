import type { Known } from './troubles';
import { fromNow } from './words';

export interface SiteLook {
  readonly icon: string;
  /** One of the theme's hues. */
  readonly hue: string;
}
/** How the sites of the example look. Yours have a picture of their own (`https://site/favicon.ico`, through your server: asking the site itself tells it who has an account). */
export const SITE_LOOKS: Readonly<Record<string, SiteLook>> = {
  'postduif.example': { icon: 'pi pi-envelope', hue: 'sky' },
  'grachtbank.example': { icon: 'pi pi-building-columns', hue: 'indigo' },
  'boekenplank.example': { icon: 'pi pi-book', hue: 'amber' },
  'zonnestroom.example': { icon: 'pi pi-sun', hue: 'yellow' },
  'treinreis.example': { icon: 'pi pi-ticket', hue: 'blue' },
  'schoolplein.example': { icon: 'pi pi-graduation-cap', hue: 'teal' },
  'kijkdoos.example': { icon: 'pi pi-video', hue: 'red' },
  'versmarkt.example': { icon: 'pi pi-shopping-cart', hue: 'green' },
  'belastingloket.example': { icon: 'pi pi-percentage', hue: 'slate' },
  'zorgzaam.example': { icon: 'pi pi-heart', hue: 'rose' },
  'codeschuur.example': { icon: 'pi pi-code', hue: 'zinc' },
  'wolkenkast.example': { icon: 'pi pi-cloud', hue: 'cyan' },
  'fotolade.example': { icon: 'pi pi-image', hue: 'fuchsia' },
  'draaitafel.example': { icon: 'pi pi-headphones', hue: 'emerald' },
  'breiclub.example': { icon: 'pi pi-comments', hue: 'pink' },
  'marktplein.example': { icon: 'pi pi-tag', hue: 'orange' },
  'vleugel.example': { icon: 'pi pi-send', hue: 'sky' },
  'slaaplekker.example': { icon: 'pi pi-moon', hue: 'violet' },
  'ochtendblad.example': { icon: 'pi pi-megaphone', hue: 'stone' },
  'stadsbieb.example': { icon: 'pi pi-bookmark', hue: 'purple' },
  'sportzaal.example': { icon: 'pi pi-bolt', hue: 'lime' },
  'speelhoek.example': { icon: 'pi pi-star', hue: 'violet' },
  'groenefiets.example': { icon: 'pi pi-directions', hue: 'green' },
  'domeinhuis.example': { icon: 'pi pi-globe', hue: 'blue' },
  'webwerf.example': { icon: 'pi pi-server', hue: 'orange' },
  'letterwinkel.example': { icon: 'pi pi-language', hue: 'rose' },
  'drukpers.example': { icon: 'pi pi-print', hue: 'slate' },
  'bakkerijvandam.example': { icon: 'pi pi-shop', hue: 'amber' },
  'museumdespiegel.example': { icon: 'pi pi-palette', hue: 'purple' },
  'theaternoord.example': { icon: 'pi pi-ticket', hue: 'red' },
  'zakenbank.example': { icon: 'pi pi-building-columns', hue: 'teal' },
  'boekhoudhulp.example': { icon: 'pi pi-calculator', hue: 'emerald' },
  'clubdemeeuwen.example': { icon: 'pi pi-flag', hue: 'sky' },
};

/** What is known outside about leaks and two steps. All made up. */
export const KNOWN: Known = {
  passwords: ['welkom-example', 'example2019', 'fakepassword1'],
  sites: { 'boekenplank.example': fromNow(-12), 'fotolade.example': fromNow(-900) },
  steps: ['postduif.example', 'grachtbank.example', 'codeschuur.example', 'wolkenkast.example', 'marktplein.example', 'webwerf.example', 'zonnestroom.example', 'domeinhuis.example', 'speelhoek.example', 'vleugel.example', 'boekhoudhulp.example'],
};
