// Hand props drawn in design px (anchor already converted), sized in metres.
import { INK, Pen, type Pt, drawTwinkle, ellipse, mix, poly, rgba, roundRect, shadeOf } from "./pen";
import type { PropR } from "./poses";
import { drawPhotoMargaret, drawPhotoWar } from "./inserts";
import type { CharId } from "./types";

const PPM = 470;
const M = (m: number) => m * PPM;

const BOX_TOP = "#f6eedf";
const BOX_SIDE = "#d7ae7b";
const RED = "#d83a30";

const pizzaBox = (pen: Pen, x: number, y: number, w: number) => {
  const d = w * 0.3; // visible top depth
  const th = w * 0.15; // front face height
  const inset = w * 0.1;
  const top = poly([
    [x - w / 2, y],
    [x + w / 2, y],
    [x + w / 2 - inset, y - d],
    [x - w / 2 + inset, y - d],
  ]);
  const front = poly([
    [x - w / 2, y],
    [x + w / 2, y],
    [x + w / 2, y + th],
    [x - w / 2, y + th],
  ]);
  pen.shape(front, BOX_SIDE, { shade: shadeOf(BOX_SIDE), sh: 3, ink: 4.6 });
  pen.shape(top, BOX_TOP, { shade: mix(BOX_TOP, "#cdbfae", 0.6), sh: 4, ink: 4.6 });
  // red stripe on the front face + vent holes
  pen.ctx.fillStyle = RED;
  pen.ctx.fillRect(x - w / 2 + 3, y + th * 0.38, w - 6, th * 0.26);
  // slice icon on the lid
  const cx = x;
  const cy = y - d * 0.5;
  const s = w * 0.11;
  const tri = poly([
    [cx - s, cy - s * 0.55],
    [cx + s, cy - s * 0.55],
    [cx, cy + s * 0.7],
  ]);
  pen.shape(tri, RED, { ink: 2.6, heavy: 0.3 });
  pen.line([[cx - s * 1.05, cy - s * 0.62], [cx + s * 1.05, cy - s * 0.62]], 3.2, "#9c2a22");
  pen.dot(cx - s * 0.3, cy - s * 0.2, s * 0.16, BOX_TOP);
  pen.dot(cx + s * 0.25, cy - s * 0.05, s * 0.14, BOX_TOP);
  pen.dot(cx, cy + s * 0.3, s * 0.12, BOX_TOP);
};

const slice = (pen: Pen, x: number, y: number, rot: number, data: number) => {
  // data: 1 = bitten tip; >=10: (data-10) pepperoni removed
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const len = M(0.17);
  const half = M(0.06);
  const bitten = data === 1;
  const removed = data >= 10 ? data - 10 : 0;
  // tip points along +x
  const body = new Path2D();
  body.moveTo(-len * 0.35, -half);
  if (bitten) {
    body.lineTo(len * 0.42, -half * 0.18);
    body.arc(len * 0.5, 0, half * 0.24, -Math.PI * 0.7, Math.PI * 0.7, true);
    body.lineTo(-len * 0.35, half);
  } else {
    body.lineTo(len * 0.62, 0);
    body.lineTo(-len * 0.35, half);
  }
  body.closePath();
  pen.shape(body, "#f6c34f", { shade: "#e3a33c", sh: 3, ink: 4.2 });
  // crust
  const crust = roundRect(-len * 0.42, -half * 1.12, len * 0.14, half * 2.24, 5);
  pen.shape(crust, "#d99a52", { shade: "#b97a3c", sh: 2, ink: 4.2 });
  // pepperoni
  const peps: Pt[] = [
    [-len * 0.12, -half * 0.42],
    [len * 0.02, half * 0.38],
    [len * 0.22, -half * 0.08],
    [-len * 0.16, half * 0.45],
  ];
  peps.forEach((q, i) => {
    if (i < removed) {
      pen.dot(q[0], q[1], M(0.016), "#e7a64a");
      return;
    }
    pen.shape(ellipse(q[0], q[1], M(0.017), M(0.017)), "#c8392f", { ink: 2.6, heavy: 0.3 });
    pen.dot(q[0] - 2, q[1] - 1.5, 1.6, "#8f2620");
    pen.dot(q[0] + 2.5, q[1] + 2, 1.3, "#8f2620");
  });
  c.restore();
};

const paper = (pen: Pen, x: number, y: number, w: number, h: number, rot: number, lines: number, back: boolean) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const p = new Path2D();
  p.moveTo(-w / 2, -h / 2);
  p.quadraticCurveTo(0, -h / 2 - 4, w / 2, -h / 2 + 2);
  p.lineTo(w / 2 + 2, h / 2);
  p.quadraticCurveTo(0, h / 2 + 5, -w / 2, h / 2 - 1);
  p.closePath();
  pen.shape(p, "#fbf3e1", { shade: "#e7dcc6", sh: 4, ink: 4 });
  // fold crease
  pen.line([[-w / 2 + 2, -h / 6], [w / 2, -h / 6 + 2]], 1.6, rgba(INK, 0.25));
  pen.line([[-w / 2 + 2, h / 6], [w / 2, h / 6 + 1]], 1.6, rgba(INK, 0.25));
  for (let i = 0; i < lines; i++) {
    const ly = -h / 2 + h * 0.14 + i * (h * 0.72) / Math.max(1, lines - 1);
    const len = w * (i === lines - 1 ? 0.4 : 0.72 - (i % 3) * 0.08);
    const pts: Pt[] = [];
    for (let k = 0; k <= 8; k++) {
      const tx = -w * 0.38 + (len * k) / 8;
      pts.push([back ? -tx : tx, ly + Math.sin(k * 2.1 + i) * 1.3]);
    }
    pen.line(pts, 2, back ? rgba("#2c4f9c", 0.22) : "#2c4f9c", true);
  }
  c.restore();
};

// ------------------------------------------------------------ phone
// mode 0: back (case), 1: lit screen (HDR glow recorded), 2: dark screen
export const PHONE_W_M = 0.1;
export const PHONE_H_M = 0.2;
const phone = (pen: Pen, x: number, y: number, rot: number, mode: number, sq: number, sqy: number, s: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, sqy);
  const w = M(PHONE_W_M) * s;
  const h = M(PHONE_H_M) * s;
  const r = w * 0.2;
  if (mode === 1) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, h * 0.95);
    g.addColorStop(0, "rgba(205,234,255,0.5)");
    g.addColorStop(1, "rgba(205,234,255,0)");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, w * 1.7, h * 0.95, 0, 0, Math.PI * 2);
    c.fill();
  }
  const body = roundRect(-w / 2, -h / 2, w, h, r);
  if (mode === 0) {
    const caseC = ch === "martha" ? "#e9907f" : ch === "leo" || ch === "leokid" ? "#33394a" : "#3a3542";
    pen.shape(body, caseC, { shade: shadeOf(caseC), sh: 3, ink: 4.2 });
    const cam = roundRect(-w * 0.36, -h * 0.44, w * 0.36, w * 0.4, w * 0.1);
    pen.shape(cam, mix(caseC, "#000000", 0.35), { ink: 2.4, heavy: 0.3 });
    pen.dot(-w * 0.18, -h * 0.44 + w * 0.12, w * 0.07, "#15131a");
    pen.dot(-w * 0.18, -h * 0.44 + w * 0.28, w * 0.07, "#15131a");
    if (ch === "martha") {
      // a little heart sticker
      const hx = w * 0.08;
      const hy = h * 0.12;
      const k = w * 0.13;
      const heart = new Path2D();
      heart.moveTo(hx, hy + k * 0.9);
      heart.bezierCurveTo(hx - k * 1.4, hy, hx - k * 0.6, hy - k * 1.1, hx, hy - k * 0.35);
      heart.bezierCurveTo(hx + k * 0.6, hy - k * 1.1, hx + k * 1.4, hy, hx, hy + k * 0.9);
      pen.shape(heart, "#fff3f0", { ink: 2.2, heavy: 0.3 });
    }
    // rim highlight
    pen.line([[-w * 0.38, -h * 0.3], [-w * 0.38, h * 0.3]], 1.8, rgba("#ffffff", 0.35));
  } else {
    pen.shape(body, "#232028", { ink: 4.2 });
    const sx = -w / 2 + w * 0.08;
    const sy = -h / 2 + w * 0.09;
    const sw = w * 0.84;
    const sh = h - w * 0.18;
    const scr = roundRect(sx, sy, sw, sh, r * 0.6);
    if (mode === 1) {
      const g = c.createLinearGradient(0, sy, 0, sy + sh);
      g.addColorStop(0, "#f7fcff");
      g.addColorStop(1, "#d6ecff");
      c.fillStyle = g;
      c.fill(scr);
      c.save();
      c.clip(scr);
      c.fillStyle = "#e3eef8";
      c.fillRect(sx, sy, sw, sh * 0.12);
      // chat bubbles (incoming grey, outgoing blue) + typing blink
      const bub = (bx: number, by: number, bw: number, col: string) => {
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(bx, by, bw, sh * 0.075, sh * 0.035);
        c.fill();
      };
      bub(sx + sw * 0.38, sy + sh * 0.2, sw * 0.52, "#6fb2ff");
      bub(sx + sw * 0.3, sy + sh * 0.31, sw * 0.6, "#6fb2ff");
      bub(sx + sw * 0.38, sy + sh * 0.45, sw * 0.52, "#6fb2ff");
      bub(sx + sw * 0.1, sy + sh * 0.58, sw * 0.5, "#cfd6de");
      if (Math.floor(frame / 8) % 2 === 0) {
        c.fillStyle = "#4a90e2";
        c.fillRect(sx + sw * 0.16, sy + sh * 0.86, sw * 0.02 + 1, sh * 0.06);
      }
      c.fillStyle = "#c9d4df";
      c.fillRect(sx, sy + sh * 0.84, sw, 1.2);
      c.restore();
      pen.recordGlow(sx + sw / 2, sy + sh / 2, sw, sh);
    } else {
      c.fillStyle = "#121117";
      c.fill(scr);
      c.save();
      c.clip(scr);
      c.fillStyle = "rgba(255,255,255,0.1)";
      c.beginPath();
      c.moveTo(sx, sy + sh * 0.25);
      c.lineTo(sx + sw, sy);
      c.lineTo(sx + sw, sy + sh * 0.18);
      c.lineTo(sx, sy + sh * 0.45);
      c.closePath();
      c.fill();
      c.restore();
    }
  }
  c.restore();
};

