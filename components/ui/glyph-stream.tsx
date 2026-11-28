"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export interface GlyphStreamProps {
  colors?: [string, string];
  glyphColor?: string;
  characters?: string;
  fontFamily?: string;
  cellSize?: number;
  cellGap?: number;
  cellRadius?: number;
  glyphScale?: number;
  thickness?: number;
  trailLength?: number;
  smoothing?: number;
  wobble?: number;
  momentum?: number;
  viscosity?: number;
  tension?: number;
  breakup?: number;
  edgeSoftness?: number;
  sheen?: number;
  scramble?: number;
  splash?: boolean;
  splashSize?: number;
  autoplay?: boolean;
  autoplaySpeed?: number;
  idleDelay?: number;
  intro?: boolean;
  interactive?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export interface GlyphStreamHandle {
  splash: (x?: number, y?: number) => void;
  clear: () => void;
  replay: () => void;
}

type Settings = Required<Omit<GlyphStreamProps, "className" | "style" | "children">> & { reduced: boolean };

interface Controller {
  sync: () => void;
  splash: (x?: number, y?: number) => void;
  clear: () => void;
  replay: () => void;
  destroy: () => void;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

type Source = "none" | "pointer" | "ghost" | "script";

const TAU = Math.PI * 2;
const SUBSTEP = 1 / 120;
const THRESHOLD = 0.35;
const LINE = 0.16155;
const STREAM_CAP = 1800;
const DROP_CAP = 600;
const BANDS = 32;
const SHEENS = 4;
const FADES = 4;
const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
const FALLBACK_HEAD: Rgb = { r: 82, g: 39, b: 255, a: 1 };
const FALLBACK_TAIL: Rgb = { r: 255, g: 159, b: 252, a: 1 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback);

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const x = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return x * x * (3 - 2 * x);
};

const easeInOut = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2;
};

const createRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const spring = new Float64Array(2);

const settle = (value: number, velocity: number, target: number, omega: number, zeta: number, dt: number) => {
  const v = velocity + (omega * omega * (target - value) - 2 * zeta * omega * velocity) * dt;
  spring[0] = value + v * dt;
  spring[1] = v;
};

let probe: CanvasRenderingContext2D | null = null;

const readColor = (value: string, fallback: Rgb): Rgb => {
  if (typeof document === "undefined" || !value) return fallback;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) return fallback;
  if (!probe) {
    const surface = document.createElement("canvas");
    surface.width = 1;
    surface.height = 1;
    probe = surface.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const data = probe.getImageData(0, 0, 1, 1).data;
  return { r: data[0], g: data[1], b: data[2], a: data[3] / 255 };
};

const toLinear = (value: number) => {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

const toGamma = (value: number) => {
  const v = clamp(value, 0, 1);
  return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255);
};

const toOklab = (color: Rgb): [number, number, number] => {
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = (lab: [number, number, number]) => {
  const l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3);
  const m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3);
  const s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2], 3);
  return {
    r: toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
};

