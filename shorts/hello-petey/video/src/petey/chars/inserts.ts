// Canvas2D inserts: Harold's letter and two old photos. Pure drawing
// functions of their arguments, any size.
import { INK, mulberry32 } from "./pen";

// Harold's letter, exactly as in SCRIPT.md (paragraphs), plus his sign-off.
export const LETTER_PARAGRAPHS = [
  "Jake —",
  "I have a confession. I never liked pepperoni.",
  "After Margaret passed, nobody knocked on my door anymore.",
  "So every Friday… I ordered a reason for someone to knock.",
  "Thank you for 156 Fridays. They were the best years I had left.",
];
export const LETTER_SIGNATURE = "— Harold";

const FONT = (px: number) => `italic ${px}px "FreeSerif", "Liberation Serif", "DejaVu Serif", serif`;
const PEN_BLUE = "#1d3d8f";

type Glyph = { ch: string; x: number; y: number; i: number };

const layoutLetter = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  const fs = Math.min(w * 0.064, h * 0.042);
  ctx.font = FONT(fs);
  const left = w * 0.13;
  const right = w * 0.9;
  const lh = fs * 1.42;
  let y = h * 0.14;
  const glyphs: Glyph[] = [];
  let idx = 0;
  const place = (line: string, x0: number) => {
    const chars = Array.from(line);
    for (let k = 0; k < chars.length; k++) {
      // cumulative prefix width keeps the font's kerning (no gaps after "f")
      const x = x0 + ctx.measureText(chars.slice(0, k).join("")).width * 1.02;
      glyphs.push({ ch: chars[k], x, y, i: idx++ });
    }
  };
  LETTER_PARAGRAPHS.forEach((para, pi) => {
    const words = para.split(" ");
    let line = "";
    const lines: string[] = [];
    for (const wd of words) {
      const test = line ? line + " " + wd : wd;
      if (ctx.measureText(test).width * 1.02 > right - left && line) {
        lines.push(line);
        line = wd;
      } else line = test;
    }
    if (line) lines.push(line);
    lines.forEach((ln, li) => {
      place(ln + (li < lines.length - 1 ? " " : ""), left + (pi > 0 && li === 0 ? fs * 0.9 : 0));
      y += lh;
    });
    y += pi === 0 ? lh * 0.15 : lh * 0.38;
  });
  y += lh * 0.2;
  const sigW = ctx.measureText(LETTER_SIGNATURE).width;
  place(LETTER_SIGNATURE, right - sigW - fs * 0.6);
  return { glyphs, fs, lh, total: idx, endY: y };
};

