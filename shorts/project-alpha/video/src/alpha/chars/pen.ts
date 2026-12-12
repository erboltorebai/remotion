// Small Canvas2D "Pen": flat fills, one soft shade tone and dark-plum
// variable-width ink (thicker on the bottom/right shadow side).
// All coordinates are design units (600x1000 canvas); the caller sets the
// device transform (2x) and the optional horizontal mirror.

export const INK = "#241726";

export type Pt = [number, number];

export type ShapeOpts = {
  shade?: string | null; // shade tone (crescent on the bottom-right)
  sh?: number; // crescent size in design px
  ink?: number; // ink width (visible ~ half of it on top/left)
  heavy?: number; // extra ink on the bottom side (0..1.5), default 1
};

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16,
  );
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export const mix = (a: string, b: string, t: number) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(
    A[0] + (B[0] - A[0]) * t,
    A[1] + (B[1] - A[1]) * t,
    A[2] + (B[2] - A[2]) * t,
  );
};

// One soft shade tone: darker, slightly cooler/plum (never brown-grey).
export const shadeOf = (hex: string, k = 1) => {
  const [r, g, b] = hexToRgb(hex);
  const d = 0.8 - 0.06 * (k - 1);
  return mix(rgbToHex(r * d, g * d, b * d), "#5b3f78", 0.13 * k);
};

export const rgba = (hex: string, a: number) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

// A lit screen recorded while drawing (design px of the final canvas, mirror
// already applied): Character.tsx adds an HDR glow quad there for bloom.
export type GlowRect = { cx: number; cy: number; w: number; h: number; rot: number; kind?: "aura" };

export class Pen {
  ctx: CanvasRenderingContext2D;
  mir: number; // 1 normal, -1 when the canvas is mirrored
  res: number;
  glows: GlowRect[] = [];
  constructor(ctx: CanvasRenderingContext2D, mir: number, res: number) {
    this.ctx = ctx;
    this.mir = mir;
    this.res = res;
  }

  // Record the local rect (centre cx,cy, size w x h) under the current transform
  recordGlow(cx: number, cy: number, w: number, h: number, kind: "aura" | null = null) {
    const m = this.ctx.getTransform();
    const px = (m.a * cx + m.c * cy + m.e) / this.res;
    const py = (m.b * cx + m.d * cy + m.f) / this.res;
    let ux = m.a;
    let uy = m.b;
    if (ux < 0) {
      ux = -ux;
      uy = -uy;
    }
    const sw = Math.hypot(m.a, m.b) / this.res;
    const shh = Math.hypot(m.c, m.d) / this.res;
    this.glows.push({ cx: px, cy: py, w: w * sw, h: h * shh, rot: Math.atan2(uy, ux), ...(kind ? { kind } : {}) });
  }

  // Screen-space offset expressed in local units (respects the mirror)
  private sx(dx: number) {
    return dx * this.mir;
  }

  shape(path: Path2D, fill: string, o: ShapeOpts = {}) {
    const c = this.ctx;
    const w = o.ink ?? 5.2;
    const heavy = o.heavy ?? 1;
    c.lineJoin = "round";
    c.lineCap = "round";
    if (w > 0) {
      c.save();
      c.translate(this.sx(0.28 * w * heavy), 0.62 * w * heavy);
      c.fillStyle = INK;
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.fill(path);
      c.stroke(path);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.stroke(path);
    }
    c.fillStyle = fill;
    c.fill(path);
    if (o.shade) {
      const sh = o.sh ?? 8;
      c.save();
      c.clip(path);
      c.fillStyle = o.shade;
      c.fill(path);
      c.translate(this.sx(-sh), -sh * 0.75);
      c.shadowColor = fill;
      c.shadowBlur = sh * 0.7 * this.res;
      c.fillStyle = fill;
      c.fill(path);
      c.restore();
    }
  }

