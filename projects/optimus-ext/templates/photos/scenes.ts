import { aquarium, cat, dog, dogRun, ducks } from './scenes-animals';
import { beach, cliffs, pool, sailing } from './scenes-coast';
import { crayons, museum, room, toys } from './scenes-home';
import { forest, garden, mountains, polder, snow } from './scenes-land';
import { drops, flower, found } from './scenes-near';
import { birthday, concert, fireworks, stars } from './scenes-night';
import { paper, screenshot, whiteboard } from './scenes-paper';
import { baby, portrait, together } from './scenes-people';
import { coffee, market, plate } from './scenes-table';
import { canal, fair, northStreet, roofs, skyline, southStreet } from './scenes-town';
import { bicycle, road, wing } from './scenes-way';
import type { Scene } from './view';

/** Everything that can be in a picture, and the words it is found by. */
export const SCENES = {
  aquarium: [aquarium, 'aquarium', 'fish'],
  baby: [baby, 'baby', 'blanket'],
  beach: [beach, 'beach', 'sea', 'sand'],
  bicycle: [bicycle, 'bicycle', 'wall'],
  birthday: [birthday, 'cake', 'candles', 'birthday'],
  canal: [canal, 'canal', 'houses', 'water'],
  cat: [cat, 'cat'],
  cliffs: [cliffs, 'cliffs', 'sea', 'rocks'],
  coffee: [coffee, 'coffee', 'cup'],
  concert: [concert, 'concert', 'stage', 'crowd'],
  crayons: [crayons, 'drawing', 'paper'],
  dog: [dog, 'dog'],
  dogRun: [dogRun, 'dog', 'running'],
  drops: [drops, 'rain', 'window'],
  ducks: [ducks, 'ducks', 'pond'],
  fair: [fair, 'fair', 'big wheel'],
  fireworks: [fireworks, 'fireworks', 'night'],
  flower: [flower, 'flower'],
  forest: [forest, 'forest', 'trees', 'path'],
  found: [found, 'leaves', 'shells'],
  garden: [garden, 'garden', 'grass', 'trees'],
  market: [market, 'market', 'fruit'],
  mountains: [mountains, 'mountains', 'hiking'],
  museum: [museum, 'museum', 'painting'],
  northStreet: [northStreet, 'street', 'houses'],
  paper: [paper, 'document', 'text'],
  plate: [plate, 'food', 'table'],
  polder: [polder, 'field', 'windmill', 'cows'],
  pool: [pool, 'swimming pool', 'water'],
  portrait: [portrait, 'portrait'],
  road: [road, 'road', 'car'],
  roofs: [roofs, 'roofs', 'view'],
  room: [room, 'living room', 'sofa'],
  sailing: [sailing, 'boat', 'sailing', 'water'],
  screenshot: [screenshot, 'screenshot', 'phone'],
  skyline: [skyline, 'city', 'view'],
  snow: [snow, 'snow', 'winter'],
  southStreet: [southStreet, 'street', 'houses'],
  stars: [stars, 'stars', 'night'],
  together: [together, 'group'],
  toys: [toys, 'toys', 'blocks'],
  whiteboard: [whiteboard, 'whiteboard', 'text'],
  wing: [wing, 'plane', 'clouds'],
} as const satisfies Readonly<Record<string, readonly [Scene, ...string[]]>>;
export type SceneName = keyof typeof SCENES;
export const thingsOf = (name: SceneName): readonly string[] => SCENES[name].slice(1) as readonly string[];
