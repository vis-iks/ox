import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  PLATFORM_ID,
  ViewEncapsulation,
  booleanAttribute, computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { PanoramaViewerStyle } from './panorama-viewer-style';

/** Attributes for each element, through `pt` (`{ canvas: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface PanoramaViewerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  canvas?: Record<string, unknown>;
  image?: Record<string, unknown>;
  compass?: Record<string, unknown>;
}

/**
 * The text it speaks, as a key of Optimus's `translation.aria` (set it with
 * `Optimus.setTranslation`): the hint on how to look around, after the picture's `alt`.
 */
export const PANORAMA_VIEWER_TRANSLATION_KEYS = { hint: 'oxPanoramaViewerHint' } as const;

const DEFAULT_TEXTS = {
  hint: 'Drag or use the arrow keys to look around; + and − zoom.',
};

const PANORAMA_VIEWER_INSTANCE = new InjectionToken<OxPanoramaViewer>('PANORAMA_VIEWER_INSTANCE');

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
// For every pixel: the ray it looks along (yaw, pitch, field of view), then where that ray
// meets the equirectangular image — longitude across, latitude down.
const FRAGMENT = `
precision highp float;
uniform sampler2D image;
uniform vec2 size;
uniform float yaw;
uniform float pitch;
uniform float fov;
const float PI = 3.141592653589793;
void main() {
  vec2 p = gl_FragCoord.xy / size * 2.0 - 1.0;
  p.x *= size.x / size.y;
  vec3 d = normalize(vec3(p.x, p.y, 1.0 / tan(fov / 2.0)));
  float cp = cos(pitch), sp = sin(pitch);
  d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);
  float cy = cos(yaw), sy = sin(yaw);
  d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  vec2 uv = vec2(atan(d.x, d.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / PI);
  gl_FragColor = texture2D(image, uv);
}`;

const MIN_FOV = 30;
const MAX_FOV = 100;
const DEFAULT_FOV = 75;

/**
 * A street-level picture: a 360° equirectangular panorama to look around in (drag, the arrow
 * keys, wheel or +/− to zoom), or a flat photo shown whole. Drawn with one WebGL shader — no
 * 3D library. `heading` is where the viewer starts looking (degrees from north), `azimuth` is
 * the compass direction of the image's centre, so the view can face a bearing picked on a map;
 * `headingChange` reports where the viewer looks as they turn, for a view cone on a map.
 * Where WebGL is missing, the panorama is shown flat.
 *
 * ```html
 * <ox-panorama-viewer [src]="url" alt="Main street" [heading]="90" (headingChange)="bearing = $event" />
 * ```
 *
 * Give it a height with CSS (it is at least `root.minHeight`, 12rem).
 */
