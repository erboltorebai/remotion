// Hand props drawn in design px (anchor already converted), sized in metres.
import { INK, Pen, type Pt, drawTwinkle, ellipse, mix, poly, rgba, roundRect, shadeOf } from "./pen";
import type { PropR } from "./poses";
import { drawPhotoMargaret, drawPhotoWar } from "./inserts";
import type { CharId } from "./types";
import { SPECS } from "./toon";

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

// ------------------------------------------------------------ "Hello, Petey" props

// 80s corded handheld mic. Anchor = fist; the grille points along local -y.
// mode 0 = chrome with a gold ring (Popoff, cord trails backward across the stage floor),
// mode 1 = black (Elizabeth, cord runs forward down to the desk transmitter). drop = cord drop (px).
const mic = (pen: Pen, x: number, y: number, rot: number, s: number, mode: number, drop: number) => {
  const c = pen.ctx;
  const chrome = mode === 0;
  const body = chrome ? "#c9ced8" : "#2b2a31";
  const bodySh = chrome ? "#8d93a3" : "#141318";
  const grille = chrome ? "#d9dde6" : "#56545e";
  // cord first (hangs in screen space, unrotated)
  const d = M(0.07) * s;
  const bx = x - d * Math.sin(rot);
  const by = y + d * Math.cos(rot);
  const cord: Pt[] = [];
  if (drop < M(0.1)) {
    // short loop out of frame-ish
    for (let i = 0; i <= 20; i++) {
      const k = i / 20;
      cord.push([bx - k * M(0.12) - Math.sin(k * Math.PI) * M(0.04), by + Math.sin(k * Math.PI) * M(0.14) + k * M(0.05)]);
    }
  } else {
    const dir = mode === 0 ? -1 : 1;
    const ex = bx + dir * Math.min(drop * 0.55, M(0.42));
    const ey = y + drop;
    for (let i = 0; i <= 28; i++) {
      const k = i / 28;
      // falls steeply then swings out (a slack cable)
      const xx = bx + (ex - bx) * Math.pow(k, 1.8) + Math.sin(k * Math.PI) * M(0.03) * -dir;
      const yy = by + (ey - by) * Math.sin((k * Math.PI) / 2);
      cord.push([xx, yy]);
    }
    if (mode === 0) {
      // a lazy loop of slack on the floor
      cord.push([ex - M(0.12), ey + 1], [ex - M(0.26), ey - M(0.015)], [ex - M(0.5), ey + 1]);
    }
  }
  pen.line(cord, 5, INK, true);
  pen.line(cord, 2.2, chrome ? "#4a4652" : "#3a3842", true);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w0 = M(0.016) * s;
  const w1 = M(0.023) * s;
  const top = -M(0.075) * s;
  const handle = poly([
    [-w0, d],
    [w0, d],
    [w1, top],
    [-w1, top],
  ]);
  pen.shape(handle, body, { shade: bodySh, sh: 3, ink: 4.2 });
  pen.line([[-w0 * 0.35, d - 3], [-w1 * 0.4, top + 3]], 2.6, rgba("#ffffff", chrome ? 0.85 : 0.3));
  // collar ring
  const ring = roundRect(-w1 * 1.12, top - M(0.012) * s, w1 * 2.24, M(0.016) * s, 3);
  pen.shape(ring, chrome ? "#e5bd47" : "#3c3b44", { shade: chrome ? "#b48c26" : "#1f1e24", sh: 2, ink: 3.4 });
  // ball grille
  const R = M(0.034) * s;
  const gy = top - M(0.012) * s - R * 0.82;
  pen.shape(ellipse(0, gy, R, R * 1.02), grille, { shade: shadeOf(grille), sh: R * 0.35, ink: 4.2 });
  c.save();
  c.clip(ellipse(0, gy, R, R * 1.02));
  for (let i = -4; i <= 4; i++) {
    pen.line([[-R, gy + i * R * 0.24], [R, gy + i * R * 0.24 + R * 0.08]], 1.3, rgba(INK, 0.4));
    pen.line([[i * R * 0.24, gy - R], [i * R * 0.24 + R * 0.08, gy + R]], 1.3, rgba(INK, 0.4));
  }
  c.restore();
  pen.dot(-R * 0.35, gy - R * 0.4, R * 0.22, rgba("#ffffff", chrome ? 0.9 : 0.45));
  c.restore();
};