// ------------------------------------------------------------ bouquet
const bloom = (pen: Pen, x: number, y: number, r: number, petal: string, centre: string, n: number, rot: number) => {
  const circ: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    circ.push([x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.48]);
  }
  pen.blob(circ, petal, { shade: shadeOf(petal, 0.6), sh: r * 0.25, ink: 3.2 });
  pen.shape(ellipse(x, y, r * 0.3, r * 0.3), centre, { ink: 2.4, heavy: 0.3 });
};

const flowers = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const u = M(0.01) * s; // 1 cm
  const paper = "#efd2b0";
  // back of the wrapper
  const back = poly([
    [-13 * u, -12 * u],
    [13 * u, -12 * u],
    [2.5 * u, 15 * u],
    [-2.5 * u, 15 * u],
  ]);
  pen.shape(back, shadeOf(paper, 0.7), { ink: 3.6 });
  // leaves
  const leaf = "#5e9a4c";
  for (const [lx, ly, a] of [
    [-11, -16, -0.9],
    [11, -17, 0.9],
    [-4, -24, -0.3],
    [6, -25, 0.4],
  ] as [number, number, number][]) {
    pen.shape(ellipse(lx * u, ly * u, 2.6 * u, 6.5 * u, a), leaf, { shade: shadeOf(leaf), sh: 2, ink: 3 });
  }
  // blooms
  bloom(pen, -6 * u, -17 * u, 6.2 * u, "#f4b6c4", "#f3d36b", 6, 0.2);
  bloom(pen, 6 * u, -18 * u, 6.4 * u, "#ffffff", "#f2c94c", 8, 0.0);
  bloom(pen, 0, -24 * u, 5.8 * u, "#ee7d72", "#ffd57a", 5, 0.5);
  bloom(pen, -10 * u, -10 * u, 4.6 * u, "#f6e27a", "#d9893a", 6, 0.1);
  bloom(pen, 10 * u, -10 * u, 4.6 * u, "#c3aee8", "#f6e27a", 6, 0.3);
  // baby's breath dots
  for (const [dx, dy] of [
    [-13, -20],
    [13, -22],
    [-2, -30],
    [3, -12],
  ]) {
    pen.dot(dx * u, dy * u, 1.4 * u, "#fffaf0");
  }
  // front of the wrapper (folded kraft paper) + ribbon
  const front = new Path2D();
  front.moveTo(-14 * u, -8 * u);
  front.quadraticCurveTo(-4 * u, -4 * u, 3 * u, -10 * u);
  front.lineTo(2.5 * u, 15 * u);
  front.lineTo(-2.5 * u, 15 * u);
  front.closePath();
  pen.shape(front, paper, { shade: shadeOf(paper, 0.7), sh: 3, ink: 3.6 });
  const front2 = new Path2D();
  front2.moveTo(14 * u, -7 * u);
  front2.quadraticCurveTo(6 * u, -3 * u, 1 * u, -6 * u);
  front2.lineTo(-1 * u, 15 * u);
  front2.lineTo(2.5 * u, 15 * u);
  front2.closePath();
  pen.shape(front2, mix(paper, "#ffffff", 0.25), { ink: 3.6 });
  const rib = "#d9576c";
  pen.shape(ellipse(-3.2 * u, 6 * u, 3.4 * u, 1.8 * u, 0.4), rib, { ink: 2.6 });
  pen.shape(ellipse(3.2 * u, 6 * u, 3.4 * u, 1.8 * u, -0.4), rib, { ink: 2.6 });
  pen.line([[-1 * u, 7 * u], [-3 * u, 12 * u]], 2.6, rib);
  pen.line([[1 * u, 7 * u], [3.5 * u, 11.5 * u]], 2.6, rib);
  pen.shape(ellipse(0, 6 * u, 1.6 * u, 1.6 * u), mix(rib, "#000000", 0.15), { ink: 2.2 });
  c.restore();
};

// ------------------------------------------------------------ fork (with a bite)
const fork = (pen: Pen, x: number, y: number, rot: number, bite: boolean) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const u = M(0.01);
  const steel = "#d7dbe2";
  pen.tube([[-14 * u, 0], [2 * u, 0]], 1.6 * u, steel, 2);
  const head = roundRect(1 * u, -2 * u, 4 * u, 4 * u, 1.2 * u);
  pen.shape(head, steel, { ink: 2.4, heavy: 0.3 });
  for (const ty of [-1.5, -0.5, 0.5, 1.5]) pen.line([[4 * u, ty * u], [8.5 * u, ty * u]], 0.7 * u, INK);
  if (bite) {
    pen.blob([[7 * u, -1 * u, 2.4 * u], [8.5 * u, 1 * u, 2 * u]], "#e7a04a", { shade: "#c97f32", sh: 2, ink: 2.6 });
    pen.dot(8 * u, -1.6 * u, 1 * u, "#6aa04a");
  }
  c.restore();
};


// ============================================================ The Invisible Robber
const LEMON = "#ffd93a";
const LEMON_SH = "#eeb021";
const PITH = "#fff6c9";
const PULP = "#ffe46a";

const lemonPath = (a: number, b: number) => {
  const p = new Path2D();
  p.moveTo(-a * 1.14, 0);
  p.bezierCurveTo(-a * 0.95, -b * 0.36, -a * 0.75, -b * 1.02, 0, -b);
  p.bezierCurveTo(a * 0.75, -b * 1.02, a * 0.95, -b * 0.36, a * 1.14, 0);
  p.bezierCurveTo(a * 0.95, b * 0.36, a * 0.75, b * 1.02, 0, b);
  p.bezierCurveTo(-a * 0.75, b * 1.02, -a * 0.95, b * 0.36, -a * 1.14, 0);
  p.closePath();
  return p;
};

const lemon = (pen: Pen, x: number, y: number, rot: number, s: number, leaf: boolean) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const a = M(0.064) * s;
  const b = M(0.046) * s;
  if (leaf) {
    const lf = "#5aa04a";
    pen.shape(ellipse(a * 0.75, -b * 1.05, a * 0.42, b * 0.24, -0.5), lf, { shade: shadeOf(lf), sh: 2, ink: 3.2 });
    pen.line([[a * 0.42, -b * 0.85], [a * 1.08, -b * 1.25]], 1.6, rgba(INK, 0.5));
  }
  pen.shape(lemonPath(a, b), LEMON, { shade: LEMON_SH, sh: b * 0.38, ink: 4.2 });
  // dimpled skin
  const dots: Pt[] = [
    [-0.5, -0.2],
    [-0.2, 0.35],
    [0.15, -0.05],
    [0.45, 0.3],
    [0.3, -0.5],
    [-0.35, 0.6],
    [0.6, -0.1],
  ];
  for (const [u, v] of dots) pen.dot(u * a, v * b, 0.06 * b, rgba("#c98f12", 0.45));
  c.fillStyle = rgba("#ffffff", 0.85);
  c.beginPath();
  c.ellipse(-a * 0.32, -b * 0.48, a * 0.3, b * 0.15, -0.2, 0, Math.PI * 2);
  c.fill();
  pen.dot(-a * 0.66, -b * 0.3, b * 0.08, "#ffffff");
  pen.dot(-a * 1.12, 0, 2.2, INK);
  pen.dot(a * 1.12, 0, 2.2, INK);
  c.restore();
};

