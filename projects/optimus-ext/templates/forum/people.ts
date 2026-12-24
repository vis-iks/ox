/** Somebody on the forum. */
export interface Person {
  readonly name: string;
  readonly handle: string;
  readonly title?: string;
  readonly moderator?: boolean;
  readonly about: string;
  readonly place: string;
  /** Days ago. */
  readonly joined: number;
  readonly seen: number;
  readonly badges: readonly string[];
}
export interface Badge {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  readonly icon: string;
  readonly rank: 'gold' | 'silver' | 'bronze';
}

/** You. */
export const ME = 'Sam Visser';

const person = (name: string, handle: string, joined: number, place: string, about: string, badges: readonly string[], more: Partial<Person> = {}): Person => ({ name, handle, joined, place, about, badges: [...badges, 'first-like', ...(joined > 500 ? ['quoter'] : [])], seen: joined % 9, ...more });
export const PEOPLE: readonly Person[] = [
  person(ME, 'sam', 640, 'Haarlem', 'Bakes on Saturday, eats until Tuesday.', ['first-loaf', 'regular', 'helper'], { moderator: true, title: 'Moderator', seen: 0 }),
  person('Ada Vermeer', 'ada', 1480, 'Utrecht', 'Runs the forum and the oven at the mill.', ['founder', 'regular', 'helper', 'miller'], { moderator: true, title: 'Miller', seen: 0 }),
  person('Bo Janssen', 'bo', 410, 'Zwolle', 'New oven, old recipes.', ['first-loaf', 'regular'], { seen: 0 }),
  person('Mei Tanaka', 'mei', 1120, 'Rotterdam', 'Rye, and only rye.', ['regular', 'helper', 'rye'], { title: 'Rye person', seen: 0 }),
  person('Cleo de Wit', 'cleo', 730, 'Ghent', 'Bakes for six, writes recipes for one.', ['regular', 'first-loaf'], { seen: 1 }),
  person('Jonas Berg', 'jonas', 95, 'Oslo', 'Started with a bread machine. No shame.', ['first-loaf']),
  person('Priya Nair', 'priya', 260, 'Leiden', 'Flatbreads, mostly before breakfast.', ['first-loaf', 'helper'], { seen: 0 }),
  person('Tomás Reyes', 'tomas', 520, 'Seville', 'Professional baker, amateur photographer.', ['regular', 'helper', 'miller'], { title: 'Baker', seen: 1 }),
  person('Wouter van der Heijden-Maas', 'wouter', 300, 'Den Bosch', 'Collects old scales.', ['first-loaf']),
  person('Ines Costa', 'ines', 44, 'Porto', 'Day 44 of a starter called Gerda.', ['first-loaf'], { seen: 2 }),
  person('Noor Haddad', 'noor', 880, 'Amsterdam', 'Sweet things with butter in them.', ['regular'], { seen: 3 }),
  person('Ravi Patel', 'ravi', 12, 'Eindhoven', 'Just got a cast iron pan.', []),
  person('Lena Fischer', 'lena', 610, 'Cologne', 'Pretzels. The right way round.', ['regular', 'first-loaf'], { seen: 0 }),
  person('Emil Novak', 'emil', 205, 'Brno', 'Measures everything twice.', ['first-loaf', 'helper'], { seen: 5 }),
];
export const personOf = (name: string): Person => PEOPLE.find((own) => own.name === name) ?? person(name, name.toLowerCase().split(' ')[0], 1, '', '', []);

export const BADGES: readonly Badge[] = [
  { id: 'founder', name: 'Founder', text: 'Was here in the first week', icon: 'pi pi-flag', rank: 'gold' },
  { id: 'miller', name: 'Miller', text: '25 answers that solved a question', icon: 'pi pi-trophy', rank: 'gold' },
  { id: 'helper', name: 'Helper', text: '5 answers that solved a question', icon: 'pi pi-check-circle', rank: 'silver' },
  { id: 'regular', name: 'Regular', text: 'Here 50 days out of 100', icon: 'pi pi-calendar', rank: 'silver' },
  { id: 'rye', name: 'Rye week', text: 'Posted a rye loaf seven days in a row', icon: 'pi pi-star', rank: 'silver' },
  { id: 'first-loaf', name: 'First loaf', text: 'Showed a first loaf', icon: 'pi pi-image', rank: 'bronze' },
  { id: 'first-like', name: 'First like', text: 'Liked a post', icon: 'pi pi-heart', rank: 'bronze' },
  { id: 'quoter', name: 'Quoted', text: 'Quoted somebody in a reply', icon: 'pi pi-comment', rank: 'bronze' },
];