// Little mother-of-pearl opera glasses with a gold lorgnette handle.
// view 0 = lenses at the viewer, 1 = profile (barrels along local +x, eyepieces at -x).
const operaGlasses = (pen: Pen, x: number, y: number, rot: number, s: number, view: number) => {
  const c = pen.ctx;
  const gold = "#e2b84a";
  const goldSh = "#a9801f";
  const pearl = "#f4e9ef";
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const u = M(0.01) * s;
  // handle
  pen.tube([[u * 0.5, u * 1.6], [u * 1.2, u * 8.5]], u * 0.9, gold, 2.6);
  if (view === 0) {
    for (const k of [-1, 1]) {
      const cx = k * u * 2.9;
      pen.shape(ellipse(cx, 0, u * 2.6, u * 2.6), pearl, { shade: "#d8c3d0", sh: u * 0.8, ink: 4 });
      pen.shape(ellipse(cx, 0, u * 1.9, u * 1.9), gold, { shade: goldSh, sh: u * 0.4, ink: 3 });
      pen.shape(ellipse(cx, 0, u * 1.35, u * 1.35), "#2c3550", { ink: 2.4, heavy: 0.3 });
      pen.dot(cx - u * 0.5, -u * 0.5, u * 0.45, rgba("#ffffff", 0.9));
    }
    pen.shape(roundRect(-u * 0.9, -u * 1.6, u * 1.8, u * 1.4, u * 0.4), gold, { ink: 2.8, heavy: 0.3 });
    pen.dot(0, -u * 2.2, u * 0.6, gold);
  } else {
    // two barrels, the far one peeking above
    for (const off of [-u * 0.9, 0]) {
      const b = new Path2D();
      b.moveTo(-u * 2.6, off - u * 1.5);
      b.lineTo(u * 2.2, off - u * 2.2);
      b.lineTo(u * 2.2, off + u * 2.2);
      b.lineTo(-u * 2.6, off + u * 1.5);
      b.closePath();
      pen.shape(b, off ? shadeOf(pearl) : pearl, { shade: "#d8c3d0", sh: u * 0.6, ink: 3.6 });
    }
    pen.shape(roundRect(u * 1.9, -u * 2.4, u * 1.1, u * 4.8, u * 0.4), gold, { shade: goldSh, sh: u * 0.3, ink: 3 });
    pen.shape(roundRect(-u * 3.2, -u * 1.6, u * 0.9, u * 3.2, u * 0.3), gold, { shade: goldSh, sh: u * 0.3, ink: 3 });
    pen.line([[-u * 1.6, -u * 1.2], [u * 1.4, -u * 1.6]], 2.2, rgba("#ffffff", 0.8));
  }
  c.restore();
};