  // Union of circles with a single clean outline (curly hair, tufts, buns).
  blob(circles: [number, number, number][], fill: string, o: ShapeOpts = {}) {
    const c = this.ctx;
    const w = (o.ink ?? 5.2) / 2;
    const heavy = o.heavy ?? 1;
    const path = (grow: number, dx: number, dy: number) => {
      const p = new Path2D();
      for (const [x, y, r] of circles) {
        p.moveTo(x + dx + r + grow, y + dy);
        p.arc(x + dx, y + dy, r + grow, 0, Math.PI * 2);
      }
      return p;
    };
    if (w > 0) {
      c.fillStyle = INK;
      c.fill(path(w, this.sx(0.55 * w * heavy), 1.2 * w * heavy));
      c.fill(path(w, 0, 0));
    }
    const base = path(0, 0, 0);
    c.fillStyle = fill;
    c.fill(base);
    if (o.shade) {
      const sh = o.sh ?? 6;
      c.save();
      c.clip(base);
      c.fillStyle = o.shade;
      c.fill(base);
      c.shadowColor = fill;
      c.shadowBlur = sh * 0.6 * this.res;
      c.fillStyle = fill;
      c.fill(path(0, this.sx(-sh), -sh * 0.8));
      c.restore();
    }
  }

  // Limb tube: coloured core with ink outline, heavier underneath.
  tube(pts: Pt[], width: number, fill: string, ink = 2.6) {
    const c = this.ctx;
    if (pts.length < 2) return;
    const p = new Path2D();
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = INK;
    c.save();
    c.translate(this.sx(ink * 0.35), ink * 0.6);
    c.lineWidth = width + ink * 2;
    c.stroke(p);
    c.restore();
    c.lineWidth = width + ink * 2;
    c.stroke(p);
    c.strokeStyle = fill;
    c.lineWidth = width;
    c.stroke(p);
  }

  // Smooth tube through points (quadratic smoothing), used for cords/curves
  line(pts: Pt[], width: number, color = INK, smooth = false) {
    const c = this.ctx;
    if (pts.length < 2) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    if (smooth && pts.length > 2) {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1];
      c.lineTo(l[0], l[1]);
    } else {
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    }
    c.lineJoin = "round";
    c.lineCap = "round";
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  quad(a: Pt, ctl: Pt, b: Pt, width: number, color = INK) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo(ctl[0], ctl[1], b[0], b[1]);
    c.lineCap = "round";
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  dot(x: number, y: number, r: number, color = INK) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }

  // Text that never reads mirrored (un-flips the canvas mirror locally)
  text(
    str: string,
    x: number,
    y: number,
    font: string,
    fill: string,
    o: { stroke?: string; lw?: number; align?: CanvasTextAlign; base?: CanvasTextBaseline; maxW?: number } = {},
  ) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(this.mir, 1);
    c.font = font;
    c.textAlign = o.align ?? "center";
    c.textBaseline = o.base ?? "middle";
    if (o.stroke) {
      c.lineJoin = "round";
      c.strokeStyle = o.stroke;
      c.lineWidth = o.lw ?? 3;
      c.strokeText(str, 0, 0, o.maxW);
    }
    c.fillStyle = fill;
    c.fillText(str, 0, 0, o.maxW);
    c.restore();
  }

  fill(path: Path2D, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fill(path);
  }
}

// Path helpers
export const poly = (pts: Pt[], close = true) => {
  const p = new Path2D();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (close) p.closePath();
  return p;
};

// Closed smooth path through points (Catmull-Rom -> Bezier)
export const smoothPath = (pts: Pt[], tension = 1) => {
  const p = new Path2D();
  const n = pts.length;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const k = tension / 6;
    p.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1],
    );
  }
  p.closePath();
  return p;
};

export const ellipse = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0,
) => {
  const p = new Path2D();
  p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  return p;
};

export const roundRect = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};

// Four-point glint (juice sparkle, trophy lemon)
export const drawTwinkle = (pen: Pen, x: number, y: number, r: number) => {
  const p = new Path2D();
  const k = 0.22;
  p.moveTo(x, y - r);
  p.quadraticCurveTo(x + r * k, y - r * k, x + r, y);
  p.quadraticCurveTo(x + r * k, y + r * k, x, y + r);
  p.quadraticCurveTo(x - r * k, y + r * k, x - r, y);
  p.quadraticCurveTo(x - r * k, y - r * k, x, y - r);
  p.closePath();
  pen.shape(p, "#fffbe2", { ink: Math.max(1.6, r * 0.12), heavy: 0.2 });
  pen.dot(x, y, r * 0.18, "#ffffff");
};