export function drawLetter(ctx: CanvasRenderingContext2D, w: number, h: number, reveal: number): void {
  ctx.save();
  // ---- paper
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#fbf3e0");
  g.addColorStop(0.55, "#f6ebd2");
  g.addColorStop(1, "#ecdcbb");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(1956);
  // fibres
  ctx.lineWidth = Math.max(1, w * 0.0012);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const l = (0.01 + rnd() * 0.03) * w;
    const a = rnd() * Math.PI;
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(160,120,70,0.07)" : "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  // a soft tea stain near a corner
  const st = ctx.createRadialGradient(w * 0.85, h * 0.9, w * 0.02, w * 0.85, h * 0.9, w * 0.2);
  st.addColorStop(0, "rgba(190,140,70,0.0)");
  st.addColorStop(0.75, "rgba(190,140,70,0.10)");
  st.addColorStop(0.8, "rgba(170,120,60,0.16)");
  st.addColorStop(0.86, "rgba(190,140,70,0.0)");
  ctx.fillStyle = st;
  ctx.fillRect(0, 0, w, h);
  // ruled lines + margin
  const L = layoutLetter(ctx, w, h);
  ctx.strokeStyle = "rgba(90,130,200,0.22)";
  ctx.lineWidth = Math.max(1, w * 0.0018);
  for (let y = h * 0.14 + L.fs * 0.22; y < h * 0.96; y += L.lh) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(210,80,80,0.28)";
  ctx.beginPath();
  ctx.moveTo(w * 0.1, 0);
  ctx.lineTo(w * 0.1, h);
  ctx.stroke();
  // fold creases
  for (const fy of [h / 3, (2 * h) / 3]) {
    const cg = ctx.createLinearGradient(0, fy - h * 0.012, 0, fy + h * 0.012);
    cg.addColorStop(0, "rgba(255,255,255,0)");
    cg.addColorStop(0.45, "rgba(255,255,255,0.55)");
    cg.addColorStop(0.55, "rgba(150,110,60,0.16)");
    cg.addColorStop(1, "rgba(150,110,60,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(0, fy - h * 0.012, w, h * 0.024);
  }
  // ---- handwriting, shaky, written on by `reveal`
  const shown = Math.max(0, Math.min(1, reveal)) * L.total;
  ctx.font = FONT(L.fs);
  ctx.textBaseline = "alphabetic";
  for (const gl of L.glyphs) {
    if (gl.i >= shown) break;
    const part = Math.min(1, shown - gl.i);
    const r = mulberry32(gl.i * 7919 + 17);
    const jx = (r() - 0.5) * L.fs * 0.05;
    const jy = (r() - 0.5) * L.fs * 0.07 + Math.sin(gl.i * 0.37) * L.fs * 0.03;
    const rot = (r() - 0.5) * 0.09;
    const sc = 0.96 + r() * 0.1;
    ctx.save();
    ctx.translate(gl.x + jx, gl.y + jy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.globalAlpha = (0.78 + r() * 0.22) * part;
    ctx.fillStyle = PEN_BLUE;
    ctx.fillText(gl.ch, 0, 0);
    // pen pressure / tremor: faint doubled stroke
    ctx.globalAlpha *= 0.35;
    ctx.fillText(gl.ch, L.fs * 0.012, L.fs * 0.01);
    ctx.restore();
  }
  // vignette
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(120,80,40,0)");
  v.addColorStop(1, "rgba(120,80,40,0.22)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ------------------------------------------------------------ photo helpers
const blob = (ctx: CanvasRenderingContext2D, circles: [number, number, number][], fill: string, ink: number) => {
  ctx.fillStyle = INK;
  for (const [x, y, r] of circles) {
    ctx.beginPath();
    ctx.arc(x, y, r + ink, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  for (const [x, y, r] of circles) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
};

const shape = (ctx: CanvasRenderingContext2D, p: Path2D, fill: string, ink: number) => {
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink * 2;
  ctx.stroke(p);
  ctx.fillStyle = fill;
  ctx.fill(p);
};

const ell = (x: number, y: number, rx: number, ry: number) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  return p;
};

const bean = (x: number, y: number, W: number) => {
  const H = W * 0.93;
  const p = new Path2D();
  p.moveTo(x, y - 0.52 * H);
  p.bezierCurveTo(x + 0.34 * W, y - 0.53 * H, x + 0.5 * W, y - 0.3 * H, x + 0.5 * W, y);
  p.bezierCurveTo(x + 0.5 * W, y + 0.24 * H, x + 0.33 * W, y + 0.5 * H, x, y + 0.5 * H);
  p.bezierCurveTo(x - 0.33 * W, y + 0.5 * H, x - 0.5 * W, y + 0.24 * H, x - 0.5 * W, y);
  p.bezierCurveTo(x - 0.5 * W, y - 0.3 * H, x - 0.34 * W, y - 0.53 * H, x, y - 0.52 * H);
  p.closePath();
  return p;
};

const smileFace = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  W: number,
  ink: number,
  opts: { glasses: boolean; lookX: number; happy: boolean },
) => {
  const H = W * 0.93;
  const ex = W * 0.14;
  const ey = y + 0.04 * H;
  const r = W * 0.045;
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    const cx = x + s * ex + opts.lookX;
    if (opts.happy) {
      ctx.lineWidth = r * 0.6;
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.4, ey + r * 0.5);
      ctx.quadraticCurveTo(cx, ey - r * 1.5, cx + r * 1.4, ey + r * 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.glasses) {
      ctx.lineWidth = W * 0.02;
      ctx.beginPath();
      ctx.arc(cx, ey, W * 0.105, 0, Math.PI * 2);
      ctx.stroke();
    }
    // brows
    ctx.lineWidth = W * 0.03;
    ctx.beginPath();
    ctx.moveTo(cx - s * W * 0.06, ey - 0.19 * H);
    ctx.quadraticCurveTo(cx + s * 0.01 * W, ey - 0.23 * H, cx + s * W * 0.08, ey - 0.18 * H);
    ctx.stroke();
  }
  if (opts.glasses) {
    ctx.lineWidth = W * 0.018;
    ctx.beginPath();
    ctx.moveTo(x - ex + W * 0.105 + opts.lookX, ey);
    ctx.quadraticCurveTo(x + opts.lookX, ey - 0.04 * H, x + ex - W * 0.105 + opts.lookX, ey);
    ctx.stroke();
  }
  // open smile
  const my = y + 0.27 * H;
  const p = new Path2D();
  p.moveTo(x - 0.1 * W + opts.lookX, my - 0.02 * H);
  p.quadraticCurveTo(x + opts.lookX, my + 0.01 * H, x + 0.1 * W + opts.lookX, my - 0.02 * H);
  p.quadraticCurveTo(x + opts.lookX, my + 0.15 * H, x - 0.1 * W + opts.lookX, my - 0.02 * H);
  p.closePath();
  shape(ctx, p, "#6b2632", ink * 0.6);
  void ink;
};

const grain = (ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, amount: number) => {
  const r = mulberry32(seed);
  const n = Math.floor((w * h) / 900);
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = 0.6 + r() * 1.6;
    ctx.fillStyle = r() < 0.5 ? `rgba(40,25,10,${amount * r()})` : `rgba(255,245,225,${amount * r()})`;
    ctx.fillRect(x, y, s * (w / 600), s * (w / 600));
  }
  // a few scratches
  ctx.strokeStyle = "rgba(255,248,230,0.35)";
  ctx.lineWidth = Math.max(1, w * 0.0025);
  for (let i = 0; i < 5; i++) {
    const x = r() * w;
    const y = r() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r() - 0.5) * w * 0.2, y + h * 0.1, x + (r() - 0.5) * w * 0.1, y + h * (0.1 + r() * 0.25));
    ctx.stroke();
  }
};

