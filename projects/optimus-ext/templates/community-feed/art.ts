/** Drawn pictures, so the page needs none from the internet. */
const drawn = (body: string, width = 800, height = 450): string => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`)}`;
/** The same "random" numbers every time. */
const pick = (seed: number, i: number, max: number): number => (Math.abs(Math.sin(seed * 12.9 + i * 78.2)) * 43758.5) % max;
const times = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join('');

export const hills = (hue: number): string =>
  drawn(`<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="hsl(${hue} 70% 72%)"/><stop offset="1" stop-color="hsl(${hue + 40} 80% 88%)"/></linearGradient></defs><rect width="800" height="450" fill="url(#s)"/><circle cx="590" cy="150" r="46" fill="hsl(${hue + 50} 90% 94%)"/><path d="M0 300 170 170 320 290 470 200 800 330V450H0Z" fill="hsl(${hue + 10} 35% 52%)"/><path d="M0 370Q200 290 420 350T800 340V450H0Z" fill="hsl(${hue + 20} 38% 34%)"/>`);

export const plant = (hue: number, leaves = 7): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue + 200} 28% 88%)"/><rect y="350" width="800" height="100" fill="hsl(${hue + 200} 20% 78%)"/>${times(leaves, (i) => {
    const turn = -72 + (144 / (leaves - 1)) * i;
    return `<g transform="translate(400 290) rotate(${turn})"><path d="M0 0Q-46 -110 0 -${190 + pick(hue, i, 50)}Q46 -110 0 0Z" fill="hsl(${hue + 100 + pick(hue, i, 24)} 38% ${34 + pick(hue, i + 3, 16)}%)"/><path d="M0 0V-170" stroke="hsl(${hue + 100} 35% 62%)" stroke-width="3"/></g>`;
  })}<path d="M315 280H485L464 390H336Z" fill="hsl(${hue + 10} 55% 58%)"/><path d="M305 270H495V298H305Z" fill="hsl(${hue + 10} 55% 50%)"/>`);

export const chart = (hue: number): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue + 160} 38% 78%)"/>${times(5, (i) => `<path d="M${90 + i * 26} ${230 - i * 14}C${150 + i * 20} ${60 + i * 26} ${430 - i * 20} ${20 + i * 34} ${560 - i * 26} ${130 + i * 14}S${640 - i * 36} ${380 - i * 24} ${430 - i * 10} ${390 - i * 26}S${60 + i * 34} ${390 - i * 28} ${90 + i * 26} ${230 - i * 14}Z" fill="hsl(${hue + i * 5} ${40 + i * 4}% ${86 - i * 9}%)" stroke="hsl(${hue} 30% 42%)" stroke-opacity=".35"/>`)}<path d="M0 90H800M0 210H800M0 330H800M160 0V450M360 0V450M560 0V450" stroke="hsl(${hue + 160} 30% 40%)" stroke-opacity=".22"/><path d="M600 340l70 0M600 334v12M670 334v12" stroke="hsl(${hue + 160} 35% 26%)" stroke-width="3"/>`);

export const night = (seed: number): string =>
  drawn(`<defs><linearGradient id="n" x2="0" y2="1"><stop stop-color="hsl(${228 + seed} 48% 12%)"/><stop offset="1" stop-color="hsl(${258 + seed} 42% 30%)"/></linearGradient></defs><rect width="800" height="450" fill="url(#n)"/><path d="M-40 380Q260 210 840 30V130Q320 280 -40 460Z" fill="hsl(${270 + seed} 60% 72%)" opacity=".13"/>${times(110, (i) => `<circle cx="${pick(seed, i, 800).toFixed()}" cy="${pick(seed + 3, i, 370).toFixed()}" r="${(0.6 + pick(seed, i + 9, 1.8)).toFixed(1)}" fill="hsl(${pick(seed, i, 60) + 200} 80% 90%)" opacity="${(0.4 + pick(seed, i, 0.6)).toFixed(2)}"/>`)}<path d="M0 400L90 372 180 392 300 352 420 388 560 360 690 392 800 366V450H0Z" fill="hsl(${235 + seed} 45% 8%)"/>`);

export const bird = (hue: number): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue + 190} 34% 84%)"/><path d="M0 340Q260 320 800 352" stroke="hsl(28 28% 38%)" stroke-width="16" fill="none"/><path d="M300 250C280 170 350 110 430 120 480 126 505 160 505 195 520 262 455 332 385 328 340 326 308 300 300 250Z" fill="hsl(${hue} 62% 52%)"/><path d="M340 212C330 262 372 306 440 300 410 262 402 226 340 212Z" fill="hsl(${hue - 14} 55% 36%)"/><path d="M312 268L170 330 330 306Z" fill="hsl(${hue - 14} 50% 32%)"/><circle cx="454" cy="164" r="9" fill="#1c1917"/><circle cx="457" cy="161" r="3" fill="#fff"/><path d="M500 172L552 186 502 198Z" fill="hsl(38 85% 50%)"/><path d="M382 326V344M410 326V346" stroke="hsl(28 40% 30%)" stroke-width="6"/>`);

export const train = (hue: number): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue + 180} 45% 86%)"/><path d="M0 260Q200 190 420 240T800 220V450H0Z" fill="hsl(${hue + 100} 26% 62%)"/><rect y="352" width="800" height="98" fill="hsl(${hue + 100} 16% 42%)"/><path d="M0 356H800" stroke="hsl(30 10% 26%)" stroke-width="7"/><path d="M60 190H610C690 190 730 270 740 330H60Z" fill="hsl(${hue} 66% 48%)"/><path d="M60 290H732L740 330H60Z" fill="hsl(${hue} 50% 30%)"/>${times(5, (i) => `<rect x="${92 + i * 100}" y="214" width="72" height="46" rx="7" fill="hsl(${hue + 180} 40% 92%)"/>`)}<path d="M610 214H634Q676 220 692 262H610Z" fill="hsl(${hue + 180} 40% 92%)"/>${times(6, (i) => `<circle cx="${116 + i * 108}" cy="340" r="17" fill="hsl(30 8% 20%)"/>`)}`);

export const letter = (sign: string, hue: number): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue} 60% 92%)"/><path d="M0 118H800M0 330H800" stroke="hsl(${hue} 40% 70%)" stroke-dasharray="8 8"/><text x="400" y="330" text-anchor="middle" font-family="Georgia, serif" font-size="300" fill="hsl(${hue} 60% 28%)">${sign}</text>`);

export const dish = (hue: number): string =>
  drawn(`<rect width="800" height="450" fill="hsl(${hue + 20} 32% 78%)"/><circle cx="400" cy="230" r="178" fill="hsl(${hue + 200} 20% 96%)"/><circle cx="400" cy="230" r="142" fill="hsl(${hue + 200} 18% 90%)"/><circle cx="400" cy="230" r="122" fill="hsl(${hue} 72% 54%)"/>${times(16, (i) => `<circle cx="${(400 + Math.cos(i * 2.4) * (18 + i * 5.4)).toFixed()}" cy="${(230 + Math.sin(i * 2.4) * (18 + i * 5.4)).toFixed()}" r="${(8 + pick(hue, i, 10)).toFixed()}" fill="hsl(${i % 3 ? hue + 84 : hue - 22} 58% ${(40 + pick(hue, i, 22)).toFixed()}%)"/>`)}`);
