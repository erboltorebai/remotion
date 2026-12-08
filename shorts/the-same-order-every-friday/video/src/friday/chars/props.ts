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

export const drawProp = (pen: Pen, q: PropR, at: Pt, hh: number, ch: CharId, frame: number) => {
  const c = pen.ctx;
  const [x, y] = at;
  const s = q.s ?? 1;
  const rot = q.rot ?? 0;
  void hh;
  void ch;
  void frame;
  switch (q.kind) {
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