const subscribeToMotion = (notify: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

const readMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const createStream = (root: HTMLElement, canvas: HTMLCanvasElement, settingsRef: { current: Settings }): Controller => {
  const surface = canvas.getContext("2d");
  if (!surface) {
    const idle = () => undefined;
    return { sync: idle, splash: idle, clear: idle, replay: idle, destroy: idle };
  }
  const ctx = surface;
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  const fine = view.matchMedia("(pointer: fine)");
  const random = createRandom(0x2c9277b5);
  const now = () => performance.now() / 1000;
  const S = () => settingsRef.current;

  let raf = 0;
  let last = 0;
  let destroyed = false;
  let visible = true;
  let seenOnce = false;
  let blank = true;
  let width = 1;
  let height = 1;
  let wx = 0;
  let wy = 0;
  let ww = 0;
  let wh = 0;
  let dpr = 1;
  let cell = 14;
  let cols = 0;
  let rows = 0;
  let gx = 0;
  let gy = 0;
  let field = new Float32Array(0);
  let tone = new Float32Array(0);
  let peak = new Float32Array(0);
  let owner = new Int32Array(0);
  let lastOwner = new Int32Array(0);
  let glyph = new Uint16Array(0);
  let lit = new Uint8Array(0);
  let order = new Int32Array(0);
  let bandOf = new Uint16Array(0);
  let cover = new Float32Array(0);
  const bandCount = new Int32Array(BANDS * SHEENS * FADES + 1);
  const starts = new Int32Array(BANDS * SHEENS * FADES + 1);
  let sorted = new Int32Array(0);
  let c0 = 0;
  let r0 = 0;
  let c1 = -1;
  let r1 = -1;
  let colourKey = "";
  const fills: string[] = new Array(BANDS * SHEENS * FADES).fill("rgba(0,0,0,0)");
  let atlas: HTMLCanvasElement | null = null;
  let atlasKey = "";
  let tile = 1;
  let atlasCols = 1;
  let glyphCount = 1;
  let source: Source = "none";
  let strokes = 0;
  let nextId = 1;
  let introAt = -1;
  let timer = 0;

  const sx = new Float32Array(STREAM_CAP);
  const sy = new Float32Array(STREAM_CAP);
  const svx = new Float32Array(STREAM_CAP);
  const svy = new Float32Array(STREAM_CAP);
  const sax = new Float32Array(STREAM_CAP);
  const say = new Float32Array(STREAM_CAP);
  const smass = new Float32Array(STREAM_CAP);
  const sreach = new Float32Array(STREAM_CAP);
  const sborn = new Float64Array(STREAM_CAP);
  const slife = new Float32Array(STREAM_CAP);
  const sarc = new Float32Array(STREAM_CAP);
  const sphase = new Float32Array(STREAM_CAP);
  const sstroke = new Int32Array(STREAM_CAP);
  const sid = new Int32Array(STREAM_CAP);
  let sHead = 0;
  let sCount = 0;

  const dx = new Float32Array(DROP_CAP);
  const dy = new Float32Array(DROP_CAP);
  const dvx = new Float32Array(DROP_CAP);
  const dvy = new Float32Array(DROP_CAP);
  const dmass = new Float32Array(DROP_CAP);
  const dreach = new Float32Array(DROP_CAP);
  const dborn = new Float64Array(DROP_CAP);
  const dlife = new Float32Array(DROP_CAP);
  const ddrag = new Float32Array(DROP_CAP);
  const did = new Int32Array(DROP_CAP);
  let dHead = 0;
  let dCount = 0;

  const emitter = { x: 0, y: 0, vx: 0, vy: 0, on: false, carry: 0, arc: 0, stroke: 0, phase: 0 };
  const pointer = { x: 0, y: 0, clientX: 0, clientY: 0, inside: false, seen: false, leftAt: -1e9 };
  const touch = { x: 0, y: 0, at: 0, live: false };
  const ghost = { clock: 0, phase: random() * 40, ox: 0, oy: 0, offsetAt: 0, nextSplash: 0 };
  const script = { on: false, t0: 0, duration: 1.5, ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0, ex: 0, ey: 0, finish: false };

  const streamIndex = (k: number) => (sHead - sCount + k + STREAM_CAP) % STREAM_CAP;
  const dropIndex = (k: number) => (dHead - dCount + k + DROP_CAP) % DROP_CAP;

  const followable = () => {
    const s = S();
    return s.interactive && !s.disabled && !s.reduced && fine.matches;
  };

  const radiusFor = () => cell * 3 * clamp(finite(S().thickness, 0.7), 0.2, 3);

  const spacing = () => Math.max(2, cell * 0.42);

  const lifeFor = () => clamp(finite(S().trailLength, 0.85), 0.1, 6) * 1.35;

  const layout = () => {
    const rect = root.getBoundingClientRect();
    const nextWidth = Math.max(1, rect.width);
    const nextHeight = Math.max(1, rect.height);
    const nextCell = Math.round(clamp(finite(S().cellSize, 14), 6, 64));
    const nextW = Math.max(1, Math.ceil(Math.min(nextWidth, Math.max(1, view.innerWidth))));
    const nextH = Math.max(1, Math.ceil(Math.min(nextHeight, Math.max(1, view.innerHeight))));
    const nextX = Math.floor(clamp(-rect.left, 0, Math.max(0, nextWidth - nextW)));
    const nextY = Math.floor(clamp(-rect.top, 0, Math.max(0, nextHeight - nextH)));
    const nextDpr = clamp(view.devicePixelRatio || 1, 1, 2);
    const regrid = nextCell !== cell || Math.abs(nextWidth - width) > 0.5 || Math.abs(nextHeight - height) > 0.5 || !cols;
    const resized = nextW !== ww || nextH !== wh || nextDpr !== dpr;
    const moved = nextX !== wx || nextY !== wy;
    width = nextWidth;
    height = nextHeight;
    ww = nextW;
    wh = nextH;
    wx = nextX;
    wy = nextY;
    if (nextDpr !== dpr) atlasKey = "";
    dpr = nextDpr;
    if (regrid) {
      if (nextCell !== cell) atlasKey = "";
      cell = nextCell;
      cols = Math.ceil(width / cell) + 1;
      rows = Math.ceil(height / cell) + 1;
      gx = Math.floor((width - cols * cell) / 2);
      gy = Math.floor((height - rows * cell) / 2);
      const total = cols * rows;
      field = new Float32Array(total);
      tone = new Float32Array(total);
      peak = new Float32Array(total);
      owner = new Int32Array(total);
      lastOwner = new Int32Array(total);
      glyph = new Uint16Array(total);
      lit = new Uint8Array(total);
      c0 = 0;
      r0 = 0;
      c1 = -1;
      r1 = -1;
    }
    if (resized) {
      canvas.width = Math.max(1, Math.round(ww * dpr));
      canvas.height = Math.max(1, Math.round(wh * dpr));
      canvas.style.width = `${ww}px`;
      canvas.style.height = `${wh}px`;
      blank = true;
    }
    if (resized || moved) canvas.style.transform = `translate3d(${wx}px, ${wy}px, 0)`;
    return regrid || resized || moved;
  };

  const colours = () => {
    const s = S();
    let computed = "";
    const pick = (value: string | undefined) => {
      const trimmed = (value ?? "").trim();
      if (trimmed && trimmed.toLowerCase() !== "currentcolor") return trimmed;
      if (!computed) computed = view.getComputedStyle(root).color;
      return computed;
    };
    const pair = Array.isArray(s.colors) ? s.colors : [];
    const head = pick(pair[0]);
    const tail = pick(pair[1] ?? pair[0]);
    const glyphValue = pick(s.glyphColor);
    const amount = clamp(finite(s.sheen, 0.45), 0, 1);
    const key = `${head}|${tail}|${amount}`;
    if (key !== colourKey) {
      colourKey = key;
      const a = readColor(head, FALLBACK_HEAD);
      const b = readColor(tail, FALLBACK_TAIL);
      const la = toOklab(a);
      const lb = toOklab(b);
      for (let band = 0; band < BANDS; band++) {
        const t = band / (BANDS - 1);
        const alpha = a.a + (b.a - a.a) * t;
        for (let level = 0; level < SHEENS; level++) {
          const lift = (level / (SHEENS - 1)) * amount;
          const lab: [number, number, number] = [
            la[0] + (lb[0] - la[0]) * t,
            la[1] + (lb[1] - la[1]) * t,
            la[2] + (lb[2] - la[2]) * t,
          ];
          lab[0] += (1 - lab[0]) * lift * 0.55;
          lab[1] *= 1 - lift * 0.35;
          lab[2] *= 1 - lift * 0.35;
          const rgb = fromOklab(lab);
          for (let fade = 0; fade < FADES; fade++) {
            const opacity = alpha * ((fade + 1) / FADES);
            fills[(band * SHEENS + level) * FADES + fade] = `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity.toFixed(3)})`;
          }
        }
      }
    }
    const characters = Array.from(s.characters || CHARACTERS).filter((character) => character.trim().length > 0);
    const list = characters.length ? characters : Array.from(CHARACTERS);
    const scale = clamp(finite(s.glyphScale, 0.62), 0, 1);
    const family = s.fontFamily?.trim() || MONO;
    const glyphKey = `${list.join("")}|${cell}|${dpr}|${scale}|${family}|${glyphValue}`;
    if (glyphKey === atlasKey) return;
    atlasKey = glyphKey;
    glyphCount = list.length;
    tile = Math.max(4, Math.ceil(cell * dpr));
    atlasCols = Math.min(16, list.length);
    const atlasRows = Math.ceil(list.length / atlasCols);
    const sheet = atlas ?? doc.createElement("canvas");
    sheet.width = atlasCols * tile;
    sheet.height = atlasRows * tile;
    const pen = sheet.getContext("2d");
    atlas = sheet;
    if (!pen) return;
    pen.clearRect(0, 0, sheet.width, sheet.height);
    if (scale <= 0) return;
    const ink = readColor(glyphValue, { r: 255, g: 255, b: 255, a: 1 });
    pen.fillStyle = `rgba(${ink.r},${ink.g},${ink.b},${ink.a})`;
    pen.font = `500 ${Math.max(1, cell * scale * dpr)}px ${family}`;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    list.forEach((character, index) => {
      const metrics = pen.measureText(character);
      const ascent = metrics.actualBoundingBoxAscent || cell * scale * dpr * 0.72;
      const descent = metrics.actualBoundingBoxDescent || 0;
      const x = ((index % atlasCols) + 0.5) * tile;
      const y = Math.floor(index / atlasCols) * tile + tile / 2 + (ascent - descent) / 2;
      pen.fillText(character, x, y);
    });
  };

  const pushStream = (x: number, y: number, vx: number, vy: number, speed: number, time: number) => {
    const s = S();
    const i = sHead;
    sHead = (sHead + 1) % STREAM_CAP;
    if (sCount < STREAM_CAP) sCount += 1;
    const shrink = 0.5 + 0.62 * smoothstep(40, 900, speed) - 0.18 * smoothstep(1400, 2800, speed);
    const rho = radiusFor() * shrink * (0.94 + 0.12 * random());
    const reach = rho * 1.6;
    const nx = speed > 1 ? -vy / speed : 0;
    const ny = speed > 1 ? vx / speed : 0;
    const offset = (random() - 0.5) * cell * 0.32;
    const carry = clamp(finite(s.momentum, 0.7), 0, 1) * 0.62;
    const spread = (random() - 0.5) * speed * 0.05;
    sx[i] = x + nx * offset;
    sy[i] = y + ny * offset;
    svx[i] = vx * carry + nx * spread;
    svy[i] = vy * carry + ny * spread;
    smass[i] = (THRESHOLD * spacing()) / (LINE * reach);
    sreach[i] = reach;
    sborn[i] = time;
    slife[i] = lifeFor() * (0.92 + 0.16 * random());
    sarc[i] = emitter.arc;
    sphase[i] = emitter.phase;
    sstroke[i] = emitter.stroke;
    sid[i] = nextId++;
  };

  const pushDrop = (x: number, y: number, vx: number, vy: number, rho: number, mass: number, life: number, drag: number, time: number) => {
    const i = dHead;
    dHead = (dHead + 1) % DROP_CAP;
    if (dCount < DROP_CAP) dCount += 1;
    dx[i] = x;
    dy[i] = y;
    dvx[i] = vx;
    dvy[i] = vy;
    dmass[i] = mass;
    dreach[i] = rho * 1.6;
    dborn[i] = time;
    dlife[i] = life;
    ddrag[i] = drag;
    did[i] = nextId++;
  };

  const burst = (x: number, y: number, time: number, scale: number) => {
    const s = S();
    if (s.disabled || s.reduced) return;
    const size = clamp(finite(s.splashSize, 1.2), 0.2, 3) * scale;
    const reachScale = Math.sqrt(cell / 14);
    const count = Math.round(10 + 6 * size);
    const base = random() * TAU;
    for (let k = 0; k < count; k++) {
      const angle = base + (k / count) * TAU + (random() - 0.5) * 0.5;
      const speed = (380 + random() * 260) * Math.sqrt(size) * reachScale;
      const rho = cell * (0.8 + random() * 0.5) * Math.sqrt(size);
      pushDrop(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, rho, THRESHOLD * 4.4 * (0.9 + 0.3 * random()), 0.75 + random() * 0.45, 3.6, time);
    }
    for (let k = 0; k < Math.round(4 + 3 * size); k++) {
      const angle = random() * TAU;
      const speed = (650 + random() * 250) * Math.sqrt(size) * reachScale;
      pushDrop(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, cell * 0.55, THRESHOLD * 4.4, 0.55 + random() * 0.25, 3.2, time);
    }
    pushDrop(x, y, 0, 0, cell * 2.4 * Math.sqrt(size), THRESHOLD * 4.4, 0.38, 0, time);
    schedule();
  };

  const ghostAt = (clock: number) => {
    const s = S();
    const ax = ww * 0.37;
    const ay = wh * 0.31;
    const reach = Math.max(1, Math.hypot(ax * 1.24, ay * 0.88));
    const t = clock * 1.05 * clamp(760 / reach, 0.8, 4.5) * clamp(finite(s.autoplaySpeed, 1), 0.1, 4) + ghost.phase;
    const decay = Math.exp(-(clock - ghost.offsetAt) / 0.75);
    return {
      x: wx + ww / 2 + ax * (0.64 * Math.sin(0.83 * t + 0.3) + 0.36 * Math.sin(1.97 * t + 1.7)) + ghost.ox * decay,
      y: wy + wh / 2 + ay * (0.6 * Math.sin(1.13 * t + 2.1) + 0.4 * Math.sin(0.51 * t + 0.4)) + ghost.oy * decay,
    };
  };

  const scriptAt = (time: number) => {
    const u = easeInOut((time - script.t0) / script.duration);
    const v = 1 - u;
    const a = v * v * v;
    const b = 3 * v * v * u;
    const c = 3 * v * u * u;
    const d = u * u * u;
    return {
      x: a * script.ax + b * script.bx + c * script.cx + d * script.ex,
      y: a * script.ay + b * script.by + c * script.cy + d * script.ey,
    };
  };

  const startScript = (time: number) => {
    script.on = true;
    script.t0 = time;
    script.duration = 1.6;
    script.ax = wx - cell * 3;
    script.ay = wy + wh * 0.66;
    script.bx = wx + ww * 0.32;
    script.by = wy + wh * 0.12;
    script.cx = wx + ww * 0.54;
    script.cy = wy + wh * 0.98;
    script.ex = wx + ww * 0.8;
    script.ey = wy + wh * 0.4;
    script.finish = true;
  };

  const decide = (time: number): Source => {
    const s = S();
    if (s.disabled || s.reduced) return "none";
    if (followable() && pointer.inside) return "pointer";
    if (script.on) return "script";
    if (!s.autoplay || !seenOnce) return "none";
    if (followable() && pointer.seen && time - pointer.leftAt < Math.max(0, finite(s.idleDelay, 1.5))) return "none";
    return "ghost";
  };

  const beginStroke = (x: number, y: number) => {
    emitter.x = x;
    emitter.y = y;
    emitter.vx = 0;
    emitter.vy = 0;
    emitter.carry = 0;
    emitter.on = true;
    strokes += 1;
    emitter.stroke = strokes;
    emitter.phase = random() * TAU;
  };

  const switchSource = (next: Source, time: number) => {
    const previous = source;
    source = next;
    if (next === "none") {
      emitter.on = false;
      return;
    }
    if (next === "pointer") {
      script.on = false;
      if (previous === "none" || !emitter.on) beginStroke(pointer.x, pointer.y);
      return;
    }
    if (next === "script") {
      beginStroke(script.ax, script.ay);
      return;
    }
    ghost.clock = 0;
    ghost.offsetAt = 0;
    ghost.ox = 0;
    ghost.oy = 0;
    const home = ghostAt(0);
    const fresh = previous === "none" || !emitter.on;
    const startX = fresh ? (introAt >= 0 && time - introAt < 0.6 ? wx - cell * 3 : clamp(emitter.x, wx, wx + ww)) : emitter.x;
    const startY = fresh ? (introAt >= 0 && time - introAt < 0.6 ? home.y : clamp(emitter.y, wy, wy + wh)) : emitter.y;
    ghost.ox = startX - home.x;
    ghost.oy = startY - home.y;
    ghost.nextSplash = 2.4 + random() * 1.6;
    if (fresh) beginStroke(startX, startY);
  };

  const target = (time: number) => {
    if (source === "pointer") return { x: pointer.x, y: pointer.y };
    if (source === "script") return scriptAt(time);
    if (source === "ghost") return ghostAt(ghost.clock);
    return null;
  };

  const advanceEmitter = (h: number, time: number) => {
    const s = S();
    const aim = target(time);
    if (!aim || !emitter.on) return;
    const smoothing = clamp(finite(s.smoothing, 0.45), 0, 1);
    const omega = 46 - 37 * smoothing;
    const zeta = 1 - 0.55 * clamp(finite(s.wobble, 0.35), 0, 1);
    const x0 = emitter.x;
    const y0 = emitter.y;
    settle(emitter.x, emitter.vx, aim.x, omega, zeta, h);
    emitter.x = spring[0];
    emitter.vx = spring[1];
    settle(emitter.y, emitter.vy, aim.y, omega, zeta, h);
    emitter.y = spring[0];
    emitter.vy = spring[1];
    const segX = emitter.x - x0;
    const segY = emitter.y - y0;
    const length = Math.hypot(segX, segY);
    const speed = Math.hypot(emitter.vx, emitter.vy);
    if (length <= 0 || speed < 14) {
      emitter.carry = Math.min(emitter.carry, spacing());
      return;
    }
    const gapPx = spacing();
    let along = gapPx - emitter.carry;
    while (along <= length) {
      const f = along / length;
      emitter.arc += gapPx;
      pushStream(x0 + segX * f, y0 + segY * f, emitter.vx, emitter.vy, speed, time);
      along += gapPx;
    }
    emitter.carry = length - (along - gapPx);
  };

  const advanceParticles = (h: number, time: number) => {
    const s = S();
    const drag = Math.exp(-h * (1.2 + 8.8 * clamp(finite(s.viscosity, 0.15), 0, 1)));
    const pull = 95 * clamp(finite(s.tension, 0.15), 0, 1);
    while (sCount > 0) {
      const i = streamIndex(0);
      if (time - sborn[i] < slife[i]) break;
      sCount -= 1;
    }
    for (let k = 0; k < sCount; k++) {
      const i = streamIndex(k);
      const older = k > 0 ? streamIndex(k - 1) : -1;
      const newer = k < sCount - 1 ? streamIndex(k + 1) : -1;
      const hasOlder = older >= 0 && sstroke[older] === sstroke[i];
      const hasNewer = newer >= 0 && sstroke[newer] === sstroke[i];
      let ax = 0;
      let ay = 0;
      if (hasOlder && hasNewer) {
        ax = pull * (sx[older] + sx[newer] - 2 * sx[i]);
        ay = pull * (sy[older] + sy[newer] - 2 * sy[i]);
      } else if (hasNewer) {
        ax = pull * 0.45 * (sx[newer] - sx[i]);
        ay = pull * 0.45 * (sy[newer] - sy[i]);
      }
      sax[i] = ax;
      say[i] = ay;
    }
    for (let k = 0; k < sCount; k++) {
      const i = streamIndex(k);
      svx[i] = (svx[i] + sax[i] * h) * drag;
      svy[i] = (svy[i] + say[i] * h) * drag;
      sx[i] += svx[i] * h;
      sy[i] += svy[i] * h;
    }
    while (dCount > 0) {
      const i = dropIndex(0);
      if (time - dborn[i] < dlife[i]) break;
      dCount -= 1;
    }
    for (let k = 0; k < dCount; k++) {
      const i = dropIndex(k);
      const loss = Math.exp(-h * ddrag[i]);
      dvx[i] *= loss;
      dvy[i] *= loss;
      dx[i] += dvx[i] * h;
      dy[i] += dvy[i] * h;
    }
  };

  const clearBox = () => {
    for (let r = r0; r <= r1; r++) {
      const row = r * cols;
      for (let c = c0; c <= c1; c++) {
        const index = row + c;
        field[index] = 0;
        tone[index] = 0;
        peak[index] = 0;
      }
    }
  };

  const splat = (x: number, y: number, reach: number, mass: number, shade: number, id: number) => {
    if (mass <= 0.0005) return;
    const reach2 = reach * reach;
    const inverse = 1 / reach2;
    const ca = Math.max(0, Math.floor((x - reach - gx) / cell));
    const cb = Math.min(cols - 1, Math.floor((x + reach - gx) / cell));
    const ra = Math.max(0, Math.floor((y - reach - gy) / cell));
    const rb = Math.min(rows - 1, Math.floor((y + reach - gy) / cell));
    if (ca > cb || ra > rb) return;
    if (ca < c0) c0 = ca;
    if (cb > c1) c1 = cb;
    if (ra < r0) r0 = ra;
    if (rb > r1) r1 = rb;
    for (let r = ra; r <= rb; r++) {
      const cy = gy + (r + 0.5) * cell - y;
      const dy2 = cy * cy;
      if (dy2 >= reach2) continue;
      const row = r * cols;
      for (let c = ca; c <= cb; c++) {
        const cx = gx + (c + 0.5) * cell - x;
        const d2 = cx * cx + dy2;
        if (d2 >= reach2) continue;
        const q = 1 - d2 * inverse;
        const w = mass * q * q * q;
        const index = row + c;
        field[index] += w;
        tone[index] += w * shade;
        if (w > peak[index]) {
          peak[index] = w;
          owner[index] = id;
        }
      }
    }
  };

  const accumulate = (time: number) => {
    const s = S();
    const crack = clamp(finite(s.breakup, 0.9), 0, 1) * 0.95;
    const wave = TAU / Math.max(cell * 2, radiusFor() * 3.6);
    const prevC0 = c0;
    const prevC1 = c1;
    const prevR0 = r0;
    const prevR1 = r1;
    c0 = cols;
    r0 = rows;
    c1 = -1;
    r1 = -1;
    for (let k = 0; k < sCount; k++) {
      const i = streamIndex(k);
      const u = (time - sborn[i]) / slife[i];
      if (u >= 1 || u < 0) continue;
      const age = time - sborn[i];
      const fall = Math.pow(1 - u, 1.4) * (1 + 0.35 * Math.exp(-age / 0.09));
      const ripple = 0.62 * Math.sin(sarc[i] * wave + sphase[i]) + 0.38 * Math.sin(sarc[i] * wave * 1.73 + sphase[i] * 2.3);
      const beads = Math.max(0, 1 + crack * smoothstep(0.3, 0.8, u) * ripple);
      splat(sx[i], sy[i], sreach[i], smass[i] * fall * beads, u, sid[i]);
    }
    for (let k = 0; k < dCount; k++) {
      const i = dropIndex(k);
      const u = (time - dborn[i]) / dlife[i];
      if (u >= 1 || u < 0) continue;
      splat(dx[i], dy[i], dreach[i], dmass[i] * (1 - smoothstep(0.3, 1, u)), 0.1 + 0.9 * u, did[i]);
    }
    return { prevC0, prevC1, prevR0, prevR1 };
  };

  const ensureScratch = (size: number) => {
    if (order.length >= size) return;
    const next = Math.max(size, order.length * 2, 256);
    order = new Int32Array(next);
    bandOf = new Uint16Array(next);
    cover = new Float32Array(next);
  };

  const render = (time: number, dt: number) => {
    const s = S();
    const soft = clamp(finite(s.edgeSoftness, 0.6), 0, 1);
    const low = THRESHOLD * (1 - 0.62 * soft);
    const high = THRESHOLD * (1 + 0.55 * soft);
    const sheenOn = clamp(finite(s.sheen, 0.45), 0, 1) > 0;
    const scrambleRate = Math.max(0, finite(s.scramble, 8));
    const gapPx = clamp(finite(s.cellGap, 2), 0, cell * 0.6);
    const side = Math.max(1, cell - gapPx);
    const corner = clamp(finite(s.cellRadius, 3), 0, side / 2);
    const glyphsOn = clamp(finite(s.glyphScale, 0.62), 0, 1) > 0 && glyphCount > 0;
    const viewC0 = Math.max(c0, Math.floor((wx - gx) / cell));
    const viewC1 = Math.min(c1, Math.floor((wx + ww - gx) / cell));
    const viewR0 = Math.max(r0, Math.floor((wy - gy) / cell));
    const viewR1 = Math.min(r1, Math.floor((wy + wh - gy) / cell));
    let active = 0;
    bandCount.fill(0);
    if (viewC0 <= viewC1 && viewR0 <= viewR1) {
      ensureScratch((viewC1 - viewC0 + 1) * (viewR1 - viewR0 + 1));
      for (let r = viewR0; r <= viewR1; r++) {
        const row = r * cols;
        for (let c = viewC0; c <= viewC1; c++) {
          const index = row + c;
          const value = field[index];
          if (value <= low) {
            lit[index] = 0;
            continue;
          }
          const coverage = high > low ? clamp((value - low) / (high - low), 0, 1) : 1;
          const age = tone[index] / value;
          const band = Math.round(Math.pow(clamp(age, 0, 1), 0.85) * (BANDS - 1));
          let level = 0;
          if (sheenOn && c > 0 && c < cols - 1 && r > 0 && r < rows - 1) {
            const gradX = field[index + 1] - field[index - 1];
            const gradY = field[index + cols] - field[index - cols];
            const norm = Math.hypot(gradX, gradY);
            if (norm > 1e-6) {
              const facing = (gradX * 0.55 + gradY * 0.835) / norm;
              const rim = 1 - smoothstep(THRESHOLD, THRESHOLD * 3.2, value);
              level = Math.round(clamp(facing * rim, 0, 1) * (SHEENS - 1));
            }
          }
          const fade = Math.min(FADES - 1, Math.floor(Math.pow(coverage, 0.8) * FADES));
          const bucket = (band * SHEENS + level) * FADES + fade;
          if (!lit[index]) {
            glyph[index] = Math.floor(random() * glyphCount);
            lastOwner[index] = owner[index];
          } else if (owner[index] !== lastOwner[index]) {
            if (Math.abs(owner[index] - lastOwner[index]) >= 3) {
              glyph[index] = (glyph[index] + 1 + Math.floor(random() * 3)) % glyphCount;
              lastOwner[index] = owner[index];
            }
          } else if (scrambleRate > 0 && random() < scrambleRate * dt * Math.pow(1 - clamp(age, 0, 1), 3)) {
            glyph[index] = Math.floor(random() * glyphCount);
          }
          lit[index] = 1;
          order[active] = index;
          bandOf[active] = bucket;
          cover[active] = coverage;
          bandCount[bucket + 1] += 1;
          active += 1;
        }
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!active) {
      if (!blank) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        blank = true;
      }
      return 0;
    }
    blank = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -wx * dpr, -wy * dpr);
    for (let b = 1; b < bandCount.length; b++) bandCount[b] += bandCount[b - 1];
    if (sorted.length < active) sorted = new Int32Array(Math.max(active, sorted.length * 2, 256));
    starts.set(bandCount);
    for (let k = 0; k < active; k++) sorted[starts[bandOf[k]]++] = k;
    const rounded = typeof ctx.roundRect === "function" && corner > 0.1;
    let k = 0;
    while (k < active) {
      const bucket = bandOf[sorted[k]];
      ctx.fillStyle = fills[bucket];
      ctx.beginPath();
      while (k < active && bandOf[sorted[k]] === bucket) {
        const item = sorted[k];
        const index = order[item];
        const scale = 0.8 + 0.2 * cover[item];
        const size = side * scale;
        const c = index % cols;
        const r = (index - c) / cols;
        const x = gx + (c + 0.5) * cell - size / 2;
        const y = gy + (r + 0.5) * cell - size / 2;
        if (rounded) ctx.roundRect(x, y, size, size, Math.min(corner * scale, size / 2));
        else ctx.rect(x, y, size, size);
        k += 1;
      }
      ctx.fill();
    }
    if (glyphsOn && atlas) {
      for (let item = 0; item < active; item++) {
        const coverage = cover[item];
        if (coverage < 0.45) continue;
        const scale = 0.8 + 0.2 * coverage;
        ctx.globalAlpha = smoothstep(0.45, 0.95, coverage);
        const index = order[item];
        const c = index % cols;
        const r = (index - c) / cols;
        const g = glyph[index] % glyphCount;
        const size = cell * scale;
        ctx.drawImage(
          atlas,
          (g % atlasCols) * tile,
          Math.floor(g / atlasCols) * tile,
          tile,
          tile,
          gx + (c + 0.5) * cell - size / 2,
          gy + (r + 0.5) * cell - size / 2,
          size,
          size,
        );
      }
      ctx.globalAlpha = 1;
    }
    return active;
  };

  const schedule = () => {
    if (destroyed || !visible || raf) return;
    raf = view.requestAnimationFrame(frame);
  };

  function frame(stamp: number) {
    raf = 0;
    if (destroyed) return;
    const s = S();
    const dt = last ? clamp((stamp - last) / 1000, 0, 1 / 20) : 1 / 60;
    last = stamp;
    const time = now();
    const next = decide(time);
    if (next !== source) switchSource(next, time);
    if (source === "ghost") {
      ghost.clock += dt;
      if (s.splash && ghost.clock >= ghost.nextSplash) {
        ghost.nextSplash = ghost.clock + 2.6 + random() * 1.8;
        burst(emitter.x, emitter.y, time, 0.85);
      }
    }
    let remaining = dt;
    let clock = time - dt;
    while (remaining > 1e-6) {
      const h = Math.min(SUBSTEP, remaining);
      remaining -= h;
      clock += h;
      advanceEmitter(h, clock);
      advanceParticles(h, clock);
    }
    if (source === "script" && time - script.t0 >= script.duration) {
      script.on = false;
      if (script.finish && s.splash) burst(emitter.x, emitter.y, time, 0.7);
    }
    const previous = accumulate(time);
    const active = render(time, dt);
    const keepC0 = Math.min(previous.prevC0, c0);
    const keepC1 = Math.max(previous.prevC1, c1);
    const keepR0 = Math.min(previous.prevR0, r0);
    const keepR1 = Math.max(previous.prevR1, r1);
    for (let r = Math.max(0, keepR0); r <= Math.min(rows - 1, keepR1); r++) {
      const row = r * cols;
      for (let c = Math.max(0, keepC0); c <= Math.min(cols - 1, keepC1); c++) {
        const index = row + c;
        if (r < r0 || r > r1 || c < c0 || c > c1) lit[index] = 0;
      }
    }
    clearBox();
    if (source !== "none" || sCount > 0 || dCount > 0 || active > 0) {
      schedule();
      return;
    }
    const resumeAt = pointer.leftAt + Math.max(0, finite(s.idleDelay, 1.5));
    if (s.autoplay && !s.reduced && !s.disabled && seenOnce && pointer.seen && !pointer.inside && resumeAt > time) {
      if (timer) view.clearTimeout(timer);
      timer = view.setTimeout(() => {
        timer = 0;
        schedule();
      }, (resumeAt - time) * 1000 + 20);
    }
  }

  const locate = (clientX: number, clientY: number) => {
    const rect = root.getBoundingClientRect();
    pointer.clientX = clientX;
    pointer.clientY = clientY;
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !followable()) return;
    locate(event.clientX, event.clientY);
    pointer.inside = true;
    pointer.seen = true;
    schedule();
  };

  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !pointer.inside) return;
    pointer.inside = false;
    pointer.leftAt = now();
    schedule();
  };

  const onDown = (event: PointerEvent) => {
    const s = S();
    if (!s.splash || s.disabled || s.reduced) return;
    if (event.pointerType === "touch") {
      touch.x = event.clientX;
      touch.y = event.clientY;
      touch.at = now();
      touch.live = true;
      return;
    }
    if (!followable() || event.button !== 0) return;
    locate(event.clientX, event.clientY);
    burst(pointer.x, pointer.y, now(), 1);
  };

  const onUp = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !touch.live) return;
    touch.live = false;
    if (Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10 || now() - touch.at > 0.35) return;
    const rect = root.getBoundingClientRect();
    burst(event.clientX - rect.left, event.clientY - rect.top, now(), 1);
  };

  const onBlur = () => {
    if (pointer.inside) {
      pointer.inside = false;
      pointer.leftAt = now();
    }
    touch.live = false;
    schedule();
  };

  const onScroll = () => {
    const changed = layout();
    if (pointer.inside) locate(pointer.clientX, pointer.clientY);
    if (changed || pointer.inside) schedule();
  };

  const onResize = () => {
    layout();
    colours();
    schedule();
  };

  const onFonts = () => {
    atlasKey = "";
    colours();
    schedule();
  };

  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerover", onMove, { passive: true });
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("pointercancel", onLeave);
  root.addEventListener("pointerdown", onDown, { passive: true });
  view.addEventListener("pointerup", onUp, { passive: true });
  view.addEventListener("blur", onBlur);
  view.addEventListener("resize", onResize, { passive: true });
  view.addEventListener("scroll", onScroll, { passive: true, capture: true });
  fine.addEventListener("change", onBlur);
  doc.fonts?.addEventListener?.("loadingdone", onFonts);

  const resizer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
  resizer?.observe(root);

  const begin = () => {
    if (seenOnce) return;
    seenOnce = true;
    introAt = now();
    const s = S();
    if (s.intro && !s.autoplay && !s.reduced && !s.disabled) startScript(introAt);
  };

  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) {
            last = 0;
            layout();
            begin();
            schedule();
          } else if (raf) {
            view.cancelAnimationFrame(raf);
            raf = 0;
          }
        });
  observer?.observe(root);

  layout();
  colours();
  if (!observer) begin();
  schedule();

  return {
    sync: () => {
      layout();
      colours();
      schedule();
    },
    splash: (x?: number, y?: number) => {
      const px = typeof x === "number" && Number.isFinite(x) ? x : source !== "none" ? emitter.x : wx + ww / 2;
      const py = typeof y === "number" && Number.isFinite(y) ? y : source !== "none" ? emitter.y : wy + wh / 2;
      burst(px, py, now(), 1);
    },
    clear: () => {
      sCount = 0;
      dCount = 0;
      emitter.on = false;
      source = "none";
      script.on = false;
      schedule();
    },
    replay: () => {
      const s = S();
      if (s.reduced || s.disabled) return;
      introAt = now();
      if (s.autoplay) {
        source = "none";
        emitter.on = false;
      } else {
        startScript(introAt);
      }
      schedule();
    },
    destroy: () => {
      destroyed = true;
      if (raf) view.cancelAnimationFrame(raf);
      if (timer) view.clearTimeout(timer);
      observer?.disconnect();
      resizer?.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerover", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointercancel", onLeave);
      root.removeEventListener("pointerdown", onDown);
      view.removeEventListener("pointerup", onUp);
      view.removeEventListener("blur", onBlur);
      view.removeEventListener("resize", onResize);
      view.removeEventListener("scroll", onScroll, { capture: true });
      fine.removeEventListener("change", onBlur);
      doc.fonts?.removeEventListener?.("loadingdone", onFonts);
    },
  };
};