// Hard-shell 80s briefcase hiding a radio scanner. Anchor = bottom centre.
// view 0 lap/front (lid rises in front of the chest showing the scanner), 1 lap/profile, 2 upright (carried by the handle)
const briefcase = (pen: Pen, x: number, y: number, s: number, sq: number, view: number, open: number, ant: number, frame: number) => {
  const c = pen.ctx;
  const leather = "#5a3524";
  const leatherSh = "#3c2117";
  const brass = "#e2bd4f";
  const W = M(0.44) * s;
  const T = M(0.1) * s;
  const Hc = M(0.32) * s;
  const latch = (lx: number, ly: number, pop: number) => {
    pen.shape(roundRect(lx - M(0.018), ly - M(0.012) - pop, M(0.036), M(0.024), 3), brass, { shade: "#a98222", sh: 2, ink: 3 });
  };
  const scannerPanel = (px: number, py: number, pw: number, ph: number) => {
    // brushed panel, green LCD, knobs, LEDs, speaker grille
    pen.shape(roundRect(px, py, pw, ph, 6), "#3b3a42", { shade: "#25242b", sh: 3, ink: 3.6 });
    const lw = pw * 0.56;
    const lh = ph * 0.3;
    const lx = px + pw * 0.08;
    const ly = py + ph * 0.12;
    pen.shape(roundRect(lx, ly, lw, lh, 4), "#7cf08a", { ink: 3, heavy: 0.3 });
    const flick = 0.85 + 0.15 * Math.sin(frame * 1.7);
    c.save();
    c.globalAlpha = flick;
    pen.text("151.6", lx + lw / 2, ly + lh / 2 + 1, `bold ${Math.round(lh * 0.62)}px monospace`, "#14401d");
    c.restore();
    for (let i = 0; i < 3; i++) {
      const kx = px + pw * (0.2 + i * 0.25);
      const ky = py + ph * 0.66;
      pen.shape(ellipse(kx, ky, ph * 0.1, ph * 0.1), "#d9d5cc", { shade: "#a7a297", sh: 2, ink: 2.6 });
      const a = frame * 0.12 * (i === 1 ? 1 : 0) + i;
      pen.line([[kx, ky], [kx + Math.cos(a) * ph * 0.08, ky + Math.sin(a) * ph * 0.08]], 2, INK);
    }
    for (let i = 0; i < 4; i++) pen.line([[px + pw * 0.72, py + ph * (0.16 + i * 0.07)], [px + pw * 0.92, py + ph * (0.16 + i * 0.07)]], 2, rgba("#000000", 0.6));
    pen.dot(px + pw * 0.76, py + ph * 0.48, ph * 0.04, frame % 12 < 6 ? "#ff4a3d" : "#7a2620");
    pen.dot(px + pw * 0.86, py + ph * 0.48, ph * 0.04, "#7cf08a");
  };
  const antenna = (ax: number, ay: number, lean: number) => {
    if (ant <= 0.01) return;
    const L = M(0.38) * s * ant;
    const tx = ax + Math.sin(lean) * L;
    const ty = ay - Math.cos(lean) * L;
    pen.line([[ax, ay], [tx, ty]], 4.4, INK);
    pen.line([[ax, ay], [tx, ty]], 2.2, "#d6d9e2");
    pen.dot(tx, ty, 4.2, INK);
    pen.dot(tx, ty, 2.8, "#d6d9e2");
  };
  if (view === 2) {
    const w = W * sq;
    const body = roundRect(x - w / 2, y - Hc, w, Hc, M(0.02));
    pen.shape(body, leather, { shade: leatherSh, sh: 4, ink: 4.6 });
    pen.line([[x - w / 2 + 4, y - Hc + M(0.06)], [x + w / 2 - 4, y - Hc + M(0.06)]], 2.6, rgba(INK, 0.55));
    // handle
    const hp = new Path2D();
    hp.moveTo(x - M(0.06), y - Hc);
    hp.bezierCurveTo(x - M(0.06), y - Hc - M(0.06), x + M(0.06), y - Hc - M(0.06), x + M(0.06), y - Hc);
    c.lineCap = "round";
    c.strokeStyle = INK;
    c.lineWidth = M(0.024);
    c.stroke(hp);
    c.strokeStyle = leatherSh;
    c.lineWidth = M(0.012);
    c.stroke(hp);
    latch(x - w * 0.3, y - Hc + M(0.05), 0);
    latch(x + w * 0.3, y - Hc + M(0.05), 0);
    pen.line([[x - w / 2 + 6, y - Hc + 6], [x - w / 2 + 6, y - 8]], 2.4, rgba("#ffffff", 0.22));
    return;
  }
  if (view === 0) {
    // lid hinged at the back; its inside (with the scanner) turns toward the viewer as it opens
    const topD = M(0.035) * s;
    const lidUp = Math.sin(Math.min(1, open) * Math.PI * 0.5);
    const hingeY = y - T - topD;
    const lidH = Hc * 0.88 * lidUp;
    if (open > 0.02) {
      antenna(x + W * 0.36, hingeY - lidH + 4, 0.18);
      pen.shape(roundRect(x - W / 2, hingeY - lidH, W, lidH + 4, M(0.015)), leather, { shade: leatherSh, sh: 3, ink: 4.4 });
      if (lidH > 12) {
        pen.fill(roundRect(x - W / 2 + 6, hingeY - lidH + 6, W - 12, lidH - 8, M(0.01)), "#7a1f2e");
        if (lidH > M(0.12)) scannerPanel(x - W * 0.36, hingeY - lidH + lidH * 0.12, W * 0.72, lidH * 0.74);
      }
    } else {
      pen.shape(poly([[x - W / 2, y - T], [x + W / 2, y - T], [x + W / 2 - M(0.02), y - T - topD], [x - W / 2 + M(0.02), y - T - topD]]), shadeOf(leather, 0.6), { ink: 4.2, heavy: 0.3 });
    }
    const front = roundRect(x - W / 2, y - T, W, T, M(0.012));
    pen.shape(front, leather, { shade: leatherSh, sh: 4, ink: 4.6 });
    const pop = open > 0 ? Math.min(1, open * 4) * M(0.012) : 0;
    latch(x - W * 0.3, y - T * 0.55, pop);
    latch(x + W * 0.3, y - T * 0.55, pop);
    pen.line([[x - W / 2 + 5, y - T + 5], [x + W / 2 - 5, y - T + 5]], 2.2, rgba("#ffffff", 0.2));
    return;
  }
  // view 1: lap profile, hinge at the far (+x) end, lid swings up and back toward the face
  const body = roundRect(x - W / 2, y - T, W, T, M(0.012));
  // scanner peeking out of the base
  if (open > 0.05) {
    pen.shape(roundRect(x - W * 0.38, y - T - M(0.035), W * 0.7, M(0.05), 4), "#3b3a42", { ink: 3.4, heavy: 0.3 });
    pen.shape(roundRect(x - W * 0.3, y - T - M(0.03), W * 0.22, M(0.022), 2), "#7cf08a", { ink: 2.2, heavy: 0.3 });
    pen.dot(x + W * 0.08, y - T - M(0.018), M(0.008), "#d9d5cc");
    pen.dot(x + W * 0.18, y - T - M(0.018), M(0.008), "#d9d5cc");
  }
  pen.shape(body, leather, { shade: leatherSh, sh: 4, ink: 4.6 });
  latch(x - W * 0.42, y - T * 0.55, open > 0 ? Math.min(1, open * 4) * M(0.01) : 0);
  // lid swings up from the far end and leans back toward the face (inside faces the character)
  const th = Math.min(1, open) * 1.3;
  c.save();
  c.translate(x + W / 2, y - T);
  c.rotate(th);
  // in rotated space the lid lies along -x
  pen.shape(roundRect(-W, -M(0.03) * s, W, M(0.03) * s, 4), leather, { shade: leatherSh, sh: 2, ink: 4.2 });
  if (open > 0.3) pen.fill(roundRect(-W + 6, -2, W - 12, 4, 2), rgba("#7cf08a", 0.85));
  c.restore();
  // antenna from the hinge end
  antenna(x + W / 2 - M(0.03), y - T - M(0.02), 0.15);
};