@Component({
  selector: 'ox-panorama-viewer',
  imports: [Bind],
  template: `
    @if (sphere()) {
      <canvas
        #canvas
        tabindex="0"
        role="img"
        [class]="cx('canvas')"
        [pBind]="ptm('canvas')"
        [attr.aria-label]="alt() + ' — ' + texts().hint"
        [title]="texts().hint"
        (pointerdown)="onPointerDown($event)"
        (wheel)="onWheel($event)"
        (keydown)="onKey($event)"
      ></canvas>
      <span [class]="cx('compass')" [pBind]="ptm('compass')" aria-hidden="true">{{ compass() }}</span>
    } @else if (src()) {
      <img [class]="cx('image')" [pBind]="ptm('image')" [src]="src()" [alt]="alt()" />
    }
  `,
  providers: [
    PanoramaViewerStyle,
    { provide: PANORAMA_VIEWER_INSTANCE, useExisting: OxPanoramaViewer },
    { provide: PARENT_INSTANCE, useExisting: OxPanoramaViewer },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPanoramaViewer extends BaseComponent<PanoramaViewerPassThrough> {
  componentName = 'OxPanoramaViewer';
  $pcOxPanoramaViewer: OxPanoramaViewer | undefined = inject(PANORAMA_VIEWER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PanoramaViewerStyle);

  /** The image (an object URL or same-origin path); `null` while it loads. */
  readonly src = input.required<string | null>();
  /** What the picture shows; the start of the spoken label. */
  readonly alt = input.required<string>();
  /** A 360° equirectangular picture; a flat photo otherwise. */
  readonly panorama = input(true, { transform: booleanAttribute });
  /** Compass direction of the image's centre, degrees. */
  readonly azimuth = input(0);
  /** Where to start looking, degrees from north; the image's centre when `null`. */
  readonly heading = input<number | null>(null);
  /** Where the viewer looks (degrees from north) as they turn. */
  readonly headingChange = output<number>();

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private frame = 0;
  private readonly webgl = signal(true);

  /** Degrees: where the view points (from north), up/down, and how wide it sees. */
  protected readonly look = signal({ heading: 0, pitch: 0, fov: DEFAULT_FOV });
  /** True while it draws a 360° view; false for a flat photo or where WebGL is missing. */
  readonly sphere = computed(() => this.panorama() && this.webgl());
  protected readonly compass = computed(() => {
    const heading = Math.round(((this.look().heading % 360) + 360) % 360);
    const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return `${points[Math.round(heading / 45) % 8]} ${heading}°`;
  });

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    // The canvas exists only for a panorama: set WebGL up whenever a new one appears.
    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      if (canvas && this.browser) untracked(() => this.setUp(canvas));
    });
    destroyRef.onDestroy(() => {
      if (!this.browser) return;
      cancelAnimationFrame(this.frame);
      this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    });
    // A new picture (or a new starting bearing) turns the view to it.
    effect(() => {
      const heading = this.heading() ?? this.azimuth();
      this.src();
      untracked(() => this.look.set({ heading, pitch: 0, fov: DEFAULT_FOV }));
    });
    effect(() => {
      const src = this.src();
      if (src && this.sphere() && this.browser) untracked(() => this.load(src));
    });
    effect(() => {
      this.look();
      if (this.browser) untracked(() => this.draw());
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private setUp(canvas: HTMLCanvasElement): void {
    if (this.gl?.canvas === canvas) return;
    this.texture = null;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: false });
    if (!gl) {
      this.webgl.set(false);
      return;
    }
    const shader = (type: number, source: string): WebGLShader => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.webgl.set(false);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    this.gl = gl;
    this.program = program;
    const src = this.src();
    if (src) this.load(src);
  }

  private load(src: string): void {
    const gl = this.gl;
    if (!gl) return;
    const image = new Image();
    image.onload = () => {
      if (this.src() !== src) return;
      // Larger than the GPU takes: scaled down first.
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      let source: TexImageSource = image;
      if (image.naturalWidth > max) {
        const scaled = document.createElement('canvas');
        scaled.width = max;
        scaled.height = Math.round((image.naturalHeight * max) / image.naturalWidth);
        scaled.getContext('2d')?.drawImage(image, 0, 0, scaled.width, scaled.height);
        source = scaled;
      }
      this.texture ??= gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      this.draw();
    };
    image.src = src;
  }

  private draw(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      const gl = this.gl;
      const canvas = this.canvas()?.nativeElement;
      if (!gl || !canvas || !this.program || !this.texture) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      const look = this.look();
      const rad = Math.PI / 180;
      gl.uniform2f(gl.getUniformLocation(this.program, 'size'), width, height);
      gl.uniform1f(gl.getUniformLocation(this.program, 'yaw'), (look.heading - this.azimuth()) * rad);
      gl.uniform1f(gl.getUniformLocation(this.program, 'pitch'), look.pitch * rad);
      gl.uniform1f(gl.getUniformLocation(this.program, 'fov'), look.fov * rad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  private turn(dHeading: number, dPitch: number, dFov = 0): void {
    this.look.update((look) => ({
      heading: (((look.heading + dHeading) % 360) + 360) % 360,
      pitch: Math.max(-85, Math.min(85, look.pitch + dPitch)),
      fov: Math.max(MIN_FOV, Math.min(MAX_FOV, look.fov + dFov)),
    }));
    this.headingChange.emit(this.look().heading);
  }

  protected onPointerDown(event: PointerEvent): void {
    const canvas = event.currentTarget as HTMLCanvasElement;
    canvas.setPointerCapture(event.pointerId);
    let x = event.clientX;
    let y = event.clientY;
    const move = (next: PointerEvent): void => {
      // A drag across the canvas turns about one field of view.
      const perPx = this.look().fov / canvas.clientWidth;
      this.turn(-(next.clientX - x) * perPx, (next.clientY - y) * perPx);
      x = next.clientX;
      y = next.clientY;
    };
    const up = (): void => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.turn(0, 0, Math.sign(event.deltaY) * 5);
  }

  protected onKey(event: KeyboardEvent): void {
    const step = event.shiftKey ? 30 : 10;
    const keys: Readonly<Record<string, readonly [number, number, number]>> = {
      ArrowLeft: [-step, 0, 0],
      ArrowRight: [step, 0, 0],
      ArrowUp: [0, step / 2, 0],
      ArrowDown: [0, -step / 2, 0],
      '+': [0, 0, -5],
      '=': [0, 0, -5],
      '-': [0, 0, 5],
    };
    const change = keys[event.key];
    if (!change) return;
    event.preventDefault();
    event.stopPropagation();
    this.turn(...change);
  }

  /** The text from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { hint: aria[PANORAMA_VIEWER_TRANSLATION_KEYS.hint] ?? DEFAULT_TEXTS.hint };
  }
}
