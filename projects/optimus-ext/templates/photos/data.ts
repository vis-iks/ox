import { castOf } from './cast';
import { Dice } from './draw';
import { type Beat, BIRTHDAYS, BITS, OUTINGS, type Outing, SNOW_DAY, TRIPS, type Trip, YEARLY } from './events';
import { type Sky, sunAt } from './light';
import type { Kind, Photo, Shot } from './model';
import { SPOTS, type SpotId } from './places';
import { type SceneName, thingsOf } from './scenes';
import { addDays, dayStart, daysBetween } from './words';

/** Scenes that show people when somebody is there. */
const PEOPLED = new Set<SceneName>(['aquarium', 'baby', 'beach', 'birthday', 'canal', 'cliffs', 'fair', 'forest', 'garden', 'mountains', 'museum', 'northStreet', 'polder', 'pool', 'portrait', 'roofs', 'room', 'sailing', 'snow', 'southStreet', 'stars', 'together']);
/** Scenes in which everybody has to look into the camera. */
const FACES = new Set<SceneName>(['portrait', 'together', 'birthday', 'baby']);
/** What moves nicely, so what somebody would film. */
const FILMED = new Set<SceneName>(['beach', 'birthday', 'concert', 'dog', 'dogRun', 'ducks', 'fair', 'fireworks', 'garden', 'sailing', 'snow', 'aquarium', 'road', 'pool', 'cat', 'stars', 'portrait']);
const TALL = new Set<SceneName>(['portrait', 'plate', 'coffee', 'northStreet', 'southStreet', 'crayons', 'baby', 'flower', 'market']);
const WEATHER: readonly (readonly Sky[])[] = [
  ['grey', 'grey', 'clear', 'rain', 'fog', 'snow'], ['grey', 'fair', 'clear', 'rain', 'fog', 'snow'], ['fair', 'grey', 'clear', 'rain'], ['fair', 'clear', 'clear', 'rain', 'grey'], ['clear', 'fair', 'fair', 'clear'], ['clear', 'fair', 'clear', 'fair', 'grey'],
  ['clear', 'fair', 'clear', 'fair'], ['clear', 'fair', 'clear', 'fair', 'rain'], ['clear', 'fair', 'fair', 'grey'], ['fair', 'grey', 'clear', 'rain', 'fog'], ['grey', 'fog', 'rain', 'fair'], ['grey', 'fair', 'clear', 'fog', 'snow'],
];
const NOTES: Partial<Record<SceneName, readonly string[]>> = {
  beach: ['First swim of the year.', 'Nobody else for miles.', 'Sand in everything.'], birthday: ['All out in one go.', 'Third attempt.'], mountains: ['Worth the climb.', 'Four hours up, two hours down.'], dog: ['Pip, thinking about food.'], cat: ['Not our cat.'],
  crayons: ['This is all of us, and Pip is the brown one.', 'For grandma.'], room: ['Nobody sat still.'], plate: ['We should make this again.', 'Better than it looks.'], snow: ['He has been standing for two weeks now.'], together: ['Everybody has their eyes open, almost.'], concert: ['From the second row.'], sailing: ['Wind force five.'],
};
const START_YEARS = 7;
const two = (part: number): string => String(part).padStart(2, '0');