const vhsTape = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, 1);
  const w = M(0.19) * s;
  const h = M(0.105) * s;
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 5), "#1d1b21", { shade: "#0d0c10", sh: 4, ink: 4.6 });
  // window with two reels
  const ww = w * 0.5;
  const wh = h * 0.3;
  pen.shape(roundRect(-ww / 2, h * 0.04, ww, wh, 3), "#3f3c4a", { ink: 2.6, heavy: 0.3 });
  for (const k of [-1, 1]) {
    pen.dot(k * ww * 0.27, h * 0.04 + wh / 2, wh * 0.38, "#5b3a2a");
    pen.dot(k * ww * 0.27, h * 0.04 + wh / 2, wh * 0.14, "#e8e4da");
  }
  // label
  const lw = w * 0.74;
  const lh = h * 0.3;
  pen.shape(roundRect(-lw / 2, -h * 0.4, lw, lh, 2), "#f7f3e8", { ink: 2.6, heavy: 0.3 });
  pen.line([[-lw / 2 + 3, -h * 0.4 + lh * 0.2], [lw / 2 - 3, -h * 0.4 + lh * 0.2]], 1.6, "#e0484a");
  pen.text("PETEY", 0, -h * 0.4 + lh * 0.62, `bold ${Math.round(lh * 0.62)}px "Comic Sans MS", "Marker Felt", cursive`, "#2c3f8a");
  pen.line([[-w / 2 + 6, -h / 2 + 4], [w / 2 - 10, -h / 2 + 4]], 2, rgba("#ffffff", 0.35));
  c.restore();
};

