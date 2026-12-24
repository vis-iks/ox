/** Drawn scenes, so the example needs no photos. Your places bring their own pictures. */
export type Scene = 'street' | 'park' | 'cup' | 'plate' | 'hall' | 'room' | 'shelf' | 'bar';

const wrap = (inside: string): string => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice">${inside}</svg>`)}`;
const c = (hue: number, saturation: number, light: number): string => `hsl(${((hue % 360) + 360) % 360} ${saturation}% ${light}%)`;
const many = (count: number, draw: (index: number) => string): string => Array.from({ length: count }, (_, index) => draw(index)).join('');

const DRAW: Readonly<Record<Scene, (hue: number) => string>> = {
  street: (h) =>
    `<rect width="640" height="400" fill="${c(h + 180, 50, 84)}"/>${many(5, (i) => {
      const [x, top, width] = [20 + i * 122, 90 + ((i * 47 + h) % 60), 104];
      return `<path d="M${x} 360V${top}l${width / 2}-44 ${width / 2} 44v${360 - top}Z" fill="${c(h + i * 9, 40, 46 + (i % 3) * 5)}"/>${many(6, (w) => `<rect x="${x + 18 + (w % 2) * 42}" y="${top + 28 + Math.floor(w / 2) * 58}" width="24" height="36" rx="2" fill="${c(48, 80, 88)}"/>`)}`;
    })}<rect y="352" width="640" height="48" fill="${c(h + 190, 26, 50)}"/>`,
  park: (h) =>
    `<rect width="640" height="400" fill="${c(200, 60, 86)}"/><path d="M0 270q160-70 320-14t320-24v170H0Z" fill="${c(105 + (h % 30), 36, 60)}"/>${many(5, (i) => `<rect x="${72 + i * 124}" y="${196 + (i % 2) * 24}" width="16" height="84" fill="${c(25, 34, 38)}"/><circle cx="${80 + i * 124}" cy="${170 + (i % 2) * 24}" r="${50 + ((i * 13 + h) % 20)}" fill="${c(118 + i * 6, 34, 42)}"/>`)}<path d="M0 352q220-44 400-8t240-12v68H0Z" fill="${c(205, 46, 66)}"/>`,
  cup: (h) =>
    `<rect width="640" height="400" fill="${c(h, 30, 78)}"/><rect y="250" width="640" height="150" fill="${c(h + 6, 32, 46)}"/><ellipse cx="300" cy="306" rx="190" ry="30" fill="${c(h, 20, 92)}"/><path d="M190 150h220v70a90 74 0 0 1-90 74h-40a90 74 0 0 1-90-74Z" fill="${c(h + 180, 26, 95)}"/><path d="M410 170h26a34 34 0 0 1 0 72h-30" fill="none" stroke="${c(h + 180, 26, 95)}" stroke-width="16"/><ellipse cx="300" cy="152" rx="106" ry="18" fill="${c(24, 48, 28)}"/><path d="M270 110q-18-26 0-50M320 110q-18-26 0-50" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="8" stroke-linecap="round"/>`,
  plate: (h) =>
    `<rect width="640" height="400" fill="${c(h, 26, 40)}"/><circle cx="320" cy="200" r="150" fill="${c(h, 20, 95)}"/><circle cx="320" cy="200" r="108" fill="${c(h, 18, 88)}"/><path d="M250 214q34-66 96-42t52 66-92 34-56-58Z" fill="${c(h + 10, 62, 52)}"/><circle cx="292" cy="178" r="18" fill="${c(112, 42, 46)}"/><circle cx="362" cy="226" r="14" fill="${c(52, 82, 60)}"/><circle cx="330" cy="164" r="10" fill="${c(8, 66, 54)}"/><rect x="112" y="92" width="12" height="216" rx="6" fill="${c(h, 8, 82)}"/><rect x="516" y="92" width="14" height="216" rx="7" fill="${c(h, 8, 82)}"/>`,
  hall: (h) =>
    `<rect width="640" height="400" fill="${c(h, 18, 88)}"/><path d="M0 330h640v70H0Z" fill="${c(h + 20, 26, 56)}"/>${many(4, (i) => `<rect x="${36 + i * 152}" y="${96 + (i % 2) * 20}" width="112" height="${150 - (i % 2) * 30}" fill="${c(h + 30, 34, 34)}"/><rect x="${46 + i * 152}" y="${106 + (i % 2) * 20}" width="92" height="${130 - (i % 2) * 30}" fill="${c(h + i * 70, 44, 58)}"/>`)}<path d="M0 40h640" stroke="${c(h, 14, 72)}" stroke-width="10"/><rect x="250" y="326" width="140" height="18" rx="4" fill="${c(h + 20, 30, 34)}"/>`,
  room: (h) =>
    `<rect width="640" height="400" fill="${c(h, 24, 86)}"/><rect y="300" width="640" height="100" fill="${c(28, 32, 58)}"/><rect x="70" y="60" width="150" height="150" fill="${c(202, 52, 80)}"/><path d="M145 60v150M70 135h150" stroke="#fff" stroke-width="8"/><rect x="260" y="150" width="320" height="110" rx="12" fill="${c(h + 20, 26, 48)}"/><rect x="250" y="220" width="340" height="110" rx="10" fill="${c(h, 14, 96)}"/><rect x="280" y="196" width="110" height="44" rx="12" fill="#fff"/><rect x="430" y="196" width="110" height="44" rx="12" fill="#fff"/><rect x="250" y="272" width="340" height="58" rx="8" fill="${c(h + 180, 30, 56)}"/>`,
  shelf: (h) =>
    `<rect width="640" height="400" fill="${c(h, 22, 90)}"/>${many(3, (row) => `<rect x="30" y="${120 + row * 112}" width="580" height="10" fill="${c(28, 34, 42)}"/>${many(11, (i) => `<rect x="${44 + i * 51}" y="${120 + row * 112 - 40 - ((i * 17 + row * 29 + h) % 34)}" width="36" height="${40 + ((i * 17 + row * 29 + h) % 34)}" rx="4" fill="${c(h + i * 33 + row * 60, 44, 56)}"/>`)}`)}`,
  bar: (h) =>
    `<rect width="640" height="400" fill="${c(h, 34, 20)}"/>${many(4, (i) => `<path d="M${110 + i * 140} 0v70" stroke="${c(h, 10, 60)}" stroke-width="4"/><circle cx="${110 + i * 140}" cy="90" r="26" fill="${c(44, 92, 68)}"/>`)}<rect y="270" width="640" height="130" fill="${c(22, 42, 32)}"/><rect y="258" width="640" height="18" fill="${c(28, 44, 48)}"/>${many(9, (i) => `<rect x="${60 + i * 60}" y="${176 + ((i * 11) % 20)}" width="20" height="${82 - ((i * 11) % 20)}" rx="5" fill="${c(h + i * 40, 46, 56)}"/>`)}`,
};

export const drawScene = (scene: Scene, hue: number): string => wrap(DRAW[scene](hue));