// data 0: dome / rind (cut edge along local +y bottom); 1: cut face (wheel)
const lemonHalf = (pen: Pen, x: number, y: number, rot: number, s: number, mode: number, sq: number, sqy: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, sqy);
  const a = M(0.062) * s;
  const b = M(0.05) * s;
  if (mode === 0) {
    const dome = new Path2D();
    dome.moveTo(-a, 0);
    dome.bezierCurveTo(-a, -b * 0.9, -a * 0.5, -b * 1.25, 0, -b * 1.25);
    dome.bezierCurveTo(a * 0.5, -b * 1.25, a, -b * 0.9, a, 0);
    dome.closePath();
    pen.shape(dome, LEMON, { shade: LEMON_SH, sh: b * 0.35, ink: 4 });
    // cut edge: pith rim + juicy pulp
    pen.shape(ellipse(0, 0, a * 0.98, b * 0.2), PITH, { ink: 2.6, heavy: 0.3 });
    pen.shape(ellipse(0, 0.01 * b, a * 0.82, b * 0.13), PULP, { ink: 0 });
    c.fillStyle = rgba("#ffffff", 0.8);
    c.beginPath();
    c.ellipse(-a * 0.4, -b * 0.7, a * 0.22, b * 0.12, -0.5, 0, Math.PI * 2);
    c.fill();
  } else {
    const R = a * 0.95;
    pen.shape(ellipse(0, 0, R, R), LEMON, { ink: 4 });
    pen.shape(ellipse(0, 0, R * 0.86, R * 0.86), PITH, { ink: 0 });
    pen.shape(ellipse(0, 0, R * 0.76, R * 0.76), PULP, { ink: 0 });
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2;
      pen.line([[0, 0], [Math.cos(an) * R * 0.76, Math.sin(an) * R * 0.76]], 2.4, PITH);
    }
    pen.dot(0, 0, R * 0.1, PITH);
    pen.dot(-R * 0.35, -R * 0.35, R * 0.1, rgba("#ffffff", 0.9));
  }
  c.restore();
};