const border = (ctx: CanvasRenderingContext2D, w: number, h: number, bw: number, seed: number, deckle: boolean) => {
  // white border with slight wear; leaves the picture area untouched
  const r = mulberry32(seed);
  const p = new Path2D();
  if (deckle) {
    const n = 26;
    const pts: [number, number][] = [];
    const amp = bw * 0.18;
    for (let i = 0; i < n; i++) pts.push([(w * i) / n, amp * (i % 2 ? 1 : 0.2)]);
    for (let i = 0; i < n * 1.3; i++) pts.push([w - amp * (i % 2 ? 1 : 0.2), (h * i) / (n * 1.3)]);
    for (let i = 0; i < n; i++) pts.push([w - (w * i) / n, h - amp * (i % 2 ? 1 : 0.2)]);
    for (let i = 0; i < n * 1.3; i++) pts.push([amp * (i % 2 ? 1 : 0.2), h - (h * i) / (n * 1.3)]);
    p.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts) p.lineTo(q[0], q[1]);
    p.closePath();
  } else {
    p.rect(0, 0, w, h);
  }
  ctx.save();
  ctx.fillStyle = "#f3ede0";
  const inner = new Path2D();
  inner.rect(bw, bw, w - bw * 2, h - bw * 2);
  const ring = new Path2D();
  ring.addPath(p);
  ring.addPath(inner);
  ctx.fill(ring, "evenodd");
  // yellowed edges
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "rgba(190,160,100,0.18)");
  g.addColorStop(0.5, "rgba(190,160,100,0.0)");
  g.addColorStop(1, "rgba(170,130,80,0.25)");
  ctx.fillStyle = g;
  ctx.fill(ring, "evenodd");
  // dents and scuffs
  for (let i = 0; i < 14; i++) {
    const side = Math.floor(r() * 4);
    const t = r();
    const x = side === 0 ? t * w : side === 1 ? w - r() * bw : side === 2 ? t * w : r() * bw;
    const y = side === 0 ? r() * bw : side === 1 ? t * h : side === 2 ? h - r() * bw : t * h;
    ctx.fillStyle = `rgba(150,120,80,${0.08 + r() * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(x, y, bw * (0.1 + r() * 0.25), bw * (0.05 + r() * 0.1), r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // bent corner crease
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = Math.max(1, bw * 0.08);
  ctx.beginPath();
  ctx.moveTo(w - bw * 2.2, h);
  ctx.lineTo(w, h - bw * 2.0);
  ctx.stroke();
  ctx.strokeStyle = "rgba(120,90,60,0.25)";
  ctx.beginPath();
  ctx.moveTo(w - bw * 2.2 + 2, h);
  ctx.lineTo(w, h - bw * 2.0 + 2);
  ctx.stroke();
  // picture edge
  ctx.strokeStyle = "rgba(60,40,20,0.35)";
  ctx.lineWidth = Math.max(1, bw * 0.05);
  ctx.strokeRect(bw, bw, w - bw * 2, h - bw * 2);
  ctx.restore();
};

const ageFilm = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, sepia: number, seed: number) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalCompositeOperation = "color";
  ctx.fillStyle = `rgba(176,128,70,${sepia})`;
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgba(255,226,180,0.55)";
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = "rgba(70,50,30,0.35)"; // lifted, faded blacks
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = "source-over";
  const v = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  v.addColorStop(0, "rgba(60,35,15,0)");
  v.addColorStop(1, "rgba(60,35,15,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(x, y, w, h);
  ctx.translate(x, y);
  grain(ctx, w, h, seed, 0.16);
  ctx.restore();
};

// ------------------------------------------------------------ Margaret photo
export function drawPhotoMargaret(ctx: CanvasRenderingContext2D, w: number, h: number, inFrame = false): void {
  ctx.save();
  const bw = inFrame ? 0 : Math.min(w, h) * 0.065;
  const X = bw;
  const Y = bw;
  const iw = w - bw * 2;
  const ih = h - bw * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(X, Y, iw, ih);
  ctx.clip();
  ctx.translate(X, Y);
  const u = Math.min(iw, ih * 0.8) / 100; // design unit
  const ink = 0.55 * u;
  const cx = iw / 2;
  // back wall: mint with chrome stripe, window with blinds
  ctx.fillStyle = "#9fd2bf";
  ctx.fillRect(0, 0, iw, ih);
  ctx.fillStyle = "#e9e3d3";
  ctx.fillRect(0, ih * 0.08, iw, ih * 0.035);
  const win = new Path2D();
  win.rect(cx - 30 * u, ih * 0.14, 60 * u, ih * 0.28);
  shape(ctx, win, "#f5e6b8", ink);
  ctx.strokeStyle = "rgba(150,120,80,0.6)";
  ctx.lineWidth = 1.2 * u;
  for (let i = 1; i < 8; i++) {
    const yy = ih * 0.14 + (ih * 0.28 * i) / 8;
    ctx.beginPath();
    ctx.moveTo(cx - 30 * u, yy);
    ctx.lineTo(cx + 30 * u, yy);
    ctx.stroke();
  }
  // pendant lamp
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8 * u;
  ctx.beginPath();
  ctx.moveTo(cx + 34 * u, 0);
  ctx.lineTo(cx + 34 * u, ih * 0.1);
  ctx.stroke();
  const lamp = new Path2D();
  lamp.moveTo(cx + 26 * u, ih * 0.16);
  lamp.quadraticCurveTo(cx + 34 * u, ih * 0.06, cx + 42 * u, ih * 0.16);
  lamp.closePath();
  shape(ctx, lamp, "#e2463c", ink);
  // booth back (red vinyl, tufted)
  const booth = new Path2D();
  booth.roundRect(cx - 52 * u, ih * 0.36, 104 * u, ih * 0.5, 9 * u);
  shape(ctx, booth, "#d6453a", ink);
  ctx.strokeStyle = "rgba(120,20,20,0.45)";
  ctx.lineWidth = 1.2 * u;
  for (let i = 1; i < 6; i++) {
    const xx = cx - 52 * u + (104 * u * i) / 6;
    ctx.beginPath();
    ctx.moveTo(xx, ih * 0.39);
    ctx.lineTo(xx, ih * 0.6);
    ctx.stroke();
  }
  // ---- the couple
  const hW = 30 * u;
  const hY = ih * 0.47;
  const hx = cx - 17 * u; // young Harold (left)
  const mx = cx + 17 * u; // Margaret (right)
  // Harold body: green sweater over white collar
  const hb = new Path2D();
  hb.roundRect(hx - 19 * u, hY + 12 * u, 38 * u, 40 * u, 12 * u);
  shape(ctx, hb, "#4f8b5c", ink);
  const hcol = new Path2D();
  hcol.moveTo(hx - 7 * u, hY + 12 * u);
  hcol.lineTo(hx, hY + 22 * u);
  hcol.lineTo(hx + 7 * u, hY + 12 * u);
  hcol.closePath();
  shape(ctx, hcol, "#f6f0e0", ink * 0.7);
  // Margaret body: red polka-dot dress
  const mb = new Path2D();
  mb.roundRect(mx - 18 * u, hY + 12 * u, 36 * u, 40 * u, 12 * u);
  shape(ctx, mb, "#c8414a", ink);
  ctx.fillStyle = "#f7e7d7";
  const dr = mulberry32(51);
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(mx - 14 * u + dr() * 28 * u, hY + 16 * u + dr() * 30 * u, 1.4 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  // Margaret hair (back)
  blob(
    ctx,
    [
      [mx - 12 * u, hY - 2 * u, 9 * u],
      [mx + 12 * u, hY - 2 * u, 9 * u],
      [mx - 13 * u, hY + 8 * u, 7 * u],
      [mx + 13 * u, hY + 8 * u, 7 * u],
      [mx, hY - 11 * u, 14 * u],
    ],
    "#9b4a2c",
    ink,
  );
  // heads, tilted toward each other
  ctx.save();
  ctx.translate(hx, hY);
  ctx.rotate(0.1);
  shape(ctx, bean(0, 0, hW), "#f3c9a6", ink);
  // young Harold: dark quiff
  blob(
    ctx,
    [
      [-8 * u, -12 * u, 8 * u],
      [2 * u, -15 * u, 9 * u],
      [11 * u, -11 * u, 7 * u],
      [-13 * u, -5 * u, 4.5 * u],
    ],
    "#3a271d",
    ink,
  );
  smileFace(ctx, 0, 0, hW, ink, { glasses: true, lookX: 1 * u, happy: false });
  ctx.restore();
  ctx.save();
  ctx.translate(mx, hY + 1 * u);
  ctx.rotate(-0.12);
  shape(ctx, bean(0, 0, hW * 0.95), "#f6cfb0", ink);
  blob(
    ctx,
    [
      [-9 * u, -12 * u, 7 * u],
      [0, -14 * u, 8 * u],
      [9 * u, -12 * u, 7 * u],
    ],
    "#9b4a2c",
    ink,
  );
  smileFace(ctx, 0, 0, hW * 0.95, ink, { glasses: false, lookX: -1 * u, happy: true });
  // lipstick tint + flower in hair
  blob(ctx, [[10 * u, -14 * u, 3 * u]], "#f4e6c8", ink * 0.6);
  ctx.restore();
  // table with milkshake (two straws) and fries
  const table = new Path2D();
  table.rect(-5 * u, ih * 0.8, iw + 10 * u, ih * 0.3);
  shape(ctx, table, "#f0e9d8", ink);
  ctx.fillStyle = "#c9c3b1";
  ctx.fillRect(0, ih * 0.8 + 1.2 * u, iw, 2 * u);
  const glass = new Path2D();
  glass.moveTo(cx - 7 * u, ih * 0.64);
  glass.lineTo(cx + 7 * u, ih * 0.64);
  glass.lineTo(cx + 4 * u, ih * 0.8);
  glass.lineTo(cx - 4 * u, ih * 0.8);
  glass.closePath();
  ctx.lineWidth = 1.2 * u;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(cx - 2 * u, ih * 0.64);
  ctx.lineTo(cx - 9 * u, ih * 0.54);
  ctx.moveTo(cx + 2 * u, ih * 0.64);
  ctx.lineTo(cx + 8 * u, ih * 0.55);
  ctx.stroke();
  shape(ctx, glass, "#f4c6cf", ink);
  blob(ctx, [[cx - 3 * u, ih * 0.635, 4 * u], [cx + 3 * u, ih * 0.635, 4 * u]], "#fff6ec", ink * 0.6);
  blob(ctx, [[cx, ih * 0.6, 1.8 * u]], "#d23a3a", ink * 0.5);
  // hands on the table
  ctx.fillStyle = INK;
  for (const xx of [cx - 18 * u, cx + 16 * u]) {
    ctx.beginPath();
    ctx.arc(xx, ih * 0.79, 2.6 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // faded colour film look
  ageFilm(ctx, X, Y, iw, ih, inFrame ? 0.42 : 0.5, 1955);
  // light leak
  const lk = ctx.createRadialGradient(X + iw * 0.95, Y + ih * 0.05, 0, X + iw * 0.95, Y + ih * 0.05, iw * 0.6);
  lk.addColorStop(0, "rgba(255,190,120,0.35)");
  lk.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = lk;
  ctx.fillRect(X, Y, iw, ih);
  if (!inFrame) border(ctx, w, h, bw, 77, false);
  ctx.restore();
}

// ------------------------------------------------------------ War photo
export function drawPhotoWar(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  const bw = Math.min(w, h) * 0.08;
  const X = bw;
  const Y = bw;
  const iw = w - bw * 2;
  const ih = h - bw * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(X, Y, iw, ih);
  ctx.clip();
  ctx.translate(X, Y);
  const u = Math.min(iw, ih * 0.82) / 100;
  const ink = 0.6 * u;
  const cx = iw / 2;
  // studio backdrop
  const bg = ctx.createRadialGradient(cx, ih * 0.4, 5 * u, cx, ih * 0.45, ih * 0.7);
  bg.addColorStop(0, "#cfc6b2");
  bg.addColorStop(1, "#6f6656");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, iw, ih);
  // shoulders: olive uniform
  const hY = ih * 0.42;
  const body = new Path2D();
  body.moveTo(cx - 46 * u, ih + 5 * u);
  body.quadraticCurveTo(cx - 46 * u, hY + 30 * u, cx - 18 * u, hY + 24 * u);
  body.lineTo(cx + 18 * u, hY + 24 * u);
  body.quadraticCurveTo(cx + 46 * u, hY + 30 * u, cx + 46 * u, ih + 5 * u);
  body.closePath();
  shape(ctx, body, "#6f7445", ink);
  // shirt + tie
  const sh = new Path2D();
  sh.moveTo(cx - 12 * u, hY + 23 * u);
  sh.lineTo(cx, hY + 44 * u);
  sh.lineTo(cx + 12 * u, hY + 23 * u);
  sh.closePath();
  shape(ctx, sh, "#d9cfae", ink * 0.8);
  const tie = new Path2D();
  tie.moveTo(cx - 3 * u, hY + 27 * u);
  tie.lineTo(cx + 3 * u, hY + 27 * u);
  tie.lineTo(cx + 4 * u, hY + 46 * u);
  tie.lineTo(cx, hY + 50 * u);
  tie.lineTo(cx - 4 * u, hY + 46 * u);
  tie.closePath();
  shape(ctx, tie, "#5a5a36", ink * 0.7);
  // lapels
  for (const s of [-1, 1]) {
    const lp = new Path2D();
    lp.moveTo(cx + s * 12 * u, hY + 23 * u);
    lp.lineTo(cx + s * 2 * u, hY + 52 * u);
    lp.lineTo(cx + s * 20 * u, hY + 34 * u);
    lp.closePath();
    shape(ctx, lp, "#7b8150", ink * 0.8);
    blob(ctx, [[cx + s * 15 * u, hY + 33 * u, 2.4 * u]], "#d8c27a", ink * 0.5);
    // pocket + button
    const pk = new Path2D();
    pk.rect(cx + s * 24 * u - 7 * u, hY + 50 * u, 14 * u, 10 * u);
    shape(ctx, pk, "#727847", ink * 0.7);
    blob(ctx, [[cx + s * 24 * u, hY + 53 * u, 1.6 * u]], "#d8c27a", ink * 0.4);
  }
  // head
  const hW = 34 * u;
  shape(ctx, bean(cx, hY, hW), "#f1c8a6", ink);
  // ears
  for (const s of [-1, 1]) shape(ctx, ell(cx + s * hW * 0.5, hY + 2 * u, 3.4 * u, 5 * u), "#f1c8a6", ink);
  shape(ctx, bean(cx, hY, hW), "#f1c8a6", ink);
  // short hair at the temples, under the cap
  for (const s of [-1, 1]) {
    const hp = new Path2D();
    hp.moveTo(cx + s * 16.5 * u, hY - 12 * u);
    hp.quadraticCurveTo(cx + s * 17.5 * u, hY - 4 * u, cx + s * 15.5 * u, hY - 2 * u);
    hp.lineTo(cx + s * 13 * u, hY - 9 * u);
    hp.closePath();
    shape(ctx, hp, "#3a271d", ink * 0.6);
  }
  // garrison cap, tilted
  ctx.save();
  ctx.translate(cx + 2 * u, hY - 13 * u);
  ctx.rotate(-0.14);
  const cap = new Path2D();
  cap.moveTo(-17 * u, 3 * u);
  cap.quadraticCurveTo(-14 * u, -9 * u, 0, -9 * u);
  cap.quadraticCurveTo(15 * u, -9 * u, 18 * u, 3 * u);
  cap.quadraticCurveTo(0, 6 * u, -17 * u, 3 * u);
  cap.closePath();
  shape(ctx, cap, "#6f7445", ink);
  ctx.strokeStyle = "rgba(36,23,38,0.6)";
  ctx.lineWidth = 0.8 * u;
  ctx.beginPath();
  ctx.moveTo(-15 * u, 0);
  ctx.quadraticCurveTo(0, 2 * u, 16 * u, 0);
  ctx.stroke();
  blob(ctx, [[-9 * u, -1 * u, 1.8 * u]], "#d8c27a", ink * 0.4);
  ctx.restore();
  // face: proud, gentle
  const H = hW * 0.93;
  const ey = hY + 0.05 * H;
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  for (const s of [-1, 1]) {
    const ex = cx + s * hW * 0.14;
    ctx.beginPath();
    ctx.arc(ex, ey, hW * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = hW * 0.02;
    ctx.beginPath();
    ctx.arc(ex, ey, hW * 0.105, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = hW * 0.03;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ex - s * hW * 0.06, ey - 0.2 * H);
    ctx.quadraticCurveTo(ex + s * hW * 0.01, ey - 0.23 * H, ex + s * hW * 0.08, ey - 0.19 * H);
    ctx.stroke();
  }
  ctx.lineWidth = hW * 0.018;
  ctx.beginPath();
  ctx.moveTo(cx - hW * 0.035, ey);
  ctx.quadraticCurveTo(cx, ey - 0.04 * H, cx + hW * 0.035, ey);
  ctx.stroke();
  ctx.lineWidth = hW * 0.024;
  ctx.beginPath();
  ctx.moveTo(cx - hW * 0.08, hY + 0.26 * H);
  ctx.quadraticCurveTo(cx, hY + 0.32 * H, cx + hW * 0.08, hY + 0.25 * H);
  ctx.stroke();
  ctx.lineWidth = hW * 0.016;
  ctx.beginPath();
  ctx.moveTo(cx - hW * 0.02, hY + 0.12 * H);
  ctx.quadraticCurveTo(cx + hW * 0.01, hY + 0.17 * H, cx + hW * 0.025, hY + 0.13 * H);
  ctx.stroke();
  ctx.restore();
  // strong sepia + oval studio vignette
  ageFilm(ctx, X, Y, iw, ih, 0.85, 1944);
  ctx.save();
  ctx.beginPath();
  ctx.rect(X, Y, iw, ih);
  ctx.clip();
  const ov = ctx.createRadialGradient(X + iw / 2, Y + ih * 0.45, Math.min(iw, ih) * 0.38, X + iw / 2, Y + ih * 0.45, Math.max(iw, ih) * 0.62);
  ov.addColorStop(0, "rgba(242,232,210,0)");
  ov.addColorStop(1, "rgba(242,232,210,0.7)");
  ctx.fillStyle = ov;
  ctx.fillRect(X, Y, iw, ih);
  ctx.restore();
  border(ctx, w, h, bw, 31, true);
  ctx.restore();
}

// ------------------------------------------------------------ Danny photo
// A printed snapshot of Danny at 19: big squinting grin, freckles, sandy hair
// under a backwards cap, sunny lake behind. Warm, slightly faded print with a
// white border and "Danny, 19" written on the bottom margin. Any size/aspect
// (designed for 200..1400 px; portrait 4:5 is the hero framing).
export const drawPhotoDanny = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.save();
  const m = Math.min(w, h);
  const bw = m * 0.05;
  const bottom = Math.max(bw, h * (h >= w ? 0.14 : 0.12));
  const X = bw;
  const Y = bw;
  const iw = w - bw * 2;
  const ih = h - bw - bottom;
  // paper
  ctx.fillStyle = "#f7f3ea";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(X, Y, iw, ih);
  ctx.clip();
  ctx.translate(X, Y);
  const u = Math.min(iw, ih * 0.92) / 100;
  const ink = Math.max(0.8, 0.62 * u);
  const cx = iw * 0.5;

  // ---- background (soft focus)
  ctx.save();
  ctx.filter = `blur(${Math.max(0.5, 0.45 * u).toFixed(2)}px)`;
  const sky = ctx.createLinearGradient(0, 0, 0, ih * 0.62);
  sky.addColorStop(0, "#5fb0ea");
  sky.addColorStop(0.6, "#9fd6f4");
  sky.addColorStop(1, "#e6f4f0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, iw, ih);
  // fluffy clouds
  const cloud = (x: number, y: number, k: number) => {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (const [dx, dy, r] of [
      [0, 0, 7],
      [7, -3, 8],
      [15, 0, 6.5],
      [7, 3, 6],
    ]) {
      ctx.beginPath();
      ctx.arc(x + dx * u * k, y + dy * u * k, r * u * k, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  cloud(iw * 0.08, ih * 0.14, 1.1);
  cloud(iw * 0.62, ih * 0.27, 0.8);
  // far hills
  ctx.fillStyle = "#7fb7a4";
  ctx.beginPath();
  ctx.moveTo(0, ih * 0.6);
  ctx.bezierCurveTo(iw * 0.2, ih * 0.5, iw * 0.35, ih * 0.56, iw * 0.55, ih * 0.53);
  ctx.bezierCurveTo(iw * 0.75, ih * 0.5, iw * 0.9, ih * 0.55, iw, ih * 0.52);
  ctx.lineTo(iw, ih * 0.66);
  ctx.lineTo(0, ih * 0.66);
  ctx.fill();
  // lake with sparkles
  const lake = ctx.createLinearGradient(0, ih * 0.6, 0, ih * 0.74);
  lake.addColorStop(0, "#5aa9d8");
  lake.addColorStop(1, "#8fd0ec");
  ctx.fillStyle = lake;
  ctx.fillRect(0, ih * 0.6, iw, ih * 0.14);
  const rs = mulberry32(19);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = rs() * iw;
    const y = ih * (0.62 + rs() * 0.11);
    ctx.lineWidth = Math.max(0.6, u * (0.4 + rs() * 0.5));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + u * (2 + rs() * 4), y);
    ctx.stroke();
  }
  // trees, left and right
  const tree = (x: number, y: number, k: number, col: string) => {
    ctx.fillStyle = "#6b4a32";
    ctx.fillRect(x - 1.2 * u * k, y, 2.4 * u * k, 12 * u * k);
    ctx.fillStyle = col;
    for (const [dx, dy, r] of [
      [0, -6, 9],
      [-6, 0, 7],
      [6, 0, 7],
      [0, 3, 7],
    ]) {
      ctx.beginPath();
      ctx.arc(x + dx * u * k, y + dy * u * k, r * u * k, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  tree(iw * 0.06, ih * 0.52, 1.5, "#4f8f4a");
  tree(iw * 0.95, ih * 0.5, 1.7, "#468546");
  tree(iw * 0.83, ih * 0.58, 1.0, "#5c9c50");
  // sunny grass
  const grass = ctx.createLinearGradient(0, ih * 0.72, 0, ih);
  grass.addColorStop(0, "#9cc95a");
  grass.addColorStop(1, "#6fa443");
  ctx.fillStyle = grass;
  ctx.fillRect(0, ih * 0.73, iw, ih * 0.3);
  ctx.restore();

  // ---- Danny
  const hW = 46 * u;
  const H = hW * 0.93;
  const hx = cx + 1 * u;
  const hy = ih * 0.42;
  const skin = "#f2c39c";
  const hair = "#d9a957";
  const capC = "#2d5aa0";
  // body: open red flannel over a white tee
  const by = hy + H * 0.5;
  const body = new Path2D();
  body.moveTo(cx - 44 * u, ih + 2 * u);
  body.bezierCurveTo(cx - 44 * u, by + 14 * u, cx - 30 * u, by + 4 * u, cx - 12 * u, by + 2 * u);
  body.lineTo(cx + 12 * u, by + 2 * u);
  body.bezierCurveTo(cx + 30 * u, by + 4 * u, cx + 44 * u, by + 14 * u, cx + 44 * u, ih + 2 * u);
  body.closePath();
  shape(ctx, body, "#c9473f", ink);
  ctx.save();
  ctx.clip(body);
  ctx.strokeStyle = "rgba(60,20,30,0.35)";
  for (let i = -10; i <= 10; i++) {
    ctx.lineWidth = i % 3 === 0 ? 2.2 * u : 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(cx + i * 5 * u, by);
    ctx.lineTo(cx + i * 5 * u, ih);
    ctx.stroke();
  }
  for (let j = 0; j < 12; j++) {
    const yy = by + j * 5 * u;
    ctx.lineWidth = j % 3 === 0 ? 2.2 * u : 0.8 * u;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(iw, yy);
    ctx.stroke();
  }
  ctx.restore();
  // white tee in the opening
  const tee = new Path2D();
  tee.moveTo(cx - 13 * u, by + 2 * u);
  tee.lineTo(cx + 13 * u, by + 2 * u);
  tee.lineTo(cx + 16 * u, ih + 2 * u);
  tee.lineTo(cx - 16 * u, ih + 2 * u);
  tee.closePath();
  shape(ctx, tee, "#f6f2e9", ink * 0.8);
  // collar flaps
  for (const k of [-1, 1]) {
    const f = new Path2D();
    f.moveTo(cx + k * 9 * u, by + 1 * u);
    f.lineTo(cx + k * 21 * u, by + 3 * u);
    f.lineTo(cx + k * 14 * u, by + 15 * u);
    f.closePath();
    shape(ctx, f, "#d65a50", ink * 0.8);
  }
  // neck
  const neck = new Path2D();
  neck.roundRect(hx - 8 * u, hy + H * 0.3, 16 * u, 14 * u, 4 * u);
  shape(ctx, neck, mix2(skin, "#c98a62", 0.25), ink * 0.8);
  ctx.fillStyle = "#f6f2e9";
  ctx.beginPath();
  ctx.ellipse(hx, by + 2.5 * u, 10 * u, 3.4 * u, 0, 0, Math.PI);
  ctx.fill();

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.07);
  // cap brim (backwards: sticks out behind the head, peeks up-right)
  const brim = new Path2D();
  brim.moveTo(6 * u, -H * 0.5);
  brim.quadraticCurveTo(22 * u, -H * 0.78, 34 * u, -H * 0.66);
  brim.quadraticCurveTo(26 * u, -H * 0.52, 12 * u, -H * 0.42);
  brim.closePath();
  shape(ctx, brim, "#244a86", ink);
  // ears
  for (const k of [-1, 1]) shape(ctx, ell(k * hW * 0.5, 0.05 * H, 4.2 * u, 6 * u), skin, ink);
  // hair tufts at the sides
  blob(ctx, [[-hW * 0.47, -0.2 * H, 5 * u], [-hW * 0.5, -0.06 * H, 3.6 * u]], hair, ink);
  blob(ctx, [[hW * 0.47, -0.2 * H, 5 * u], [hW * 0.5, -0.06 * H, 3.6 * u]], hair, ink);
  // head
  shape(ctx, bean(0, 0, hW), skin, ink * 1.1);
  // sun-kissed cheeks
  for (const k of [-1, 1]) {
    const g = ctx.createRadialGradient(k * hW * 0.25, 0.17 * H, 0, k * hW * 0.25, 0.17 * H, hW * 0.13);
    g.addColorStop(0, "rgba(240,110,100,0.55)");
    g.addColorStop(1, "rgba(240,110,100,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(k * hW * 0.25, 0.17 * H, hW * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  // cap dome (backwards) with the snapback opening showing a tuft of hair
  const dome = new Path2D();
  dome.moveTo(-hW * 0.53, -0.16 * H);
  dome.bezierCurveTo(-hW * 0.54, -0.72 * H, hW * 0.54, -0.72 * H, hW * 0.53, -0.16 * H);
  dome.quadraticCurveTo(0, -0.26 * H, -hW * 0.53, -0.16 * H);
  dome.closePath();
  shape(ctx, dome, capC, ink);
  ctx.save();
  ctx.clip(dome);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.ellipse(-hW * 0.18, -0.5 * H, hW * 0.2, 0.08 * H, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // seam + button
  ctx.strokeStyle = "rgba(20,20,40,0.5)";
  ctx.lineWidth = 0.6 * u;
  ctx.beginPath();
  ctx.moveTo(0, -0.62 * H);
  ctx.quadraticCurveTo(-2 * u, -0.4 * H, 0, -0.27 * H);
  ctx.stroke();
  blob(ctx, [[0, -0.63 * H, 1.6 * u]], capC, ink * 0.7);
  // snapback opening + strap
  const gap = new Path2D();
  gap.moveTo(-8 * u, -0.2 * H);
  gap.quadraticCurveTo(0, -0.42 * H, 8 * u, -0.2 * H);
  gap.closePath();
  shape(ctx, gap, hair, ink * 0.8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = ink * 0.8;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 2.5 * u, -0.37 * H);
    ctx.quadraticCurveTo(k * 4.5 * u, -0.29 * H, k * 3 * u, -0.22 * H);
    ctx.stroke();
  }
  ctx.fillStyle = "#e8e2d6";
  ctx.fillRect(-9 * u, -0.215 * H, 18 * u, 1.6 * u);
  // fringe wisps under the cap
  blob(ctx, [[-14 * u, -0.17 * H, 3.2 * u], [-8 * u, -0.15 * H, 2.6 * u], [12 * u, -0.17 * H, 3 * u]], hair, ink * 0.8);
  // brows: raised, happy
  ctx.strokeStyle = mix2(hair, "#6b4a2a", 0.5);
  ctx.lineCap = "round";
  ctx.lineWidth = 1.8 * u;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 3.5 * u, -0.11 * H);
    ctx.quadraticCurveTo(k * 8.5 * u, -0.17 * H, k * 13 * u, -0.11 * H);
    ctx.stroke();
  }
  // eyes: squeezed by the grin
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9 * u;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 4 * u, 0.02 * H);
    ctx.quadraticCurveTo(k * 8.5 * u, -0.06 * H, k * 13 * u, 0.02 * H);
    ctx.stroke();
    // laugh crinkle
    ctx.lineWidth = 0.7 * u;
    ctx.beginPath();
    ctx.moveTo(k * 14.5 * u, 0.0);
    ctx.lineTo(k * 16.5 * u, -0.02 * H);
    ctx.moveTo(k * 14.5 * u, 0.04 * H);
    ctx.lineTo(k * 16.8 * u, 0.05 * H);
    ctx.stroke();
    ctx.lineWidth = 1.9 * u;
  }
  // nose
  ctx.lineWidth = 1.1 * u;
  ctx.beginPath();
  ctx.moveTo(-2 * u, 0.12 * H);
  ctx.quadraticCurveTo(0.5 * u, 0.17 * H, 2.5 * u, 0.12 * H);
  ctx.stroke();
  // freckles
  const fr = mulberry32(1999);
  ctx.fillStyle = "rgba(170,92,52,0.75)";
  for (let i = 0; i < 26; i++) {
    const k = i % 2 ? 1 : -1;
    const fx = k * (3 + fr() * 12) * u;
    const fy = (0.07 + fr() * 0.12) * H;
    ctx.beginPath();
    ctx.arc(fx, fy, (0.35 + fr() * 0.3) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  // big open grin: teeth + tongue
  const my = 0.22 * H;
  const grin = new Path2D();
  grin.moveTo(-12 * u, my);
  grin.quadraticCurveTo(0, my + 3 * u, 12 * u, my);
  grin.quadraticCurveTo(11 * u, my + 14 * u, 0, my + 14.5 * u);
  grin.quadraticCurveTo(-11 * u, my + 14 * u, -12 * u, my);
  grin.closePath();
  shape(ctx, grin, "#6b2632", ink * 0.9);
  ctx.save();
  ctx.clip(grin);
  ctx.fillStyle = "#fffdf6";
  ctx.beginPath();
  ctx.moveTo(-12 * u, my - 1 * u);
  ctx.quadraticCurveTo(0, my + 2 * u, 12 * u, my - 1 * u);
  ctx.lineTo(12 * u, my + 4 * u);
  ctx.quadraticCurveTo(0, my + 6.5 * u, -12 * u, my + 4 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e0707a";
  ctx.beginPath();
  ctx.ellipse(1 * u, my + 14 * u, 7 * u, 5 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // dimples
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8 * u;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 13.5 * u, my - 2 * u);
    ctx.quadraticCurveTo(k * 15 * u, my, k * 13.8 * u, my + 2 * u);
    ctx.stroke();
  }
  ctx.restore();

  // thumbs up
  const tx = cx - 27 * u;
  const ty = ih * 0.86;
  const arm = new Path2D();
  arm.moveTo(tx - 9 * u, ih + 2 * u);
  arm.lineTo(tx - 6 * u, ty + 4 * u);
  arm.lineTo(tx + 6 * u, ty + 4 * u);
  arm.lineTo(tx + 9 * u, ih + 2 * u);
  arm.closePath();
  shape(ctx, arm, "#c9473f", ink);
  const fist = new Path2D();
  fist.roundRect(tx - 7.5 * u, ty - 6 * u, 15 * u, 12 * u, 4.5 * u);
  shape(ctx, fist, skin, ink);
  const thumb = new Path2D();
  thumb.roundRect(tx - 2.6 * u, ty - 15 * u, 5.4 * u, 11 * u, 2.7 * u);
  shape(ctx, thumb, skin, ink);
  ctx.strokeStyle = "rgba(36,23,38,0.6)";
  ctx.lineWidth = 0.6 * u;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(tx - 6.5 * u, ty - 5 * u + i * 2.7 * u);
    ctx.lineTo(tx + 3 * u, ty - 5 * u + i * 2.7 * u);
    ctx.stroke();
  }

  // ---- summer-afternoon print look: warm, a touch faded, sun flare
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255,190,110,0.35)";
  ctx.fillRect(0, 0, iw, ih);
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = "rgba(70,50,35,0.12)";
  ctx.fillRect(0, 0, iw, ih);
  const sun = ctx.createRadialGradient(iw * 0.9, ih * 0.06, 0, iw * 0.9, ih * 0.06, iw * 0.75);
  sun.addColorStop(0, "rgba(255,246,214,0.95)");
  sun.addColorStop(0.18, "rgba(255,220,150,0.45)");
  sun.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, iw, ih);
  // lens flare dots along the diagonal
  for (const [t, r, a] of [
    [0.32, 3.5, 0.18],
    [0.5, 6, 0.12],
    [0.62, 2.4, 0.2],
  ] as [number, number, number][]) {
    ctx.fillStyle = `rgba(255,236,190,${a})`;
    ctx.beginPath();
    ctx.arc(iw * (0.9 - 0.9 * t), ih * (0.06 + 0.8 * t), r * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  const vg = ctx.createRadialGradient(iw / 2, ih * 0.5, Math.min(iw, ih) * 0.35, iw / 2, ih * 0.5, Math.max(iw, ih) * 0.75);
  vg.addColorStop(0, "rgba(70,40,20,0)");
  vg.addColorStop(1, "rgba(70,40,20,0.28)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, iw, ih);
  grain(ctx, iw, ih, 2019, 0.07);
  ctx.restore();

  // ---- print edge + wear
  ctx.strokeStyle = "rgba(60,40,20,0.3)";
  ctx.lineWidth = Math.max(1, bw * 0.05);
  ctx.strokeRect(X, Y, iw, ih);
  const yel = ctx.createLinearGradient(0, 0, w, h);
  yel.addColorStop(0, "rgba(200,170,110,0.12)");
  yel.addColorStop(0.5, "rgba(200,170,110,0)");
  yel.addColorStop(1, "rgba(180,140,90,0.18)");
  ctx.fillStyle = yel;
  ctx.fillRect(0, 0, w, h);
  // handwriting on the bottom margin
  const fs = Math.max(9, bottom * 0.46);
  ctx.font = FONT(fs);
  ctx.fillStyle = "#24479a";
  ctx.textBaseline = "middle";
  const ty2 = Y + ih + bottom * 0.52;
  const label = "Danny, 19";
  ctx.fillText(label, X + bw * 0.6, ty2);
  const lw = ctx.measureText(label).width;
  const hx2 = X + bw * 0.6 + lw + fs * 0.55;
  const k = fs * 0.32;
  ctx.beginPath();
  ctx.moveTo(hx2, ty2 + k * 0.9);
  ctx.bezierCurveTo(hx2 - k * 1.4, ty2, hx2 - k * 0.6, ty2 - k * 1.1, hx2, ty2 - k * 0.35);
  ctx.bezierCurveTo(hx2 + k * 0.6, ty2 - k * 1.1, hx2 + k * 1.4, ty2, hx2, ty2 + k * 0.9);
  ctx.fillStyle = "#c8424f";
  ctx.fill();
  ctx.restore();
};

const mix2 = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