/** One photo of something. The dice decides the rest. */
function photo(dice: Dice, day: Date, scene: SceneName, hour: number, sky: Sky, spot: SpotId, who: readonly string[], how: { readonly partner: boolean; readonly trip: boolean }): Photo {
  const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(hour), Math.floor((hour % 1) * 60), dice.whole(0, 59));
  const year = at.getFullYear();
  const month = at.getMonth() + 1;
  const seed = dice.whole(1, 1_000_000_000);
  const screen = scene === 'screenshot';
  const kind: Kind = FILMED.has(scene) && dice.chance(0.075) ? 'video' : FILMED.has(scene) && dice.chance(0.09) ? 'moving' : 'photo';
  const better = how.trip && !how.partner && kind === 'photo' && dice.chance(0.42);
  const camera = how.partner ? 'Halden 12' : better ? 'Kestrel X4' : year < new Date().getFullYear() - 3 ? 'Aster 5' : 'Aster 8 Pro';
  const [long, short] = screen ? [2532, 1170] : kind === 'video' ? [3840, 2160] : better ? [6000, 4000] : dice.pick([[4032, 3024], [4032, 3024], [4032, 3024], [4032, 3024], [4032, 2268], [3024, 3024], [4032, 3024], ...(TALL.has(scene) || FACES.has(scene) ? [] : [[9200, 3400] as const])] as const);
  const upright = screen || scene === 'paper' || (scene !== 'whiteboard' && scene !== 'together' && long < 9000 && dice.chance(TALL.has(scene) ? 0.62 : 0.3));
  const [width, height] = upright ? [short, long] : [long, short];
  const seconds = kind === 'video' ? Math.round(dice.pick([dice.between(5, 24), dice.between(8, 60), dice.between(40, 260)])) : kind === 'moving' ? 3 : 0;
  const high = sunAt(hour, month);
  const dark = high < 0.05 || scene === 'concert';
  const things = [...thingsOf(scene), ...(scene === 'room' && month === 12 ? ['christmas tree', 'presents'] : []), ...(sky === 'snow' && scene !== 'snow' ? ['snow'] : []), ...(high > -0.06 && high < 0.15 && (sky === 'clear' || sky === 'fair') ? ['sunset'] : [])];
  const place = SPOTS[spot];
  const lens = better ? dice.pick([[23, 2], [35, 1.4], [56, 1.2], [90, 2]] as const) : dice.pick([[26, 1.8], [26, 1.8], [13, 2.2], [77, 2.8]] as const);
  const shot: Shot | undefined = screen ? undefined : { camera, lens: better ? `${lens[0]} mm f/${lens[1]}` : { 13: 'Ultra wide', 26: 'Wide', 77: 'Tele' }[lens[0] as 13 | 26 | 77]!, focal: lens[0], aperture: lens[1], speed: dark ? dice.pick([15, 30, 40, 60]) : dice.pick([125, 250, 320, 500, 1000, 1600]), iso: dark ? dice.pick([800, 1600, 2500, 3200]) : dice.pick([50, 64, 100, 125, 200]) };
  const stamp = `${year}${two(month)}${two(at.getDate())}_${two(at.getHours())}${two(at.getMinutes())}${two(at.getSeconds())}`;
  const name = screen ? `Screenshot_${stamp}.png` : better ? `DSC0${dice.whole(1000, 9999)}.JPG` : kind === 'video' ? `VID_${stamp}.mp4` : `IMG_${stamp}.jpg`;
  return {
    id: '', kind, width, height, at, name, shot, seconds, things,
    sketch: { scene, seed, year, month, hour, sky, who }, people: who,
    spot: screen ? undefined : { ...place, lat: place.lat + dice.between(-0.0035, 0.0035), lng: place.lng + dice.between(-0.005, 0.005) },
    bytes: Math.round(kind === 'video' ? seconds * dice.between(2.2e6, 6.5e6) : width * height * dice.between(0.16, 0.42) * (kind === 'moving' ? 1.6 : 1) * (screen ? 0.5 : 1)),
    about: NOTES[scene] && dice.chance(0.035) ? dice.pick(NOTES[scene]!) : '', favourite: dice.chance(FACES.has(scene) ? 0.08 : 0.035), archived: (scene === 'paper' || scene === 'whiteboard') && dice.chance(0.55), locked: false, owner: how.partner ? 'jonas' : 'me',
    sharp: dice.chance(0.012) && kind === 'photo' ? dice.between(0.04, 0.2) : dice.between(0.6, 1), print: `${seed.toString(16)}`, added: at,
  };
}

const weighted = (dice: Dice, beats: readonly Beat[]): Beat => {
  let left = dice.next() * beats.reduce((all, [, often]) => all + often, 0);
  return beats.find(([, often]) => (left -= often) < 0) ?? beats[0];
};

/** All photos of one day: a few moments, each with a few pictures, in the order of the day. */
function dayOf(dice: Dice, day: Date, outing: Pick<Outing, 'spots' | 'beats' | 'who' | 'many'>, trip = false, sky = dice.pick(WEATHER[day.getMonth()])): Photo[] {
  const all: Photo[] = [];
  const most = dice.whole(...outing.many);
  const born = (id: string): boolean => (castOf(id)?.born ?? 0) < day.getFullYear() + day.getMonth() / 12;
  while (all.length < most) {
    const [scene, , from = 9, until = 20] = weighted(dice, outing.beats);
    const group = dice.pick(outing.who).filter(born);
    const start = dice.between(from, until - 0.05);
    const partner = dice.chance(trip ? 0.2 : 0.13);
    const spot = dice.pick(outing.spots);
    const now = sky === 'snow' && day.getMonth() > 1 && day.getMonth() < 11 ? 'fair' : sky;
    const picture = (later: number): Photo => {
      const all = group.length ? group : ['marit'];
      const seen = !PEOPLED.has(scene) || (!FACES.has(scene) && dice.chance(0.45)) ? [] : scene === 'portrait' && dice.chance(0.75) ? [dice.pick(all)] : all;
      const own = scene === 'portrait' && seen.length > 1 ? 'together' : scene === 'together' && seen.length < 2 ? 'portrait' : scene;
      const young = own === 'portrait' && day.getFullYear() + day.getMonth() / 12 - (castOf(seen[0])?.born ?? 0) < 1;
      return photo(dice, day, young ? 'baby' : own, Math.min(23.95, start + later), now, spot, seen, { partner, trip });
    };
    if (dice.chance(0.075)) {
      // A burst: the same moment a few times. The best one is on top.
      const shot = picture(0);
      const first: Photo = shot.kind === 'photo' ? shot : { ...shot, kind: 'photo', seconds: 0, width: 4032, height: 3024, bytes: 3_140_000, name: shot.name.replace('VID_', 'IMG_').replace('.mp4', '.jpg') };
      const upright = first.height > first.width;
      const taken = first.width * first.height > 9e6 ? first : { ...first, width: upright ? 3024 : 4032, height: upright ? 4032 : 3024 };
      const stack = `s-${first.print}`;
      all.push(...Array.from({ length: dice.whole(3, 6) }, (_, at) => ({ ...taken, stack, favourite: at === 0 && first.favourite, about: at ? '' : first.about, sharp: 0.95 - at * 0.05, name: taken.name.replace('.', `_${at + 1}.`), at: new Date(taken.at.getTime() + at * 1000), added: taken.added, print: `${taken.print}-${at}`, bytes: taken.bytes + at * 13_713, sketch: { ...taken.sketch!, later: at * 0.85 } })));
    } else for (let at = 0, many = dice.pick([1, 1, 2, 2, 3, 4]); at < many; at++) all.push(picture(at * dice.between(0.01, 0.12)));
  }
  return all;
}