// Boxy instant camera. data 0 = front (lens toward the viewer); 1 = profile, lens toward local +x.
// flash 0..1: burst + light cone along the lens axis (HDR glow recorded); eject 0..1: photo out of the slot.
const polaroidCam = (pen: Pen, x: number, y: number, rot: number, s: number, mode: number, flash: number, eject: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const body = "#f3f0e8";
  const dark = "#2a2930";
  const rainbow = ["#e5413a", "#f39a2b", "#f7d43b", "#4fb24f", "#3d7fd6"];
  if (mode === 0) {
    const w = M(0.16) * s;
    const h = M(0.125) * s;
    pen.shape(roundRect(-w / 2, -h / 2, w, h, w * 0.08), body, { shade: shadeOf(body, 0.6), sh: 4, ink: 4.4 });
    pen.shape(roundRect(-w * 0.44, -h * 0.18, w * 0.88, h * 0.6, w * 0.05), dark, { ink: 3 });
    rainbow.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(-w * 0.06 + i * w * 0.024, -h * 0.5 + 3, w * 0.024, h * 0.32 - 3);
    });
    pen.shape(ellipse(0, h * 0.1, w * 0.17, w * 0.17), "#3c3b44", { ink: 3.4 });
    pen.shape(ellipse(0, h * 0.1, w * 0.11, w * 0.11), "#14131a", { ink: 2 });
    pen.dot(-w * 0.035, h * 0.06, w * 0.035, rgba("#9fd4ff", 0.8));
    pen.shape(roundRect(-w * 0.42, -h * 0.42, w * 0.24, h * 0.18, 3), "#e9f2f7", { ink: 2.6, heavy: 0.3 });
    pen.shape(roundRect(w * 0.24, -h * 0.4, w * 0.14, h * 0.14, 2), "#4a4a55", { ink: 2.4, heavy: 0.3 });
    pen.line([[-w * 0.3, h * 0.36], [w * 0.3, h * 0.36]], 3, "#0e0d12");
    pen.dot(w * 0.36, -h * 0.05, w * 0.035, "#e5413a");
    if (flash > 0) {
      const fx = -w * 0.3;
      const fy = -h * 0.33;
      const g = c.createRadialGradient(fx, fy, 0, fx, fy, M(0.22) * flash);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(fx, fy, M(0.22) * flash, 0, Math.PI * 2);
      c.fill();
      pen.recordGlow(fx, fy, M(0.2), M(0.2));
    }
    c.restore();
    return;
  }
  // profile: wedge body, lens barrel on the +x face, rainbow along the top
  const d = M(0.13) * s;
  const h = M(0.125) * s;
  const lensX = d * 0.5 + M(0.05) * s;
  const lensY = -h * 0.08;
  if (flash > 0) {
    // light cone along the lens axis (shows exactly where the camera points)
    const L = M(0.75);
    const g = c.createLinearGradient(lensX, 0, lensX + L, 0);
    g.addColorStop(0, rgba("#ffffff", 0.85 * flash));
    g.addColorStop(1, rgba("#fff6d8", 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(lensX, lensY - h * 0.2);
    c.lineTo(lensX + L, lensY - M(0.3));
    c.lineTo(lensX + L, lensY + M(0.3));
    c.lineTo(lensX, lensY + h * 0.2);
    c.closePath();
    c.fill();
  }
  if (eject > 0) {
    // the photo slides out of the slot under the lens, along the lens axis
    const len = M(0.11) * eject;
    const ph = roundRect(d * 0.5 - M(0.01), h * 0.24, len + M(0.01), M(0.04) * s, 2);
    pen.shape(ph, "#fbfaf5", { ink: 3, heavy: 0.3 });
    if (len > M(0.03)) pen.shape(roundRect(d * 0.5 + M(0.015), h * 0.24 + M(0.008), len - M(0.025), M(0.022) * s, 1), "#4b5a5e", { ink: 0 });
  }
  const wedge = poly([
    [-d * 0.5, h * 0.5],
    [-d * 0.5, -h * 0.12],
    [d * 0.5, -h * 0.5],
    [d * 0.5, h * 0.5],
  ]);
  pen.shape(wedge, body, { shade: shadeOf(body, 0.6), sh: 4, ink: 4.4 });
  // rainbow stripe up the sloping top
  rainbow.forEach((col, i) => {
    const o = (i - 2) * 2.6;
    pen.line([[-d * 0.42, -h * 0.12 + 5 + o * 0.3], [d * 0.42, -h * 0.46 + 5 + o * 0.3]], 2.6, col);
  });
  pen.shape(roundRect(d * 0.32, -h * 0.47, d * 0.16, h * 0.16, 2), "#e9f2f7", { ink: 2.4, heavy: 0.3 }); // flash window
  // lens barrel (big and dark so its direction reads at a glance) + glass
  pen.shape(poly([[d * 0.5, lensY - h * 0.27], [lensX, lensY - h * 0.22], [lensX, lensY + h * 0.22], [d * 0.5, lensY + h * 0.27]]), dark, { ink: 3.6 });
  pen.line([[d * 0.5 + (lensX - d * 0.5) * 0.45, lensY - h * 0.24], [d * 0.5 + (lensX - d * 0.5) * 0.45, lensY + h * 0.24]], 2, rgba("#ffffff", 0.25));
  pen.shape(ellipse(lensX, lensY, M(0.012) * s, h * 0.22), "#7fb3dc", { ink: 2.6 });
  pen.line([[lensX, lensY - h * 0.15], [lensX, lensY - h * 0.04]], 2.4, rgba("#ffffff", 0.85));
  pen.line([[d * 0.5 - 2, h * 0.3], [d * 0.5 - 2, h * 0.4]], 3, "#0e0d12"); // slot
  pen.dot(-d * 0.25, h * 0.15, M(0.012), "#e5413a"); // shutter button
  if (flash > 0) {
    const rays = 10;
    c.save();
    c.lineCap = "round";
    for (let i = 0; i < rays; i++) {
      const an = (i / rays) * Math.PI * 2;
      const r1 = M(0.03);
      const r2 = M(0.08 + 0.06 * (i % 2)) * flash;
      c.strokeStyle = rgba("#ffffff", flash);
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(lensX + Math.cos(an) * r1, lensY + Math.sin(an) * r1);
      c.lineTo(lensX + Math.cos(an) * (r1 + r2), lensY + Math.sin(an) * (r1 + r2));
      c.stroke();
    }
    const g = c.createRadialGradient(lensX, lensY, 0, lensX, lensY, M(0.14));
    g.addColorStop(0, rgba("#ffffff", flash));
    g.addColorStop(1, rgba("#ffffff", 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(lensX, lensY, M(0.14), 0, Math.PI * 2);
    c.fill();
    c.restore();
    pen.recordGlow(lensX + M(0.02), lensY, M(0.2), M(0.2));
  }
  c.restore();
};

// Instant photo: develop 0 = murky, 1 = the ceiling lamp (no face!)
export const drawPolaroidImage = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, develop: number) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, w);
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + w);
  g.addColorStop(0, "#6b4a35");
  g.addColorStop(1, "#3b2a22");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, w);
  const lx = x + w * 0.5;
  const ly = y + w * 0.5;
  const pool = ctx.createRadialGradient(lx, ly + w * 0.08, 0, lx, ly + w * 0.08, w * 0.55);
  pool.addColorStop(0, "rgba(255,226,160,0.75)");
  pool.addColorStop(1, "rgba(255,226,160,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(x, y, w, w);
  ctx.strokeStyle = "#1e1512";
  ctx.lineWidth = w * 0.025;
  ctx.beginPath();
  ctx.moveTo(lx, y);
  ctx.lineTo(lx, ly - w * 0.1);
  ctx.stroke();
  ctx.fillStyle = "#f2dfae";
  ctx.strokeStyle = "#1e1512";
  ctx.lineWidth = w * 0.02;
  ctx.beginPath();
  ctx.moveTo(lx - w * 0.07, ly - w * 0.1);
  ctx.lineTo(lx + w * 0.07, ly - w * 0.1);
  ctx.lineTo(lx + w * 0.2, ly + w * 0.06);
  ctx.lineTo(lx - w * 0.2, ly + w * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const bulb = ctx.createRadialGradient(lx, ly + w * 0.08, 0, lx, ly + w * 0.08, w * 0.12);
  bulb.addColorStop(0, "#ffffff");
  bulb.addColorStop(0.5, "#fff3c2");
  bulb.addColorStop(1, "rgba(255,243,194,0)");
  ctx.fillStyle = bulb;
  ctx.beginPath();
  ctx.arc(lx, ly + w * 0.08, w * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(76,92,96,${1 - Math.max(0, Math.min(1, develop))})`;
  ctx.fillRect(x, y, w, w);
  ctx.restore();
};

const polaroidPhoto = (pen: Pen, x: number, y: number, rot: number, s: number, develop: number, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, 1);
  const w = M(0.15) * s;
  const h = M(0.18) * s;
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 3), "#fbfaf5", { shade: "#e4e0d4", sh: 3, ink: 4 });
  const iw = w * 0.84;
  drawPolaroidImage(c, -iw / 2, -h / 2 + w * 0.08, iw, develop);
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(-iw / 2, -h / 2 + w * 0.08, iw, iw);
  c.restore();
};

const moneyBag = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const u = M(0.01) * s;
  const cloth = "#dcc79b";
  pen.blob([[-3.5 * u, -15.5 * u, 3.2 * u], [0, -16.5 * u, 3.4 * u], [3.5 * u, -15.5 * u, 3.2 * u]], cloth, { shade: shadeOf(cloth, 0.7), sh: 2, ink: 3.6 });
  const body = new Path2D();
  body.moveTo(-4.5 * u, -12 * u);
  body.bezierCurveTo(-18 * u, -6 * u, -17 * u, 14 * u, 0, 14 * u);
  body.bezierCurveTo(17 * u, 14 * u, 18 * u, -6 * u, 4.5 * u, -12 * u);
  body.closePath();
  pen.shape(body, cloth, { shade: shadeOf(cloth, 0.8), sh: 5 * u, ink: 4.4 });
  pen.quad([-9 * u, -4 * u], [-6 * u, 4 * u], [-8 * u, 10 * u], 1.8, rgba(INK, 0.3));
  pen.quad([9 * u, -2 * u], [7 * u, 5 * u], [9 * u, 9 * u], 1.8, rgba(INK, 0.3));
  pen.text("$", 0, 2.5 * u, `900 ${Math.round(17 * u)}px Georgia, serif`, "#2f7a3a", { stroke: "#f4ead0", lw: 2.6 * u });
  // rope tie + dangling end
  pen.tube([[-5 * u, -12.5 * u], [5 * u, -12.5 * u]], 2 * u, "#8b5a2b", 2);
  pen.line([[3 * u, -12 * u], [6 * u, -7 * u], [5 * u, -4 * u]], 1.6 * u, "#8b5a2b", true);
  c.restore();
};

const newspaper = (pen: Pen, x: number, y: number, rot: number, s: number, open: boolean, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, 1);
  const paperC = "#f1ece0";
  const inkC = "#2e2a33";
  if (!open) {
    const w = M(0.17) * s;
    const h = M(0.25) * s;
    pen.shape(roundRect(-w / 2, -h / 2, w, h, 2), paperC, { shade: "#ddd5c4", sh: 3, ink: 3.8 });
    c.fillStyle = inkC;
    c.fillRect(-w * 0.4, -h * 0.42, w * 0.8, h * 0.07);
    for (let i = 0; i < 2; i++) c.fillRect(-w * 0.4, -h * 0.28 + i * h * 0.08, w * (0.8 - i * 0.2), h * 0.045);
    for (let i = 0; i < 6; i++) pen.line([[-w * 0.4, h * (-0.04 + i * 0.075)], [w * (0.4 - (i % 3) * 0.1), h * (-0.04 + i * 0.075)]], 1.6, rgba(inkC, 0.45));
    c.restore();
    return;
  }
  const w = M(0.56) * s;
  const h = M(0.38) * s;
  const sheet = new Path2D();
  sheet.moveTo(-w / 2, -h / 2 + 3);
  sheet.quadraticCurveTo(-w / 4, -h / 2 - 4, 0, -h / 2);
  sheet.quadraticCurveTo(w / 4, -h / 2 - 4, w / 2, -h / 2 + 3);
  sheet.lineTo(w / 2, h / 2);
  sheet.quadraticCurveTo(w / 4, h / 2 - 5, 0, h / 2 + 2);
  sheet.quadraticCurveTo(-w / 4, h / 2 - 5, -w / 2, h / 2);
  sheet.closePath();
  pen.shape(sheet, paperC, { shade: "#ddd5c4", sh: 4, ink: 4.2 });
  pen.text("THE DAILY NEWS", 0, -h * 0.4, `bold ${Math.round(h * 0.075)}px Georgia, serif`, inkC);
  pen.line([[-w * 0.44, -h * 0.33], [w * 0.44, -h * 0.33]], 1.6, inkC);
  pen.text("LEMON JUICE BANDIT!", 0, -h * 0.22, `900 ${Math.round(h * 0.13)}px Georgia, serif`, "#151219", { maxW: w * 0.9 });
  // mugshot box: a grinning guy
  const bx = -w * 0.42;
  const by = -h * 0.11;
  const bw = w * 0.26;
  const bh = h * 0.42;
  c.fillStyle = "#d8d2c4";
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = inkC;
  c.lineWidth = 2;
  c.strokeRect(bx, by, bw, bh);
  const hx = bx + bw / 2;
  const hy = by + bh * 0.48;
  pen.dot(hx, hy - bh * 0.24, bw * 0.24, "#3b302c");
  pen.dot(hx, hy, bw * 0.24, "#6f5546");
  pen.quad([hx - bw * 0.12, hy + bw * 0.06], [hx, hy + bw * 0.18], [hx + bw * 0.12, hy + bw * 0.06], 2.4, "#f4f0e6");
  pen.dot(hx - bw * 0.08, hy - bw * 0.04, 2, "#151219");
  pen.dot(hx + bw * 0.08, hy - bw * 0.04, 2, "#151219");
  c.fillStyle = "#6f5546";
  c.fillRect(bx + bw * 0.2, by + bh * 0.8, bw * 0.6, bh * 0.2);
  // text columns
  for (let col = 0; col < 3; col++) {
    const cx0 = -w * 0.12 + col * w * 0.19;
    for (let i = 0; i < 7; i++) {
      const ly = -h * 0.09 + i * h * 0.065;
      pen.line([[cx0, ly], [cx0 + w * (0.16 - ((i + col) % 3 === 2 ? 0.05 : 0)), ly]], 1.8, rgba(inkC, 0.5));
    }
  }
  pen.line([[0, -h * 0.5], [0, h * 0.5]], 1.4, rgba(inkC, 0.18));
  c.restore();
};

const chalk = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const L = M(0.09) * s;
  const t = M(0.018) * s;
  pen.shape(roundRect(-L / 2, -t / 2, L, t, t / 2), "#fbfbf6", { shade: "#e1e1da", sh: 2, ink: 3 });
  for (const [dx, dy] of [
    [0.62, -0.5],
    [0.75, 0.6],
    [0.9, -0.1],
  ]) {
    pen.dot(L * dx, t * dy * 2, 1.6, rgba("#ffffff", 0.85));
  }
  c.restore();
};

const coffee = (pen: Pen, x: number, y: number, s: number, frame: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  const w = M(0.085) * s;
  const h = M(0.1) * s;
  // steam
  c.save();
  c.lineCap = "round";
  for (let i = 0; i < 2; i++) {
    const pts: Pt[] = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      pts.push([(i - 0.5) * w * 0.4 + Math.sin(t * 5 + frame * 0.2 + i * 2) * w * 0.12, -h / 2 - t * h * 0.9]);
    }
    pen.line(pts, 3.2, rgba("#ffffff", 0.55), true);
  }
  c.restore();
  c.save();
  c.lineWidth = 0.035 * h + 6;
  c.strokeStyle = INK;
  c.beginPath();
  c.ellipse(w * 0.55, 0, w * 0.22, h * 0.24, 0, -Math.PI / 2, Math.PI / 2);
  c.stroke();
  c.lineWidth = 0.035 * h;
  c.strokeStyle = "#f4f1ea";
  c.stroke();
  c.restore();
  const mug = "#f4f1ea";
  pen.shape(roundRect(-w / 2, -h / 2, w, h, w * 0.12), mug, { shade: shadeOf(mug, 0.6), sh: 3, ink: 4 });
  c.fillStyle = "#c8392f";
  c.fillRect(-w / 2 + 2, -h * 0.12, w - 4, h * 0.14);
  pen.shape(ellipse(0, -h / 2 + 2, w * 0.42, h * 0.07), "#5a3420", { ink: 2.2, heavy: 0.2 });
  c.restore();
};

const remote = (pen: Pen, x: number, y: number, rot: number, s: number, flash: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const L = M(0.17) * s;
  const t = M(0.048) * s;
  pen.shape(roundRect(-L / 2, -t / 2, L, t, t * 0.35), "#2a2830", { shade: "#1a1920", sh: 2, ink: 3.6 });
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) pen.dot(-L * 0.3 + i * L * 0.12, (j - 0.5) * t * 0.4, t * 0.1, "#8d8a96");
  }
  pen.dot(L * 0.26, 0, t * 0.16, "#d8473b");
  const led = flash > 0 ? "#ff5a4a" : "#7a2a28";
  pen.dot(L / 2 - 2, 0, t * 0.16, led);
  if (flash > 0) {
    const g = c.createRadialGradient(L / 2, 0, 0, L / 2, 0, t * 1.2);
    g.addColorStop(0, rgba("#ff7060", 0.9 * flash));
    g.addColorStop(1, rgba("#ff7060", 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(L / 2, 0, t * 1.2, 0, Math.PI * 2);
    c.fill();
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = rgba("#ffffff", 0.85 * flash);
      c.lineWidth = 3;
      c.beginPath();
      c.arc(L / 2, 0, t * (0.9 + 0.7 * i), -0.6, 0.6);
      c.stroke();
    }
  }
  c.restore();
};

const cash = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = M(0.16) * s;
  const h = M(0.07) * s;
  const bill = "#a6d494";
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 3), bill, { shade: shadeOf(bill, 0.7), sh: 3, ink: 3.8 });
  for (let i = 1; i < 4; i++) pen.line([[-w / 2 + 3, h / 2 - i * 3], [w / 2 - 3, h / 2 - i * 3]], 1.2, rgba("#3f7a3a", 0.6));
  pen.shape(roundRect(-w * 0.1, -h / 2 - 1, w * 0.2, h + 2, 1), "#f4e7c4", { ink: 2.4, heavy: 0.3 });
  pen.text("$", -w * 0.32, -h * 0.05, `900 ${Math.round(h * 0.6)}px Georgia, serif`, "#2f6a34");
  pen.text("$", w * 0.32, -h * 0.05, `900 ${Math.round(h * 0.6)}px Georgia, serif`, "#2f6a34");
  c.restore();
};

const juiceDrops = (pen: Pen, x: number, y: number, len: number, ph: number) => {
  // two drops per squeeze: born at frames 3 and 7, fall for 9 frames
  for (let k = 0; k < 3; k++) {
    const age = ph - (3 + k * 4);
    if (age < 0 || age >= 9) continue;
    const v = age / 9;
    const dx = x + (k - 1) * M(0.012);
    const dy = y + v * v * len;
    const rr = M(0.011);
    const c = pen.ctx;
    c.save();
    c.globalAlpha = 1 - Math.max(0, v - 0.8) / 0.2;
    const d = new Path2D();
    d.moveTo(dx, dy - rr * 2.3);
    d.quadraticCurveTo(dx + rr * 1.15, dy - rr * 0.1, dx, dy + rr);
    d.quadraticCurveTo(dx - rr * 1.15, dy - rr * 0.1, dx, dy - rr * 2.3);
    pen.shape(d, "#fff3a0", { ink: 2.2, heavy: 0.3 });
    pen.dot(dx - rr * 0.3, dy - rr * 0.3, rr * 0.3, "#ffffff");
    c.restore();
  }
};

const sparkles = (pen: Pen, x: number, y: number, frame: number, s: number) => {
  const pts: [number, number, number][] = [
    [-0.09, -0.07, 0],
    [0.1, -0.03, 2.1],
    [0.03, 0.1, 4.2],
    [-0.06, 0.07, 1.1],
  ];
  for (const [dx, dy, ph] of pts) {
    const k = Math.max(0, Math.sin(frame * 0.4 + ph));
    if (k > 0.05) drawTwinkle(pen, x + M(dx) * s, y + M(dy) * s, M(0.035) * k * s);
  }
};

// ============================================================ The Fake Psychics
const STEEL = "#cfd6de";
const STEEL_SH = "#8d97a3";

// Teaspoon held upright by the handle end (at = grip); bend 0..1 folds the bowl at the neck
const spoon = (pen: Pen, x: number, y: number, rot: number, s: number, bend: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const neck = -M(0.14);
  const hw = M(0.021);
  const handle = new Path2D();
  handle.moveTo(-hw * 0.65, M(0.025));
  handle.quadraticCurveTo(-hw * 0.9, M(0.0), -hw * 0.55, neck * 0.55);
  handle.lineTo(-hw * 0.28, neck);
  handle.lineTo(hw * 0.28, neck);
  handle.lineTo(hw * 0.55, neck * 0.55);
  handle.quadraticCurveTo(hw * 0.9, M(0.0), hw * 0.65, M(0.025));
  handle.quadraticCurveTo(0, M(0.04), -hw * 0.65, M(0.025));
  handle.closePath();
  pen.shape(handle, STEEL, { shade: STEEL_SH, sh: 2.5, ink: 3.6, heavy: 0.4 });
  pen.line([[-hw * 0.15, M(0.015)], [-hw * 0.08, neck * 0.8]], 2.2, rgba("#ffffff", 0.9));
  // bowl, rotated about the neck (bends toward screen-right / forward)
  const a = Math.max(0, Math.min(1, bend)) * 1.25;
  c.save();
  c.translate(0, neck);
  c.rotate(a);
  const bl = M(0.075);
  const bw = M(0.05);
  const bowl = new Path2D();
  bowl.moveTo(0, 0);
  bowl.bezierCurveTo(-bw * 0.7, -bl * 0.15, -bw * 0.62, -bl * 1.05, 0, -bl * 1.05);
  bowl.bezierCurveTo(bw * 0.62, -bl * 1.05, bw * 0.7, -bl * 0.15, 0, 0);
  bowl.closePath();
  pen.shape(bowl, STEEL, { shade: STEEL_SH, sh: 3, ink: 3.8, heavy: 0.4 });
  pen.shape(ellipse(0, -bl * 0.6, bw * 0.3, bl * 0.34), "#e9eef3", { ink: 0 });
  pen.line([[-bw * 0.18, -bl * 0.85], [-bw * 0.26, -bl * 0.45]], 2.6, "#ffffff", true);
  c.restore();
  if (a > 0.05) {
    // crease at the neck
    pen.line([[-hw * 0.5, neck + 2], [hw * 0.5, neck - 2]], 2.2, rgba(INK, 0.55));
  }
  c.restore();
};

// Giant presentation check (1.6 x 0.7 m). Drawn in SCREEN space so the text never mirrors.
// mode 0: whole, centred on the anchor; 1: left half, anchor = left edge;
// 2: right half, anchor = right edge (two holders' halves meet at the middle).
const CHECK_W = 1.6;
const CHECK_H = 0.7;
const giantCheck = (pen: Pen, x: number, y: number, s: number, mode: number) => {
  const c = pen.ctx;
  const mir0 = pen.mir;
  c.save();
  c.translate(x, y);
  c.scale(mir0, 1);
  pen.mir = 1;
  const W = M(CHECK_W);
  const H = M(CHECK_H);
  c.scale(s, s);
  if (mode === 0) c.translate(-W / 2, 0);
  if (mode === 2) c.translate(-W, 0);
  if (mode !== 0) {
    c.beginPath();
    // halves overlap by 3 px so the two cards meet without a gap
    if (mode === 1) c.rect(-20, -H, W / 2 + 23, H * 2);
    else c.rect(W / 2 - 3, -H, W / 2 + 23, H * 2);
    c.clip();
  }
  const paperC = "#eef7e6";
  const body = roundRect(0, -H / 2, W, H, 10);
  pen.shape(body, paperC, { ink: 6, heavy: 0.6 });
  // guilloche band + inner border
  c.save();
  c.clip(body);
  for (let i = 0; i < 26; i++) {
    const yy = -H / 2 + 14 + i * 1.6;
    pen.line([[0, yy], [W, yy + 6 * Math.sin(i)]], 1.2, rgba("#5aa882", 0.16));
  }
  c.fillStyle = rgba("#7cc39b", 0.35);
  c.fillRect(0, -H / 2, W, 30);
  c.restore();
  c.strokeStyle = rgba("#2f7d5b", 0.75);
  c.lineWidth = 3;
  c.setLineDash([10, 6]);
  c.strokeRect(14, -H / 2 + 14, W - 28, H - 28);
  c.setLineDash([]);
  const ink = "#1f3a5a";
  const F = (px: number, w = "bold") => `${w} ${px}px Georgia, 'Times New Roman', serif`;
  pen.text("PSYCHIC RESEARCH FOUNDATION", 40, -H / 2 + 58, F(26), "#2f7d5b", { align: "left" });
  pen.text("No. 0001", W - 40, -H / 2 + 58, F(24), ink, { align: "right" });
  pen.text("DATE", W - 250, -H / 2 + 104, F(18, "normal"), ink, { align: "left" });
  pen.text("1979", W - 120, -H / 2 + 102, F(34), ink, { align: "center" });
  pen.line([[W - 200, -H / 2 + 120], [W - 44, -H / 2 + 120]], 2, rgba(ink, 0.7));
  pen.text("PAY TO THE", 40, -18, F(18, "normal"), ink, { align: "left" });
  pen.text("ORDER OF", 40, 4, F(18, "normal"), ink, { align: "left" });
  pen.text("PSYCHIC RESEARCH", 160, -6, F(40), "#13263f", { align: "left", maxW: W - 420 });
  pen.line([[150, 22], [W - 250, 22]], 2.2, rgba(ink, 0.8));
  // amount box
  const ab = roundRect(W - 236, -42, 200, 64, 6);
  pen.shape(ab, "#ffffff", { ink: 3.4, heavy: 0.3 });
  pen.text("$500,000.00", W - 136, -9, F(36), "#13263f", { maxW: 188 });
  pen.text("FIVE HUNDRED THOUSAND AND 00/100 ---- DOLLARS", 40, 62, F(20, "normal"), ink, { align: "left" });
  pen.line([[40, 78], [W - 44, 78]], 1.8, rgba(ink, 0.7));
  pen.text("FOR  research into psychic phenomena", 40, H / 2 - 44, `italic ${18}px Georgia, serif`, ink, { align: "left" });
  pen.line([[96, H / 2 - 32], [W * 0.5, H / 2 - 32]], 1.8, rgba(ink, 0.6));
  // signature scrawl
  const sig: Pt[] = [];
  for (let k = 0; k <= 40; k++) {
    const t = k / 40;
    sig.push([W - 380 + t * 300, H / 2 - 52 - Math.sin(t * 19) * 12 * (1 - t * 0.5) - t * 10]);
  }
  pen.line(sig, 3.2, "#1d3f8f", true);
  pen.line([[W - 390, H / 2 - 30], [W - 44, H / 2 - 30]], 2, rgba(ink, 0.7));
  c.restore();
  pen.mir = mir0;
};

const clipboard = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number, back: boolean) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sq, s);
  const w = M(0.23);
  const h = M(0.31);
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 8), "#b98a52", { shade: "#94683a", sh: 4, ink: 4.6 });
  if (!back) {
    pen.shape(roundRect(-w * 0.42, -h * 0.4, w * 0.84, h * 0.84, 2), "#fbf7ee", { ink: 2.6, heavy: 0.3 });
    for (let i = 0; i < 7; i++) {
      const ly = -h * 0.26 + i * h * 0.095;
      pen.line([[-w * 0.32, ly], [w * (i % 3 === 2 ? 0.05 : 0.3), ly]], 2, rgba("#2c4f9c", 0.7));
    }
    pen.line([[-w * 0.32, h * 0.33], [-w * 0.12, h * 0.36], [w * 0.1, h * 0.3]], 2.2, "#2c4f9c", true);
  }
  pen.shape(roundRect(-w * 0.22, -h / 2 - 8, w * 0.44, 26, 5), "#c9ccd2", { shade: "#8f939c", sh: 3, ink: 3.4, heavy: 0.4 });
  pen.dot(0, -h / 2 + 2, 4, rgba(INK, 0.6));
  c.restore();
};

// Typed sheet (letter): typewriter lines, a heading and a signature
const typed = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sq, s);
  const w = M(0.21);
  const h = M(0.28);
  const pth = new Path2D();
  pth.moveTo(-w / 2, -h / 2);
  pth.lineTo(w / 2, -h / 2 + 2);
  pth.lineTo(w / 2 + 1, h / 2);
  pth.lineTo(-w / 2 + 1, h / 2 - 1);
  pth.closePath();
  pen.shape(pth, "#fdfbf4", { shade: "#e6e0d0", sh: 4, ink: 4 });
  pen.line([[-w / 2 + 2, -h / 6], [w / 2, -h / 6 + 2]], 1.4, rgba(INK, 0.18));
  c.fillStyle = rgba("#262430", 0.85);
  c.fillRect(-w * 0.36, -h * 0.4, w * 0.42, 4);
  for (let i = 0; i < 11; i++) {
    const ly = -h * 0.3 + i * h * 0.055;
    const n = i === 10 ? 4 : i % 4 === 3 ? 7 : 11;
    for (let k = 0; k < n; k++) {
      const wd = w * (0.035 + 0.025 * ((i * 7 + k * 3) % 3));
      const lx = -w * 0.38 + k * w * 0.07;
      if (lx + wd < w * 0.4) c.fillRect(lx, ly, wd, 2.6);
    }
  }
  pen.line([[-w * 0.36, h * 0.38], [-w * 0.24, h * 0.33], [-w * 0.12, h * 0.4], [0, h * 0.34]], 2, "#2c4f9c", true);
  c.restore();
};

const paperBall = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const r = M(0.055) * s;
  const pts: Pt[] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const k = 0.82 + 0.18 * (((i * 37) % 11) / 10);
    pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  pen.shape(poly(pts), "#f7f3e8", { shade: "#d9d2c0", sh: 4, ink: 4 });
  pen.line([[-r * 0.5, -r * 0.2], [0, r * 0.1], [r * 0.4, -r * 0.3]], 1.8, rgba(INK, 0.4));
  pen.line([[-r * 0.2, r * 0.5], [r * 0.1, r * 0.1], [r * 0.5, r * 0.3]], 1.8, rgba(INK, 0.35));
  pen.line([[-r * 0.6, r * 0.2], [-r * 0.3, r * 0.4]], 1.6, rgba("#2c4f9c", 0.5));
  c.restore();
};

// small snapshot of one of the two teens (Steve: mustard tee, feathered hair; Mike: glasses, curls)
const teenSnap = (pen: Pen, w: number, h: number, who: 0 | 1) => {
  const c = pen.ctx;
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 2), "#fbfaf5", { ink: 3, heavy: 0.4 });
  const iw = w * 0.86;
  const ih = h * 0.74;
  const top = -h / 2 + w * 0.07;
  c.save();
  c.beginPath();
  c.rect(-iw / 2, top, iw, ih);
  c.clip();
  c.fillStyle = who === 0 ? "#9fc6e6" : "#e7c8a0";
  c.fillRect(-iw / 2, top, iw, ih);
  const cy = top + ih * 0.45;
  const fr = iw * 0.2;
  c.fillStyle = who === 0 ? "#e8ad2e" : "#4f79b6";
  c.beginPath();
  c.ellipse(0, top + ih * 1.02, iw * 0.42, ih * 0.36, 0, 0, Math.PI * 2);
  c.fill();
  if (who === 0) {
    c.fillStyle = "#7a4220";
    c.fillRect(-iw / 2, top + ih * 0.8, iw, ih * 0.06);
  }
  c.fillStyle = who === 0 ? "#8a5228" : "#2a1d1a";
  c.beginPath();
  if (who === 0) c.ellipse(0, cy - fr * 0.15, fr * 1.3, fr * 1.2, 0, 0, Math.PI * 2);
  else for (let i = 0; i < 7; i++) c.arc(Math.cos(i) * fr * 0.85, cy - fr * 0.5 + Math.sin(i * 1.7) * fr * 0.35, fr * 0.55, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f3c9a5";
  c.beginPath();
  c.ellipse(0, cy + fr * 0.2, fr, fr * 1.08, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.arc(k * fr * 0.38, cy + fr * 0.15, fr * 0.11, 0, Math.PI * 2);
    c.fill();
  }
  if (who === 1) {
    c.strokeStyle = "#4a2e1f";
    c.lineWidth = Math.max(1.5, fr * 0.12);
    for (const k of [-1, 1]) c.strokeRect(k * fr * 0.38 - fr * 0.3, cy + fr * 0.15 - fr * 0.26, fr * 0.6, fr * 0.52);
  }
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.2, fr * 0.1);
  c.beginPath();
  c.arc(0, cy + fr * 0.45, fr * 0.35, 0.2, Math.PI - 0.2);
  c.stroke();
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(-iw / 2, top, iw, ih);
};

const photos = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sq, s);
  const w = M(0.12);
  const h = M(0.15);
  c.save();
  c.translate(w * 0.28, -h * 0.08);
  c.rotate(0.16);
  teenSnap(pen, w, h, 1);
  c.restore();
  teenSnap(pen, w, h, 0);
  c.restore();
};

const playingCard = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const w = M(0.08);
  const h = M(0.112);
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 5), "#fffdf8", { shade: "#e5e0d6", sh: 2, ink: 3.6, heavy: 0.4 });
  const sp = new Path2D();
  const r = w * 0.22;
  sp.moveTo(0, -r * 1.2);
  sp.bezierCurveTo(r * 0.3, -r * 0.6, r * 1.3, -r * 0.1, r * 0.9, r * 0.55);
  sp.bezierCurveTo(r * 0.6, r * 0.95, r * 0.2, r * 0.8, 0, r * 0.45);
  sp.bezierCurveTo(-r * 0.2, r * 0.8, -r * 0.6, r * 0.95, -r * 0.9, r * 0.55);
  sp.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.3, -r * 0.6, 0, -r * 1.2);
  sp.moveTo(0, r * 0.3);
  sp.lineTo(r * 0.35, r * 1.15);
  sp.lineTo(-r * 0.35, r * 1.15);
  sp.closePath();
  c.fillStyle = "#1c1a22";
  c.fill(sp);
  pen.text("A", -w * 0.32, -h * 0.36, `bold ${Math.round(w * 0.22)}px Georgia, serif`, "#1c1a22");
  pen.text("A", w * 0.32, h * 0.36, `bold ${Math.round(w * 0.22)}px Georgia, serif`, "#1c1a22");
  c.restore();
};

// 1970s press camera with a flash gun; mode 0 lens toward the viewer, 1 profile
const pressCamera = (pen: Pen, x: number, y: number, rot: number, s: number, mode: number, flash: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const body = "#26252c";
  const chrome = "#c9ccd4";
  const w = M(mode === 1 ? 0.1 : 0.17);
  const h = M(0.105);
  // flash gun on a bar above the camera
  const fx = mode === 1 ? -w * 0.1 : w * 0.3;
  pen.shape(roundRect(fx - M(0.018), -h / 2 - M(0.12), M(0.036), M(0.12), 4), body, { ink: 3.4 });
  const head = roundRect(fx - M(0.04), -h / 2 - M(0.17), M(0.08), M(0.055), 5);
  pen.shape(head, chrome, { shade: shadeOf(chrome, 0.7), sh: 3, ink: 3.6 });
  pen.shape(roundRect(fx - M(0.032), -h / 2 - M(0.162), M(0.064), M(0.038), 3), flash > 0 ? "#ffffff" : "#e9eef4", { ink: 2.2, heavy: 0.3 });
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 8), body, { shade: shadeOf(body, 0.6), sh: 3, ink: 4.6 });
  pen.shape(roundRect(-w / 2, -h / 2, w, h * 0.3, 6), chrome, { ink: 3, heavy: 0.3 });
  if (mode === 1) {
    pen.shape(roundRect(w * 0.42, -h * 0.3, M(0.07), h * 0.62, 6), "#3a3942", { ink: 3.6 });
    pen.shape(roundRect(w * 0.42 + M(0.06), -h * 0.36, M(0.02), h * 0.74, 3), chrome, { ink: 3 });
  } else {
    pen.shape(ellipse(-w * 0.05, h * 0.08, M(0.045), M(0.045)), "#3a3942", { ink: 3.6 });
    pen.shape(ellipse(-w * 0.05, h * 0.08, M(0.03), M(0.03)), "#101015", { ink: 2.2 });
    pen.dot(-w * 0.05 - M(0.01), h * 0.08 - M(0.012), M(0.009), rgba("#9fd4ff", 0.85));
    pen.dot(w * 0.36, -h * 0.32, M(0.008), "#d23a30");
  }
  if (flash > 0) {
    const k = Math.max(0, Math.min(1, flash));
    const fcy = -h / 2 - M(0.143);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r0 = M(0.06);
      const r1 = M(0.06 + 0.12 * k);
      pen.line([[fx + Math.cos(a) * r0, fcy + Math.sin(a) * r0], [fx + Math.cos(a) * r1, fcy + Math.sin(a) * r1]], 5, rgba("#fffbe6", 0.95));
    }
    drawTwinkle(pen, fx, fcy, M(0.08 + 0.06 * k));
    pen.recordGlow(fx, fcy, M(0.2 + 0.25 * k), M(0.2 + 0.25 * k));
  }
  c.restore();
};

// Reporter's spiral notepad; lines appear as the reporter writes (data = frame)
const notepad = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number, frame: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sq, s);
  const w = M(0.11);
  const h = M(0.155);
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 4), "#fbf6dc", { shade: "#e7dfb8", sh: 3, ink: 4 });
  for (let i = 0; i < 7; i++) pen.line([[-w * 0.4, -h * 0.26 + i * h * 0.1], [w * 0.4, -h * 0.26 + i * h * 0.1]], 1.2, rgba("#6fa0d8", 0.6));
  const n = Math.min(7, 2 + Math.floor(Math.max(0, frame) / 10));
  for (let i = 0; i < n; i++) {
    const ly = -h * 0.29 + i * h * 0.1;
    const pts: Pt[] = [];
    const len = i === n - 1 ? 0.3 + 0.5 * ((frame % 10) / 10) : 0.8 - (i % 3) * 0.15;
    for (let k = 0; k <= 7; k++) pts.push([-w * 0.38 + (w * 0.76 * len * k) / 7, ly + Math.sin(k * 2.3 + i) * 1.6]);
    pen.line(pts, 1.8, "#2b2a3a", true);
  }
  for (let i = 0; i < 6; i++) pen.shape(ellipse(-w * 0.36 + i * w * 0.145, -h / 2, 3.2, 6), "#b7bac2", { ink: 2, heavy: 0.3 });
  c.restore();
};

const pencil = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const L = M(0.15);
  const w = M(0.016);
  pen.shape(poly([[-w / 2, -L * 0.45], [w / 2, -L * 0.45], [w / 2, L * 0.38], [0, L * 0.55], [-w / 2, L * 0.38]]), "#f2c230", { ink: 2.8, heavy: 0.4 });
  pen.shape(poly([[-w / 2, L * 0.38], [w / 2, L * 0.38], [0, L * 0.55]]), "#e9c9a0", { ink: 2.2, heavy: 0.3 });
  pen.dot(0, L * 0.52, 2.2, "#2b2a33");
  pen.shape(roundRect(-w / 2, -L * 0.53, w, L * 0.09, 2), "#e88a9a", { ink: 2.4, heavy: 0.3 });
  c.restore();
};

// Hand-held 1970s reporter microphone with its cord
const microphone = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const cord: Pt[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    cord.push([Math.sin(t * 3) * M(0.05), M(0.07) + t * M(0.32)]);
  }
  pen.line(cord, 6, INK, true);
  pen.line(cord, 3, "#3a3942", true);
  pen.shape(roundRect(-M(0.016), -M(0.1), M(0.032), M(0.18), 6), "#2a2930", { shade: "#16151a", sh: 2, ink: 3.6 });
  pen.shape(roundRect(-M(0.026), -M(0.115), M(0.052), M(0.03), 4), "#c9ccd4", { ink: 3 });
  const g = ellipse(0, -M(0.15), M(0.04), M(0.045));
  pen.shape(g, "#9aa0aa", { shade: "#6c717b", sh: 3, ink: 4 });
  c.save();
  c.clip(g);
  for (let i = -4; i <= 4; i++) {
    pen.line([[i * M(0.01), -M(0.2)], [i * M(0.01), -M(0.1)]], 1.2, rgba(INK, 0.35));
    pen.line([[-M(0.05), -M(0.15) + i * M(0.01)], [M(0.05), -M(0.15) + i * M(0.01)]], 1.2, rgba(INK, 0.35));
  }
  c.restore();
  pen.dot(-M(0.015), -M(0.165), M(0.009), rgba("#ffffff", 0.8));
  c.restore();
};

export const drawProp = (pen: Pen, q: PropR, at: Pt, hh: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  const [x, y] = at;
  const s = q.s ?? 1;
  const rot = q.rot ?? 0;
  switch (q.kind) {
    case "spoon":
      spoon(pen, x, y, rot, s, q.data ?? 0);
      return;
    case "check":
      giantCheck(pen, x, y, s, q.data ?? 0);
      return;
    case "clipboard":
      clipboard(pen, x, y, rot, s, q.sq ?? 1, (q.data ?? 0) === 1);
      return;
    case "typed":
      typed(pen, x, y, rot, s, q.sq ?? 1);
      return;
    case "paperBall":
      paperBall(pen, x, y, rot, s);
      return;
    case "photos":
      photos(pen, x, y, rot, s, q.sq ?? 1);
      return;
    case "card":
      playingCard(pen, x, y, rot, s);
      return;
    case "pressCamera":
      pressCamera(pen, x, y, rot, s, q.data ?? 0, q.flash ?? 0);
      return;
    case "notepad":
      notepad(pen, x, y, rot, s, q.sq ?? 1, q.data ?? 0);
      return;
    case "pencil":
      pencil(pen, x, y, rot, s);
      return;
    case "microphone":
      microphone(pen, x, y, rot, s);
      return;
    case "lemon":
      lemon(pen, x, y, rot, s, (q.data ?? 0) === 1);
      return;
    case "lemonHalf":
      lemonHalf(pen, x, y, rot, s, q.data ?? 0, q.sq ?? 1, q.sqy ?? 1);
      return;
    case "polaroidCam":
      polaroidCam(pen, x, y, rot, s, q.data ?? 0, q.flash ?? 0, q.eject ?? 0);
      return;
    case "polaroidPhoto":
      polaroidPhoto(pen, x, y, rot, s, q.data ?? 1, q.sq ?? 1);
      return;
    case "moneyBag":
      moneyBag(pen, x, y, rot, s);
      return;
    case "newspaper":
      newspaper(pen, x, y, rot, s, (q.data ?? 0) === 1, q.sq ?? 1);
      return;
    case "chalk":
      chalk(pen, x, y, rot, s);
      return;
    case "coffee":
      coffee(pen, x, y, s, frame);
      return;
    case "remote":
      remote(pen, x, y, rot, s, q.flash ?? 0);
      return;
    case "cash":
      cash(pen, x, y, rot, s);
      return;
    case "drops":
      juiceDrops(pen, x, y, (q.len ?? 0.3) * hh, q.data ?? 0);
      return;
    case "sparkle":
      sparkles(pen, x, y, q.data ?? 0, s);
      return;
    case "phone":
      phone(pen, x, y, rot, q.data ?? 1, q.sq ?? 1, q.sqy ?? 1, s, ch, frame);
      return;
    case "flowers":
      flowers(pen, x, y, rot, s);
      return;
    case "fork":
      fork(pen, x, y, rot, (q.data ?? 0) > 0);
      return;
    case "box": {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      pizzaBox(pen, 0, 0, M(0.42) * s);
      c.restore();
      return;
    }
    case "boxes2": {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const w = M(0.42) * s;
      pizzaBox(pen, 0, 0, w);
      pizzaBox(pen, w * 0.03, -w * 0.15, w * 0.98);
      c.restore();
      return;
    }
    case "envelope": {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const w = M(0.22) * s;
      const h = M(0.13) * s;
      const env = roundRect(-w / 2, -h / 2, w, h, 3);
      pen.shape(env, "#f7eedb", { shade: "#e2d4b8", sh: 4, ink: 4.2 });
      pen.line([[-w / 2 + 2, -h / 2 + 2], [0, h * 0.12], [w / 2 - 2, -h / 2 + 2]], 2.2, rgba(INK, 0.6));
      // "Jake" scrawl
      const pts: Pt[] = [];
      for (let k = 0; k <= 10; k++) pts.push([-w * 0.22 + k * w * 0.045, h * 0.28 + Math.sin(k * 1.9) * 2.2]);
      pen.line(pts, 1.8, "#2c4f9c", true);
      c.restore();
      return;
    }
    case "letter":
      paper(pen, x, y, M(0.14) * s, M(0.18) * s, rot, 5, false);
      return;
    case "letterOpen":
      paper(pen, x, y, M(0.21) * s, M(0.27) * s, rot, 9, true);
      return;
    case "frame": {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const w = M(0.19) * s;
      const h = M(0.24) * s;
      const fr = roundRect(-w / 2, -h / 2, w, h, 4);
      pen.shape(fr, "#a8743f", { shade: "#83562c", sh: 4, ink: 4.6 });
      const bw = w * 0.13;
      c.save();
      c.translate(-w / 2 + bw, -h / 2 + bw);
      const iw = w - bw * 2;
      const ih = h - bw * 2;
      c.beginPath();
      c.rect(0, 0, iw, ih);
      c.clip();
      // inner photo (scaled from its own drawing)
      const sc = 4;
      c.scale(1 / sc, 1 / sc);
      drawPhotoMargaret(c, iw * sc, ih * sc, true);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 2.4;
      c.strokeRect(-w / 2 + bw, -h / 2 + bw, iw, ih);
      c.restore();
      return;
    }
    case "warPhoto": {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const w = M(0.15) * s;
      const h = M(0.19) * s;
      c.save();
      c.translate(-w / 2, -h / 2);
      const sc = 4;
      c.scale(1 / sc, 1 / sc);
      drawPhotoWar(c, w * sc, h * sc);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 3.6;
      c.strokeRect(-w / 2, -h / 2, w, h);
      c.restore();
      return;
    }
    case "slice":
      slice(pen, x, y, rot, q.data ?? 0);
      return;
    case "pepperoni":
      pen.shape(ellipse(x, y, M(0.017), M(0.017)), "#c8392f", { ink: 2.6, heavy: 0.3 });
      pen.dot(x - 2, y - 1.5, 1.6, "#8f2620");
      return;
    case "receiver": {
      // ivory handset along the cheek, curly cord falling to the side table
      const ivory = "#3a3542";
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      const L = M(0.25);
      const hs = new Path2D();
      hs.moveTo(-9, -L * 0.42);
      hs.quadraticCurveTo(-15, 0, -9, L * 0.42);
      hs.lineTo(9, L * 0.42);
      hs.quadraticCurveTo(3, 0, 9, -L * 0.42);
      hs.closePath();
      const hi = "#6c6478";
      pen.shape(hs, ivory, { ink: 4.6 });
      pen.line([[-8, -L * 0.3], [-10, 0], [-8, L * 0.3]], 3, hi, true);
      pen.shape(ellipse(-6, -L * 0.46, 17, 12, 0.2), ivory, { ink: 4.6 });
      pen.shape(ellipse(-6, L * 0.46, 17, 12, -0.2), ivory, { ink: 4.6 });
      pen.quad([-16, -L * 0.5], [-8, -L * 0.56], [2, -L * 0.52], 3, hi);
      pen.quad([-16, L * 0.42], [-8, L * 0.38], [2, L * 0.42], 3, hi);
      // cord
      const start: Pt = [-2, L * 0.52];
      const pts: Pt[] = [];
      const n = 70;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const bx = start[0] + k * 70 + Math.sin(k * Math.PI) * 30;
        const by = start[1] + k * 190 - Math.sin(k * Math.PI) * 10;
        const a = k * Math.PI * 2 * 11;
        pts.push([bx + Math.cos(a) * 7, by + Math.sin(a) * 4]);
      }
      pen.line(pts, 4.6, INK);
      pen.line(pts, 2, hi);
      c.restore();
      return;
    }
  }
};
