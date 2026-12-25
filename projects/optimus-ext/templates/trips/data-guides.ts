import type { Guide } from './model';

/** Ideas to take over, by people who do not exist. */
export const GUIDES: readonly Guide[] = [
  {
    id: 'tokyo-first', title: 'Tokyo for the first time, in three days', city: 'tokyo', by: 'Aiko Verbeek', picture: ['tower', 'night'],
    about: 'I lived in Yanaka for six years, and this is what I do with everybody who visits. Each day stays in one part of the city, so you walk more than you ride.',
    parts: [
      { name: 'East', text: 'The old side of the river. Begin before the shops do.', places: [{ place: 'sensoji', why: 'At seven in the morning, when the priests are the only ones there.' }, { place: 'ueno', why: 'Walk along the pond, not through the middle.' }, { place: 'yanaka', why: 'My old street. Buy a croquette at the butcher.' }, { place: 'akihabara', why: 'After dark, for the lights.' }] },
      { name: 'West', text: 'From the quietest place of the city to the loudest.', places: [{ place: 'meiji', why: 'Take the north entrance: a kilometre of forest.' }, { place: 'takeshita', why: 'Ten minutes is enough.' }, { place: 'shibuyalookout', why: 'Book the slot an hour before sunset.' }, { place: 'omoide', why: 'Find two stools, order what the neighbours have.' }] },
      { name: 'The bay', text: 'Fish for breakfast, art in the afternoon.', places: [{ place: 'tsukiji', why: 'Before nine, and hungry.' }, { place: 'hamarikyu', why: 'Tea in the middle of the pond.' }, { place: 'museumoflight', why: 'Wear shorts.' }] },
    ],
  },
  {
    id: 'kyoto-quiet', title: 'Quiet Kyoto', city: 'kyoto', by: 'Ruben Aldana', picture: ['garden', 'mist'],
    about: 'The famous temples are full between ten and four. This is how to have them to yourself, and what to do in between.',
    parts: [
      { name: 'Before breakfast', text: 'All three are open, or have no door, at seven.', places: [{ place: 'fushimi', why: 'Keep climbing after the first viewpoint.' }, { place: 'bamboo', why: 'Alone for ten minutes, if you are lucky.' }, { place: 'kiyomizu', why: 'It opens at six.' }] },
      { name: 'In between', text: 'Gardens where people sit down.', places: [{ place: 'okochi', why: 'The price keeps the crowds out, and the tea is good.' }, { place: 'nanzenji', why: 'Sit under the aqueduct.' }, { place: 'cafeKamo', why: 'Herons, egg sandwiches.' }] },
      { name: 'After dark', text: 'When the buses have left.', places: [{ place: 'yasaka', why: 'The lanterns are on all night.' }, { place: 'pontocho', why: 'Walk it twice, once in each direction.' }] },
    ],
  },
  {
    id: 'lisbon-hills', title: 'Seven hills, without a taxi', city: 'lisbon', by: 'Petra Nunes', picture: ['street', 'gold'],
    about: 'Lisbon is steep, and there is a trick to it: go up by funicular or lift, and only walk down. One long day, or two short ones.',
    parts: [{ name: 'Down, mostly', text: 'In this order you climb twice.', places: [{ place: 'graca', why: 'The highest one. Tram 28 stops around the corner.' }, { place: 'castelo', why: 'From here it goes down.' }, { place: 'santaluzia', why: 'Stop for the tiles.' }, { place: 'se', why: 'Look in, it is on the way.' }, { place: 'arco', why: 'There is a lift inside.' }, { place: 'bica', why: 'And up again, sitting down.' }, { place: 'alcantara', why: 'For the last light.' }] }],
  },
  {
    id: 'porto-two', title: 'Porto in two days', city: 'porto', by: 'Joost Amaral', picture: ['bridge', 'gold'],
    about: 'One day for each side of the river, and a glass on the other one at sunset.',
    parts: [
      { name: 'The old town', text: 'All of it on foot, with good shoes.', places: [{ place: 'saobento', why: 'Look up, then around.' }, { place: 'clerigos', why: 'Early, there is a queue later.' }, { place: 'lello', why: 'Buy the ticket online or walk past.' }, { place: 'bolsa', why: 'For the Arab hall.' }, { place: 'cais', why: 'Drink something, eat somewhere else.' }] },
      { name: 'Across the bridge', text: 'And along the sea when it is warm.', places: [{ place: 'luis', why: 'The upper deck.' }, { place: 'gaia', why: 'Every cellar has a tour.' }, { place: 'morro', why: 'Bring a bottle for the sunset.' }, { place: 'serralves', why: 'The treetop walk alone is worth it.' }] },
    ],
  },
  {
    id: 'newyork-free', title: 'New York for (almost) nothing', city: 'newyork', by: 'Dana Whitlock', picture: ['bridge', 'dusk'],
    about: 'The best things in this city do not have a ticket office.',
    parts: [{ name: 'Free, or three dollars', text: 'Enough for two days.', places: [{ place: 'ferry', why: 'Stand on the right on the way out.' }, { place: 'brooklynbridge', why: 'From Brooklyn to Manhattan, never the other way.' }, { place: 'highline', why: 'On a weekday morning.' }, { place: 'tram', why: 'The best view for the price of the subway.' }, { place: 'bryant', why: 'Films on the grass in summer.' }, { place: 'prospect', why: 'Where the people who live here go.' }] }],
  },
];