/** When a journey began: the last time but so many that its day came by, and it was over again. */
export function startOf(trip: Trip, today: Date): Date {
  const start = new Date(today.getFullYear(), trip.month - 1, trip.day);
  if (addDays(start, trip.days.length) > today) start.setFullYear(start.getFullYear() - 1);
  start.setFullYear(start.getFullYear() - trip.ago);
  return start;
}

/** Seven years of photos up to today. Every day has its own dice, so a day looks the same tomorrow. */
export function makePhotos(now = new Date()): readonly Photo[] {
  const today = dayStart(now);
  const all: Photo[] = [];
  const journeys = new Map<number, { readonly trip: Trip; readonly at: number }>();
  for (const trip of TRIPS) trip.days.forEach((_, at) => journeys.set(addDays(startOf(trip, today), at).getTime(), { trip, at }));
  for (let day = new Date(today.getFullYear() - START_YEARS, 0, 1); day <= today; day = addDays(day, 1)) {
    const dice = new Dice(day.getFullYear() * 10_000 + (day.getMonth() + 1) * 100 + day.getDate());
    const [month, date, weekend] = [day.getMonth() + 1, day.getDate(), day.getDay() % 6 === 0];
    const near = daysBetween(day, today) < 24;
    const journey = journeys.get(day.getTime());
    if (journey) {
      const { trip, at } = journey;
      all.push(...dayOf(dice, day, { ...trip.days[at], who: trip.who, many: trip.many }, true));
      continue;
    }
    const party = [...YEARLY, ...BIRTHDAYS].find((own) => own.month === month && own.day === date);
    if (party) all.push(...dayOf(dice, day, party.outing));
    else if ((month <= 2 || month === 12) && dice.chance(0.05)) all.push(...dayOf(dice, day, SNOW_DAY, false, 'snow'));
    else if (dice.chance(weekend ? (near ? 0.95 : 0.3) : near ? 0.3 : 0.025)) {
      const open = OUTINGS.filter(({ months }) => !months || months.includes(month));
      let left = dice.next() * open.reduce((sum, { often }) => sum + often, 0);
      all.push(...dayOf(dice, day, open.find(({ often }) => (left -= often) < 0) ?? open[0]));
    } else if (dice.chance(near ? 0.75 : 0.15)) all.push(...dayOf(dice, day, BITS));
  }
  // Today is not over yet: nothing from later on.
  const taken = all.filter(({ at }) => at <= now).sort((a, b) => b.at.getTime() - a.at.getTime()).map((own, at) => ({ ...own, id: `p-${all.length - at}` }));
  return finish(taken, now);
}

/** What only somebody's own library has: copies, things in the bin, and a few nobody else should see. */
function finish(taken: readonly Photo[], now: Date): readonly Photo[] {
  const dice = new Dice(77);
  const mine = taken.filter(({ owner, stack, kind }) => owner === 'me' && !stack && kind === 'photo');
  const copies = Array.from({ length: 26 }, (_, at): Photo => {
    const own = mine[Math.floor((at + dice.next()) * (mine.length / 26))];
    const sent = at % 3 === 0;
    return { ...own, id: `${own.id}-copy`, favourite: false, about: '', name: sent ? `received_${own.print}.jpg` : own.name.replace('.', ' (1).'), ...(sent ? { width: Math.round(own.width / 2.5), height: Math.round(own.height / 2.5), bytes: Math.round(own.bytes / 9), shot: undefined } : {}), added: addDays(own.added, dice.whole(1, 40)) };
  });
  const binned = new Set(Array.from({ length: 14 }, () => mine[dice.whole(20, 900)].id));
  const locked = new Set(mine.filter(({ sketch }) => sketch!.scene === 'paper').slice(2, 7).concat(mine.filter(({ sketch }) => sketch!.scene === 'portrait').slice(30, 33)).map(({ id }) => id));
  return [...taken.map((own) => (locked.has(own.id) ? { ...own, locked: true, archived: false } : binned.has(own.id) ? { ...own, binned: addDays(now, -dice.whole(0, 28)) } : own)), ...copies].sort((a, b) => b.at.getTime() - a.at.getTime());
}