const waterBottle = (pen: Pen, x: number, y: number, rot: number, s: number, frame: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = M(0.085) * s;
  const h = M(0.27) * s;
  const b = new Path2D();
  b.moveTo(-w * 0.18, -h / 2);
  b.lineTo(-w * 0.18, -h * 0.4);
  b.quadraticCurveTo(-w / 2, -h * 0.32, -w / 2, -h * 0.18);
  b.lineTo(-w / 2, h * 0.44);
  b.quadraticCurveTo(-w / 2, h / 2, -w * 0.4, h / 2);
  b.lineTo(w * 0.4, h / 2);
  b.quadraticCurveTo(w / 2, h / 2, w / 2, h * 0.44);
  b.lineTo(w / 2, -h * 0.18);
  b.quadraticCurveTo(w / 2, -h * 0.32, w * 0.18, -h * 0.4);
  b.lineTo(w * 0.18, -h / 2);
  b.closePath();
  pen.shape(b, "#bfe6f7", { shade: "#8ccbe8", sh: 4, ink: 4.4 });
  // water line + bubbles
  pen.fill(poly([[-w / 2 + 3, -h * 0.12], [w / 2 - 3, -h * 0.12], [w / 2 - 3, h / 2 - 3], [-w / 2 + 3, h / 2 - 3]]), rgba("#5fb8e6", 0.45));
  pen.dot(-w * 0.15, h * 0.35, 2.2, rgba("#ffffff", 0.8));
  pen.dot(w * 0.12, h * 0.28, 1.6, rgba("#ffffff", 0.8));
  // cap
  pen.shape(roundRect(-w * 0.24, -h / 2 - h * 0.07, w * 0.48, h * 0.08, 3), "#2f6fd6", { shade: "#1f4c9a", sh: 2, ink: 3.4 });
  // label band
  const ly = -h * 0.06;
  const lh = h * 0.34;
  pen.shape(roundRect(-w / 2, ly, w, lh, 2), "#ffffff", { ink: 3, heavy: 0.3 });
  pen.fill(roundRect(-w / 2 + 2, ly + lh * 0.72, w - 4, lh * 0.22, 1), "#2f6fd6");
  const fs = Math.max(6, Math.round(w * 0.2));
  pen.text("MIRACLE", 0, ly + lh * 0.2, `900 ${fs}px Arial, sans-serif`, "#d23048", { maxW: w * 0.92 });
  pen.text("SPRING", 0, ly + lh * 0.4, `900 ${Math.round(fs * 0.9)}px Arial, sans-serif`, "#2f6fd6", { maxW: w * 0.92 });
  pen.text("WATER", 0, ly + lh * 0.58, `900 ${Math.round(fs * 0.9)}px Arial, sans-serif`, "#2f6fd6", { maxW: w * 0.92 });
  pen.line([[-w * 0.32, -h * 0.28], [-w * 0.32, h * 0.4]], 3, rgba("#ffffff", 0.75));
  c.restore();
  sparkles(pen, x, y - M(0.04) * s, frame, 1.3 * s);
};