export const GlyphStream = forwardRef<GlyphStreamHandle, GlyphStreamProps>(function GlyphStream(
  {
    colors = ["#5227FF", "#FF9FFC"],
    glyphColor = "rgba(255, 255, 255, 0.82)",
    characters = CHARACTERS,
    fontFamily = MONO,
    cellSize = 14,
    cellGap = 2,
    cellRadius = 2,
    glyphScale = 0.56,
    thickness = 0.7,
    trailLength = 0.85,
    smoothing = 0.45,
    wobble = 0.35,
    momentum = 0.7,
    viscosity = 0.15,
    tension = 0.15,
    breakup = 0.9,
    edgeSoftness = 0.5,
    sheen = 0.45,
    scramble = 8,
    splash = true,
    splashSize = 1.2,
    autoplay = false,
    autoplaySpeed = 1,
    idleDelay = 1.5,
    intro = true,
    interactive = true,
    disabled = false,
    className,
    style,
    children,
  },
  ref,
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<Controller | null>(null);
  const reduced = useSyncExternalStore(subscribeToMotion, readMotion, () => false);

  const settings: Settings = {
    colors,
    glyphColor,
    characters,
    fontFamily,
    cellSize,
    cellGap,
    cellRadius,
    glyphScale,
    thickness,
    trailLength,
    smoothing,
    wobble,
    momentum,
    viscosity,
    tension,
    breakup,
    edgeSoftness,
    sheen,
    scramble,
    splash,
    splashSize,
    autoplay,
    autoplaySpeed,
    idleDelay,
    intro,
    interactive,
    disabled,
    reduced,
  };
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
    controllerRef.current?.sync();
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const controller = createStream(root, canvas, settingsRef);
    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      splash: (x?: number, y?: number) => controllerRef.current?.splash(x, y),
      clear: () => controllerRef.current?.clear(),
      replay: () => controllerRef.current?.replay(),
    }),
    [],
  );

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate h-full min-h-[240px] w-full overflow-hidden", className)}
      style={style}
    >
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 20 }}>
        <canvas
          ref={canvasRef}
          style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, display: "block" }}
        />
      </div>
    </div>
  );
});

GlyphStream.displayName = "GlyphStream";

export default GlyphStream;
