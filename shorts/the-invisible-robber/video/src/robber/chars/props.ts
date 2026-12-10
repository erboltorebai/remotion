// Hand props drawn in design px (anchor already converted), sized in metres.
import { INK, Pen, type Pt, ellipse, mix, poly, rgba, roundRect, shadeOf } from "./pen";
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

export const drawProp = (pen: Pen, q: PropR, at: Pt, hh: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  const [x, y] = at;
  const s = q.s ?? 1;
  const rot = q.rot ?? 0;
  void hh;
  switch (q.kind) {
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