// Tiny earpiece pinched between finger and thumb above the fist. glint > 0.5 = HDR glint.
const earpieceHeld = (pen: Pen, x: number, y: number, s: number, glint: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  const skin = SPECS[ch].skin;
  const ex = x + M(0.008) * s;
  const ey = y - M(0.052) * s;
  // thumb (behind) and index finger (front) meeting at the earpiece
  pen.tube([[x - M(0.02) * s, y - M(0.01) * s], [ex - M(0.014) * s, ey + M(0.006) * s]], M(0.019) * s, skin, 3.2);
  const r = M(0.013) * s;
  const col = mix(skin, "#f6d2b8", 0.55);
  pen.shape(ellipse(ex, ey, r * 1.25, r, -0.4), col, { shade: shadeOf(col), sh: r * 0.4, ink: 3.2, heavy: 0.3 });
  pen.dot(ex + r * 0.35, ey + r * 0.2, r * 0.22, rgba(INK, 0.6));
  pen.dot(ex - r * 0.4, ey - r * 0.35, r * 0.28, "#ffffff");
  pen.tube([[x + M(0.022) * s, y - M(0.012) * s], [ex + M(0.016) * s, ey + M(0.002) * s]], M(0.019) * s, skin, 3.2);
  const g = Math.max(0, Math.min(1, (glint - 0.5) * 2));
  if (g > 0.01) {
    const gx = ex - r * 0.4;
    const gy = ey - r * 0.6;
    const R = M(0.05) * s * g;
    const gl = c.createRadialGradient(gx, gy, 0, gx, gy, R);
    gl.addColorStop(0, rgba("#ffffff", 0.9 * g));
    gl.addColorStop(1, rgba("#fff6d8", 0));
    c.fillStyle = gl;
    c.beginPath();
    c.arc(gx, gy, R, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.translate(gx, gy);
    c.rotate(0.3 * Math.sin(frame * 0.3));
    drawTwinkle(pen, 0, 0, M(0.034) * s * (0.6 + 0.4 * g));
    c.restore();
    pen.recordGlow(gx, gy, M(0.01) * s * g, M(0.01) * s * g);
  }
};

// White index card with blue printed lines and a handwritten request
const prayerCard = (pen: Pen, x: number, y: number, rot: number, s: number, sq: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sq, 1);
  const w = M(0.13) * s;
  const h = M(0.08) * s;
  pen.shape(roundRect(-w / 2, -h / 2, w, h, 2), "#fbfaf5", { shade: "#e4e0d6", sh: 3, ink: 3.6 });
  pen.line([[-w / 2 + 2, -h * 0.3], [w / 2 - 2, -h * 0.3]], 1.4, "#e05a5a");
  for (let i = 0; i < 4; i++) pen.line([[-w / 2 + 2, -h * 0.12 + i * h * 0.15], [w / 2 - 2, -h * 0.12 + i * h * 0.15]], 1, rgba("#4a78c8", 0.7));
  for (let i = 0; i < 3; i++) {
    const pts: Pt[] = [];
    const yy = -h * 0.18 + i * h * 0.15;
    const len = w * (0.78 - i * 0.18);
    for (let k = 0; k <= 12; k++) pts.push([-w * 0.4 + (k / 12) * len, yy + Math.sin(k * 2.3 + i) * 1.4]);
    pen.line(pts, 1.4, "#2a3570", true);
  }
  c.restore();
};

// Wooden cane held up high: hand grips the lower shaft, crook at the top (along local -y)
const caneHeld = (pen: Pen, x: number, y: number, rot: number, s: number) => {
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const wood = "#8d5c34";
  const top = -M(0.66) * s;
  const pts: Pt[] = [[0, M(0.18) * s], [0, top]];
  const r = M(0.05) * s;
  for (let i = 1; i <= 10; i++) {
    const a = Math.PI * (i / 10);
    pts.push([r - Math.cos(a) * r, top - Math.sin(a) * r * 1.2]);
  }
  pts.push([2 * r, top + r * 0.4]);
  pen.tube(pts, M(0.02) * s, wood, 2.4);
  pen.dot(0, M(0.18) * s, M(0.012) * s, INK);
  c.restore();
};

// Turned-out trouser pocket: limp lining hanging from the hip
const pocketOut = (pen: Pen, x: number, y: number, rot: number, pull: number) => {
  if (pull <= 0.02) return;
  const c = pen.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = M(0.07);
  const L = M(0.11) * pull;
  const b = new Path2D();
  b.moveTo(-w / 2, 0);
  b.bezierCurveTo(-w * 0.62, L * 0.5, -w * 0.4, L, -w * 0.05, L);
  b.quadraticCurveTo(w * 0.12, L * 0.85, w * 0.25, L * 1.02);
  b.bezierCurveTo(w * 0.5, L * 0.9, w * 0.6, L * 0.4, w / 2, 0);
  b.closePath();
  pen.shape(b, "#f1ece0", { shade: "#d6cdbb", sh: 3, ink: 3.6 });
  pen.line([[-w * 0.2, L * 0.25], [-w * 0.05, L * 0.7]], 1.6, rgba(INK, 0.35));
  if (pull > 0.9) {
    // a bit of lint + a darned patch
    pen.dot(w * 0.1, L * 0.55, 2, rgba(INK, 0.45));
    pen.shape(roundRect(-w * 0.28, L * 0.38, w * 0.22, w * 0.2, 2), "#c9b37f", { ink: 2, heavy: 0.3 });
  }
  c.restore();
};

