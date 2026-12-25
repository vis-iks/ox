import { type CanvasFile, writeCanvas } from './canvas-file';
import { type Draft, draft } from './draft';

const REFIT: CanvasFile = {
  nodes: [
    { id: 'g-wood', type: 'group', x: -40, y: -60, width: 700, height: 660, label: 'Wood', color: '4' },
    { id: 'g-paint', type: 'group', x: 720, y: -60, width: 400, height: 660, label: 'Iron and paint', color: '2' },
    { id: 'boat', type: 'file', file: 'Drawings/Lines of Zwaluw.svg', x: 1180, y: -60, width: 460, height: 230 },
    { id: 'dry', type: 'text', x: 0, y: 0, width: 280, height: 130, text: '**Larch at 16 %**\n\nIt says 17 now. Turn the planks every third day.', color: '4' },
    { id: 'frames', type: 'file', file: 'Shed/Steaming frames.md', x: 0, y: 200, width: 300, height: 360 },
    { id: 'scarf', type: 'file', file: 'Shed/Scarf joint.md', x: 360, y: 0, width: 280, height: 260 },
    { id: 'rivet', type: 'text', x: 360, y: 330, width: 280, height: 150, text: '**Garboards in**\n\n140 rivets a side, with [[Farid]] on the dolly. A week for each side.' },
    { id: 'keel', type: 'text', x: 760, y: 0, width: 320, height: 150, text: '**Keel**\n\n- [ ] Scrape, wet\n- [ ] [[Red lead]], first coat within the hour\n- [ ] Second coat', color: '1' },
    { id: 'paint', type: 'text', x: 760, y: 330, width: 320, height: 150, text: '**Paint**\n\nThree coats of [[Linseed oil paint]]. Nobody saws, nobody grinds.' },
    { id: 'launch', type: 'file', file: 'Boats/Launch day.md', x: 1200, y: 250, width: 420, height: 330, color: '5' },
  ],
  edges: [
    { id: 'e1', fromNode: 'dry', fromSide: 'right', toNode: 'scarf', toSide: 'left' },
    { id: 'e2', fromNode: 'scarf', fromSide: 'bottom', toNode: 'rivet', toSide: 'top' },
    { id: 'e3', fromNode: 'frames', fromSide: 'right', toNode: 'rivet', toSide: 'left', label: 'first' },
    { id: 'e4', fromNode: 'rivet', fromSide: 'right', toNode: 'paint', toSide: 'left' },
    { id: 'e5', fromNode: 'keel', fromSide: 'bottom', toNode: 'paint', toSide: 'top', label: 'dry for two days' },
    { id: 'e6', fromNode: 'paint', fromSide: 'right', toNode: 'launch', toSide: 'left', color: '5' },
  ],
};
export const CANVASES: readonly Draft[] = [draft('Boats/Refit plan.canvas', 86, 5, writeCanvas(REFIT), 'canvas')];
