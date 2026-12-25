/** One axis of a chart, from a value to its place and back. */
export interface Axis {
  readonly max: number;
  width: number;
  ticks: { value: number }[];
  getPixelForValue(value: number): number;
  getValueForPixel(pixel: number): number | undefined;
}
/** The part of a chart.js chart that is used here; `p-chart` hands it over without a type. */
export interface Drawing {
  readonly ctx: CanvasRenderingContext2D;
  readonly chartArea: { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number; readonly width: number; readonly height: number };
  readonly scales: Readonly<Record<string, Axis>>;
  data: object;
  options: object;
  update(mode: 'none'): void;
  draw(): void;
}

/** What is drawn over a chart: limits, things that happened, the line at the pointer and the part you select. */
export interface Over {
  readonly limits: readonly { readonly from: number; readonly until: number | null; readonly colour: string; readonly fill: string }[];
  readonly limitStyle: 'off' | 'line' | 'area';
  readonly marks: readonly { readonly at: number; readonly until?: number; readonly colour: string; readonly fill: string }[];
  readonly at: number | null;
  readonly dots: readonly { readonly value: number; readonly colour: string }[];
  readonly select: { readonly from: number; readonly to: number } | null;
  readonly ink: { readonly line: string; readonly ground: string; readonly select: string };
}

/** Under the lines: the bands. */
export function drawUnder({ ctx, chartArea: area, scales }: Drawing, { limits, limitStyle, marks }: Over): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.left, area.top, area.width, area.height);
  ctx.clip();
  if (limitStyle === 'area') {
    for (const { from, until, fill } of limits) {
      const [top, bottom] = [until === null ? area.top : scales['y'].getPixelForValue(until), scales['y'].getPixelForValue(from)];
      ctx.fillStyle = fill;
      ctx.fillRect(area.left, top, area.width, bottom - top);
    }
  }
  for (const { at, until, fill } of marks) {
    if (!until) continue;
    const [left, right] = [scales['x'].getPixelForValue(at), scales['x'].getPixelForValue(until)];
    ctx.fillStyle = fill;
    ctx.fillRect(left, area.top, Math.max(2, right - left), area.height);
  }
  ctx.restore();
}

/** Over the lines: limits as a line, marks, and the pointer. */
export function drawOver({ ctx, chartArea: area, scales }: Drawing, { limits, limitStyle, marks, at, dots, select, ink }: Over): void {
  const [x, y] = [(value: number) => scales['x'].getPixelForValue(value), (value: number) => scales['y'].getPixelForValue(value)];
  const line = (x1: number, y1: number, x2: number, y2: number, colour: string, width: number, dash: number[] = []): void => {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  ctx.save();
  if (limitStyle !== 'off') for (const { from, colour } of limits) if (y(from) >= area.top - 1 && y(from) <= area.bottom + 1) line(area.left, y(from), area.right, y(from), colour, 1.5, limitStyle === 'line' ? [6, 4] : []);
  for (const { at: moment, until, colour } of marks) {
    const left = x(moment);
    if (left >= area.left && left <= area.right) line(left, area.top, left, area.bottom, colour, 1, [3, 3]);
    // At the foot a triangle for a moment and a bar for a stretch, so it does not only depend on the colour.
    ctx.fillStyle = colour;
    if (until) ctx.fillRect(Math.max(area.left, left), area.bottom - 3, Math.max(0, Math.min(area.right, x(until)) - Math.max(area.left, left)), 3);
    else if (left >= area.left && left <= area.right) {
      ctx.beginPath();
      ctx.moveTo(left - 5, area.bottom);
      ctx.lineTo(left + 5, area.bottom);
      ctx.lineTo(left, area.bottom - 7);
      ctx.fill();
    }
  }
  if (at !== null && x(at) >= area.left - 1 && x(at) <= area.right + 1) {
    line(x(at), area.top, x(at), area.bottom, ink.line, 1);
    ctx.setLineDash([]);
    for (const { value, colour } of dots) {
      if (y(value) < area.top - 1 || y(value) > area.bottom + 1) continue;
      ctx.beginPath();
      ctx.arc(x(at), y(value), 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = colour;
      ctx.strokeStyle = ink.ground;
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    }
  }
  if (select) {
    const [left, right] = [Math.max(area.left, x(Math.min(select.from, select.to))), Math.min(area.right, x(Math.max(select.from, select.to)))];
    ctx.fillStyle = ink.select;
    ctx.fillRect(left, area.top, right - left, area.height);
    line(left, area.top, left, area.bottom, ink.line, 1);
    line(right, area.top, right, area.bottom, ink.line, 1);
  }
  ctx.restore();
}