const moth = (pen: Pen, x: number, y: number, age: number, alpha: number) => {
  if (alpha <= 0.01) return;
  const c = pen.ctx;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(0.25 * Math.sin(age * 0.3));
  const flap = 0.25 + 0.75 * Math.abs(Math.sin(age * 0.9));
  const ww = M(0.032);
  for (const k of [-1, 1]) {
    const wing = new Path2D();
    wing.moveTo(0, -2);
    wing.quadraticCurveTo(k * ww * 0.9, -ww * 1.1 * flap, k * ww, -ww * 0.15 * flap);
    wing.quadraticCurveTo(k * ww * 0.6, ww * 0.5 * flap, 0, 3);
    wing.closePath();
    pen.shape(wing, "#cbbd9f", { shade: "#a99a7b", sh: 2, ink: 2.6, heavy: 0.3 });
    pen.dot(k * ww * 0.5, -ww * 0.3 * flap, 1.8, rgba("#6d5f47", 0.8));
  }
  pen.shape(ellipse(0, 1, M(0.006), M(0.014)), "#7a6a52", { ink: 2.2, heavy: 0.3 });
  pen.line([[-1, -M(0.012)], [-M(0.01), -M(0.024)]], 1.2, INK);
  pen.line([[1, -M(0.012)], [M(0.01), -M(0.024)]], 1.2, INK);
  c.restore();
  // dust puffs left behind
  for (let i = 1; i <= 3; i++) {
    const a = age - i * 4;
    if (a < 0) continue;
    pen.dot(x - i * 6, y + i * 9, 2.2 * (1 - i / 4), rgba("#bdb29a", 0.5 * alpha));
  }
};

// Comic accent strokes radiating from a point (one-shot "pop!")
const popLines = (pen: Pen, x: number, y: number, age: number, radius: number) => {
  const k = Math.min(1, age / 4);
  const fade = 1 - Math.max(0, (age - 6) / 8);
  if (fade <= 0) return;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.9 + (i % 2 ? 0.05 : -0.05);
    const r0 = radius * (0.82 + 0.25 * k);
    const r1 = r0 + radius * (0.22 + 0.1 * (i % 2)) * fade;
    const p0: Pt = [x + Math.cos(a) * r0, y + Math.sin(a) * r0];
    const p1: Pt = [x + Math.cos(a) * r1, y + Math.sin(a) * r1];
    pen.line([p0, p1], 6 * fade, INK);
    pen.line([p0, p1], 2.6 * fade, "#ffe066");
  }
};

export const drawProp = (pen: Pen, q: PropR, at: Pt, hh: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  const [x, y] = at;
  const s = q.s ?? 1;
  const rot = q.rot ?? 0;
  switch (q.kind) {
    case "mic":
      mic(pen, x, y, rot, s, q.data ?? 0, (q.len ?? 0) * hh);
      return;
    case "operaGlasses":
      operaGlasses(pen, x, y, rot, s, q.data ?? 0);
      return;
    case "briefcase":
      briefcase(pen, x, y, s, q.sq ?? 1, q.view ?? 0, q.data ?? 0, q.eject ?? 0, frame);
      return;
    case "vhsTape":
      vhsTape(pen, x, y, rot, s, q.sq ?? 1);
      return;
    case "waterBottle":
      waterBottle(pen, x, y, rot, s, q.data ?? frame);
      return;
    case "earpieceHeld":
      earpieceHeld(pen, x, y, s, q.data ?? 0, ch, frame);
      return;
    case "prayerCard":
      prayerCard(pen, x, y, rot, s, q.sq ?? 1);
      return;
    case "caneHeld":
      caneHeld(pen, x, y, rot, s);
      return;
    case "pocketOut":
      pocketOut(pen, x, y, rot, q.data ?? 1);
      return;
    case "moth":
      moth(pen, x, y, q.data ?? 0, q.alpha ?? 1);
      return;
    case "pop":
      popLines(pen, x, y, q.data ?? 0, (q.len ?? 0.8) * hh);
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
