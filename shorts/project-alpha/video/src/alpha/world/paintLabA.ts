// Canvas2D textures for World A's "PSYCHICAL RESEARCH LAB" (1979) and its hallway. Cached via canvasTex.
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';
const CHALK = '"DejaVu Sans", sans-serif';

function noise(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, alpha: number, dark = true) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const v = dark ? 0 : 255;
    c.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

const fitText = (
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  px: number,
  family = FONT,
  weight = "bold",
) => {
  let s = px;
  c.font = `${weight} ${s}px ${family}`;
  while (c.measureText(text).width > maxW && s > 8) {
    s -= 2;
    c.font = `${weight} ${s}px ${family}`;
  }
  c.fillText(text, x, y);
};

// ---------------------------------------------------------------- Zener symbols
export type Zener = "circle" | "cross" | "waves" | "square" | "star";
export const ZENERS: Zener[] = ["circle", "cross", "waves", "square", "star"];
export function drawZener(c: CanvasRenderingContext2D, z: Zener, cx: number, cy: number, s: number, color: string, lw: number) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  if (z === "circle") c.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
  if (z === "square") c.rect(cx - s * 0.38, cy - s * 0.38, s * 0.76, s * 0.76);
  if (z === "cross") {
    c.moveTo(cx - s * 0.42, cy);
    c.lineTo(cx + s * 0.42, cy);
    c.moveTo(cx, cy - s * 0.42);
    c.lineTo(cx, cy + s * 0.42);
  }
  if (z === "waves") {
    for (let k = -1; k <= 1; k++) {
      const y = cy + k * s * 0.26;
      c.moveTo(cx - s * 0.42, y);
      for (let x = -0.42; x <= 0.42001; x += 0.02) c.lineTo(cx + x * s, y + Math.sin((x / 0.42) * Math.PI * 2) * s * 0.07);
    }
  }
  if (z === "star") {
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? s * 0.19 : s * 0.46;
      if (i === 0) c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
  }
  c.stroke();
}

/** One Zener card (white card, thick blue symbol, rounded border). Aspect 0.7. */
export const zenerTex = (z: Zener) =>
  canvasTex(
    `zener_${z}`,
    180,
    256,
    (c, w, h) => {
      c.fillStyle = "#fbf7ec";
      c.beginPath();
      c.roundRect(2, 2, w - 4, h - 4, 14);
      c.fill();
      c.strokeStyle = "#2a2a6a";
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(10, 10, w - 20, h - 20, 10);
      c.stroke();
      drawZener(c, z, w / 2, h / 2, w * 0.72, "#1c3fa8", 11);
    },
    false,
  );

/** Cork board (tint-free). 1 tile = the whole board. */
export const corkTex = () =>
  canvasTex(
    "corkA",
    256,
    192,
    (c, w, h) => {
      c.fillStyle = "#c89458";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(77);
      for (let i = 0; i < 2600; i++) {
        const v = r();
        c.fillStyle = v > 0.5 ? `rgba(120,70,30,${0.25 + r() * 0.3})` : `rgba(240,200,140,${0.2 + r() * 0.3})`;
        c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
      }
    },
    false,
  );

// ---------------------------------------------------------------- blackboard
/** Green chalkboard: "ESP?" "PK?", Zener doodles, a bent spoon, arrows, "PSI = ?". 2:1. */
export const labBoardTex = () =>
  canvasTex(
    "labBoardA",
    1024,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#2f5a46");
      g.addColorStop(1, "#264a3b");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // eraser smears
      const r = mulberry32(404);
      for (let i = 0; i < 14; i++) {
        c.fillStyle = `rgba(230,240,230,${0.03 + r() * 0.04})`;
        c.beginPath();
        c.ellipse(r() * w, r() * h, 60 + r() * 120, 20 + r() * 30, r() * 0.6 - 0.3, 0, Math.PI * 2);
        c.fill();
      }
      const chalk = "rgba(248,248,236,0.92)";
      c.fillStyle = chalk;
      c.strokeStyle = chalk;
      c.textAlign = "left";
      c.textBaseline = "alphabetic";
      c.save();
      c.translate(70, 150);
      c.rotate(-0.06);
      c.font = `bold 128px ${CHALK}`;
      c.fillText("ESP?", 0, 0);
      c.restore();
      c.save();
      c.translate(140, 330);
      c.rotate(0.04);
      c.fillStyle = "rgba(255,226,120,0.95)";
      c.font = `bold 132px ${CHALK}`;
      c.fillText("PK?", 0, 0);
      c.restore();
      // underline + circle
      c.lineWidth = 6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(70, 178);
      c.quadraticCurveTo(220, 160, 380, 168);
      c.stroke();
      c.strokeStyle = "rgba(255,170,190,0.9)";
      c.beginPath();
      c.ellipse(275, 290, 190, 85, 0.05, 0, Math.PI * 2);
      c.stroke();
      // Zener doodles row
      const zs: Zener[] = ["circle", "cross", "waves", "square", "star"];
      zs.forEach((z, i) => drawZener(c, z, 520 + i * 98, 95, 70, chalk, 5));
      // bent spoon doodle + arrow
      c.strokeStyle = chalk;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(540, 300);
      c.lineTo(690, 300);
      c.quadraticCurveTo(720, 300, 735, 340);
      c.stroke();
      c.beginPath();
      c.ellipse(752, 372, 22, 34, -0.5, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(600, 240);
      c.quadraticCurveTo(640, 200, 700, 230);
      c.stroke();
      c.beginPath();
      c.moveTo(700, 230);
      c.lineTo(684, 212);
      c.moveTo(700, 230);
      c.lineTo(678, 238);
      c.stroke();
      c.font = `bold 46px ${CHALK}`;
      c.fillStyle = chalk;
      c.fillText("mind?", 585, 200);
      // equation
      c.font = `bold 56px ${SERIF}`;
      c.fillText("Ψ = ?", 820, 300);
      c.font = `bold 40px ${CHALK}`;
      c.fillText("p < 0.05 !!", 560, 450);
      c.fillText("TEST #47", 820, 450);
      c.fillStyle = "rgba(160,220,255,0.9)";
      c.fillText("fuse  →  POP", 60, 450);
      noise(c, w, h, 3000, 405, 0.08, false);
    },
    false,
  );

// ---------------------------------------------------------------- neon sign
/** Neon tube lettering mask (white on transparent), two lines. Colour via the material. */
export const neonLineTex = (text: string, key: string) =>
  canvasTex(
    key,
    1024,
    160,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      let px = 120;
      c.font = `bold ${px}px ${FONT}`;
      while (c.measureText(text).width > w - 60 && px > 20) {
        px -= 4;
        c.font = `bold ${px}px ${FONT}`;
      }
      c.shadowColor = "#ffffff";
      c.shadowBlur = 18;
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.lineWidth = 16;
      c.strokeText(text, w / 2, h / 2 + 4);
      c.shadowBlur = 0;
      c.strokeStyle = "#ffffff";
      c.lineWidth = 7;
      c.strokeText(text, w / 2, h / 2 + 4);
    },
    false,
  );

// ---------------------------------------------------------------- door glass
/** Frosted door glass with gold-leaf lettering (reads correctly from the hallway side). */
export const doorGlassTex = () =>
  canvasTex(
    "labDoorGlassA",
    256,
    320,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#e9eef0");
      g.addColorStop(1, "#cfd8dc");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      noise(c, w, h, 3500, 515, 0.12, false);
      noise(c, w, h, 1500, 516, 0.06);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#1a1418";
      fitText(c, "PSYCHICAL", w / 2 + 2, 92, w - 30, 40, SERIF);
      fitText(c, "RESEARCH", w / 2 + 2, 140, w - 30, 40, SERIF);
      fitText(c, "LAB", w / 2 + 2, 188, w - 30, 40, SERIF);
      c.fillStyle = "#c8962c";
      fitText(c, "PSYCHICAL", w / 2, 90, w - 30, 40, SERIF);
      fitText(c, "RESEARCH", w / 2, 138, w - 30, 40, SERIF);
      fitText(c, "LAB", w / 2, 186, w - 30, 40, SERIF);
      c.fillStyle = "#2a2226";
      fitText(c, "ROOM 104", w / 2, 248, w - 60, 20, FONT);
      c.fillStyle = "#c8962c";
      c.fillRect(40, 214, w - 80, 3);
    },
    false,
  );

// ---------------------------------------------------------------- floors / walls / ceiling
/** 70s vinyl floor tiles: cream / caramel checker with speckle. 1 tile = 0.6 m (2x2 tiles). */
export const labFloorTex = () =>
  canvasTex("labFloorA", 256, 256, (c, w, h) => {
    const s = w / 2;
    const cols = ["#efe2c2", "#d6a066"];
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        c.fillStyle = cols[(i + j) % 2];
        c.fillRect(i * s, j * s, s, s);
      }
    const r = mulberry32(919);
    for (let k = 0; k < 2400; k++) {
      c.fillStyle = r() > 0.5 ? `rgba(90,50,20,${0.08 + r() * 0.15})` : `rgba(255,255,255,${0.1 + r() * 0.15})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    c.fillStyle = "rgba(60,35,20,0.35)";
    c.fillRect(0, 0, w, 2);
    c.fillRect(0, s, w, 2);
    c.fillRect(0, 0, 2, h);
    c.fillRect(s, 0, 2, h);
  });

/** Hallway terrazzo (cool grey-green with chips). 1 tile = 1.2 m. */
export const terrazzoTex = () =>
  canvasTex("terrazzoA", 256, 256, (c, w, h) => {
    c.fillStyle = "#d9d6c6";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(3030);
    const chips = ["#8a8f7a", "#b9a27a", "#f4efe0", "#6c7a6a", "#c47a4a"];
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = chips[Math.floor(r() * chips.length)];
      c.beginPath();
      c.ellipse(r() * w, r() * h, 0.8 + r() * 2.2, 0.8 + r() * 1.6, r() * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "rgba(80,70,60,0.5)";
    c.fillRect(0, 0, w, 2);
    c.fillRect(0, 0, 2, h);
  });

/** Acoustic ceiling tile with pinholes and a T-bar grid. 1 tile = 1.2 m (2x2 tiles of 0.6). */
export const ceilingTileTex = () =>
  canvasTex("ceilTileA", 256, 256, (c, w, h) => {
    c.fillStyle = "#f3eedf";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(611);
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = `rgba(90,80,70,${0.15 + r() * 0.35})`;
      c.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    c.fillStyle = "#cfc6b0";
    c.fillRect(0, 0, w, 5);
    c.fillRect(0, h / 2 - 2, w, 5);
    c.fillRect(0, 0, 5, h);
    c.fillRect(w / 2 - 2, 0, 5, h);
  });

/** Fluorescent troffer: prismatic lens panel (bright, tint via glow colour). */
export const trofferTex = () =>
  canvasTex(
    "troffer",
    128,
    256,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(200,210,220,0.6)";
      for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) c.fillRect(x, y, 3, 3);
      c.fillStyle = "#bfc3c8";
      c.fillRect(0, 0, w, 8);
      c.fillRect(0, h - 8, w, 8);
      c.fillRect(0, 0, 8, h);
      c.fillRect(w - 8, 0, 8, h);
    },
    false,
  );

/** Painted block wall for the hallway (cream cinder block). 1 tile = 1.6 x 0.8 m. */
export const blockWallTex = () =>
  canvasTex("blockWallA", 256, 128, (c, w, h) => {
    c.fillStyle = "#c9bfa6";
    c.fillRect(0, 0, w, h);
    const rows = 4;
    const bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? w / 4 : 0;
      for (let k = -1; k < 3; k++) {
        const x = k * (w / 2) + off;
        c.fillStyle = "#f2ead6";
        c.fillRect(x + 2, r * bh + 2, w / 2 - 4, bh - 4);
        c.fillStyle = "rgba(255,255,255,0.4)";
        c.fillRect(x + 2, r * bh + 2, w / 2 - 4, 2);
      }
    }
    noise(c, w, h, 900, 717, 0.07);
  });

// ---------------------------------------------------------------- lockers / hallway
/** One locker door (tint): vents at the top and bottom, number plate, handle. Aspect 0.4 x 1.8 m. */
export const lockerTex = (n: number) =>
  canvasTex(
    `locker${n}`,
    96,
    384,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(0, 0, 3, h);
      c.fillRect(w - 3, 0, 3, h);
      c.fillStyle = "rgba(255,255,255,0.6)";
      c.fillRect(4, 0, 2, h);
      for (const y0 of [24, h - 70]) {
        for (let i = 0; i < 6; i++) {
          c.fillStyle = "rgba(20,15,20,0.75)";
          c.fillRect(20, y0 + i * 8, w - 40, 3.5);
        }
      }
      c.fillStyle = "#e9e2cf";
      c.fillRect(w / 2 - 16, 90, 32, 18);
      c.fillStyle = "#1a1418";
      c.font = `bold 13px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(n), w / 2, 100);
      c.fillStyle = "#c0c4c8";
      c.fillRect(w - 30, h / 2 - 22, 10, 44);
      c.fillStyle = "rgba(0,0,0,0.4)";
      c.fillRect(w - 30, h / 2 + 18, 10, 4);
    },
    false,
  );

/** Hallway notice board: flyers ("ESP TESTS TODAY!", "CHESS CLUB", "DISCO NITE", "LOST: CALCULATOR"). */
export const noticeBoardTex = () =>
  canvasTex(
    "noticeBoardA",
    512,
    320,
    (c, w, h) => {
      c.fillStyle = "#c89458";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(88);
      for (let i = 0; i < 3000; i++) {
        c.fillStyle = r() > 0.5 ? `rgba(120,70,30,${0.25 + r() * 0.3})` : `rgba(240,200,140,${0.2 + r() * 0.3})`;
        c.fillRect(r() * w, r() * h, 2, 2);
      }
      const flyers: { x: number; y: number; w: number; h: number; bg: string; fg: string; lines: string[]; rot: number }[] = [
        { x: 24, y: 26, w: 150, h: 150, bg: "#ffe14a", fg: "#5a1a6a", lines: ["VOLUNTEERS", "WANTED!", "ESP TESTS", "ROOM 104"], rot: -0.05 },
        { x: 196, y: 18, w: 128, h: 110, bg: "#ffffff", fg: "#222", lines: ["CHESS", "CLUB", "THURS 7PM"], rot: 0.04 },
        { x: 344, y: 30, w: 144, h: 160, bg: "#ff6fae", fg: "#2a0a3a", lines: ["DISCO", "NITE", "FRI ★", "GYM"], rot: 0.06 },
        { x: 190, y: 150, w: 140, h: 140, bg: "#8fd3ff", fg: "#0a2a4a", lines: ["LOST:", "CALCULATOR", "(TI-30)", "REWARD"], rot: -0.03 },
        { x: 30, y: 196, w: 140, h: 104, bg: "#ffffff", fg: "#a8261a", lines: ["BAKE SALE", "TUES"], rot: 0.05 },
        { x: 352, y: 210, w: 130, h: 92, bg: "#b6ef8a", fg: "#1a3a10", lines: ["RIDE", "BOARD"], rot: -0.07 },
      ];
      for (const f of flyers) {
        c.save();
        c.translate(f.x + f.w / 2, f.y + f.h / 2);
        c.rotate(f.rot);
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(-f.w / 2 + 4, -f.h / 2 + 5, f.w, f.h);
        c.fillStyle = f.bg;
        c.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
        c.fillStyle = f.fg;
        c.textAlign = "center";
        c.textBaseline = "middle";
        const lh = (f.h - 16) / f.lines.length;
        f.lines.forEach((l, i) => fitText(c, l, 0, -f.h / 2 + 8 + lh * (i + 0.5), f.w - 14, Math.min(30, lh * 0.8)));
        c.fillStyle = "#d42a2a";
        c.beginPath();
        c.arc(0, -f.h / 2 + 6, 5, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    },
    false,
  );

// ---------------------------------------------------------------- dials / meters
/** Panel-meter face "AMPS": cream arc scale 0-10 with a red zone. Needle is geometry. 4:3. */
export const meterFaceTex = (label = "AMPS") =>
  canvasTex(
    `meterFace_${label}`,
    256,
    192,
    (c, w, h) => {
      c.fillStyle = "#f6efd8";
      c.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.86;
      const R = h * 0.68;
      const a0 = -Math.PI * 0.8;
      const a1 = -Math.PI * 0.2;
      c.lineWidth = 10;
      c.strokeStyle = "#d8322a";
      c.beginPath();
      c.arc(cx, cy, R, a0 + (a1 - a0) * 0.8, a1);
      c.stroke();
      c.strokeStyle = "#1a1418";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, R, a0, a1);
      c.stroke();
      c.fillStyle = "#1a1418";
      c.font = `bold 15px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let i = 0; i <= 10; i++) {
        const a = a0 + ((a1 - a0) * i) / 10;
        const big = i % 2 === 0;
        c.lineWidth = big ? 3 : 2;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        c.lineTo(cx + Math.cos(a) * (R - (big ? 16 : 9)), cy + Math.sin(a) * (R - (big ? 16 : 9)));
        c.stroke();
        if (big) c.fillText(String(i), cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30));
      }
      c.font = `bold 22px ${FONT}`;
      c.fillText(label, cx, cy - 34);
    },
    false,
  );

/** Round gauge face (tint ring via geometry). idx changes the label. */
export const gaugeFaceTex = (label: string) =>
  canvasTex(
    `gaugeFace_${label}`,
    192,
    192,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      c.fillStyle = "#fbf6e6";
      c.beginPath();
      c.arc(cx, cy, w / 2, 0, Math.PI * 2);
      c.fill();
      const a0 = Math.PI * 0.75;
      const a1 = Math.PI * 2.25;
      c.strokeStyle = "#2a8a3a";
      c.lineWidth = 9;
      c.beginPath();
      c.arc(cx, cy, w * 0.38, a0, a0 + (a1 - a0) * 0.55);
      c.stroke();
      c.strokeStyle = "#f2b632";
      c.beginPath();
      c.arc(cx, cy, w * 0.38, a0 + (a1 - a0) * 0.55, a0 + (a1 - a0) * 0.8);
      c.stroke();
      c.strokeStyle = "#d8322a";
      c.beginPath();
      c.arc(cx, cy, w * 0.38, a0 + (a1 - a0) * 0.8, a1);
      c.stroke();
      c.strokeStyle = "#1a1418";
      c.lineWidth = 2;
      for (let i = 0; i <= 12; i++) {
        const a = a0 + ((a1 - a0) * i) / 12;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * w * 0.44, cy + Math.sin(a) * w * 0.44);
        c.lineTo(cx + Math.cos(a) * w * 0.33, cy + Math.sin(a) * w * 0.33);
        c.stroke();
      }
      c.fillStyle = "#1a1418";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, label, cx, cy + w * 0.24, w * 0.5, 20);
    },
    false,
  );

// ---------------------------------------------------------------- tags / signs / posters
/** Manila specimen tag with a number ("#7"). */
export const tagTex = (n: number) =>
  canvasTex(
    `specTag${n}`,
    96,
    56,
    (c, w, h) => {
      c.fillStyle = "#f2d9a0";
      c.beginPath();
      c.moveTo(14, 0);
      c.lineTo(w, 0);
      c.lineTo(w, h);
      c.lineTo(14, h);
      c.lineTo(0, h / 2);
      c.closePath();
      c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(14, h / 2, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#c0281e";
      c.font = `bold 30px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(`#${n}`, w * 0.6, h / 2 + 2);
    },
    false,
  );

/** Strict-variant warning sign: "NO TOUCHING!" with a crossed hand. 4:3. */
export const noTouchTex = () =>
  canvasTex(
    "noTouchA",
    256,
    192,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#d8231e";
      c.fillRect(0, 0, w, 56);
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, "NO TOUCHING!", w / 2, 30, w - 20, 40);
      // hand
      c.fillStyle = "#f2c79a";
      c.strokeStyle = "#1a1418";
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(w / 2 - 28, 92, 56, 60, 14);
      c.fill();
      c.stroke();
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.roundRect(w / 2 - 28 + i * 14, 70, 13, 32, 6);
        c.fill();
        c.stroke();
      }
      c.strokeStyle = "#d8231e";
      c.lineWidth = 9;
      c.beginPath();
      c.arc(w / 2, 118, 54, 0, Math.PI * 2);
      c.moveTo(w / 2 - 38, 80);
      c.lineTo(w / 2 + 38, 156);
      c.stroke();
      c.fillStyle = "#1a1418";
      fitText(c, "ONE OBJECT AT A TIME", w / 2, 180, w - 20, 15);
    },
    false,
  );

/** Wall posters. 0 "BRAIN WAVES" chart, 1 "THE MIND" eye poster, 2 periodic-table style "ELEMENTS", 3 "SILENCE - TEST IN PROGRESS". 3:4. */
export const labPosterTex = (idx: number) =>
  canvasTex(
    `labPoster${idx}`,
    300,
    400,
    (c, w, h) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (idx === 0) {
        c.fillStyle = "#f6edd6";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#3a2a5a";
        fitText(c, "BRAIN WAVES", w / 2, 40, w - 30, 36);
        const rows: [string, string, number, number][] = [
          ["BETA", "#d8322a", 7, 9],
          ["ALPHA", "#e07a1e", 4, 14],
          ["THETA", "#2a8a3a", 2.4, 20],
          ["DELTA", "#1c3fa8", 1.2, 26],
          ["PSI ?", "#9a2ac8", 5.5, 22],
        ];
        rows.forEach(([n, col, f, a], i) => {
          const y = 100 + i * 64;
          c.fillStyle = "#1a1418";
          c.font = `bold 18px ${FONT}`;
          c.textAlign = "left";
          c.fillText(n, 14, y);
          c.strokeStyle = col;
          c.lineWidth = 3.5;
          c.beginPath();
          for (let x = 0; x <= 190; x += 2) {
            const yy = y + Math.sin((x / 190) * Math.PI * 2 * f) * a * (i === 4 ? (Math.sin(x * 0.13) > 0 ? 1 : 0.3) : 1);
            if (x === 0) c.moveTo(96 + x, yy);
            else c.lineTo(96 + x, yy);
          }
          c.stroke();
          c.textAlign = "center";
        });
      } else if (idx === 1) {
        const g = c.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, w);
        g.addColorStop(0, "#ff9a3c");
        g.addColorStop(0.5, "#c8326a");
        g.addColorStop(1, "#3a1460");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // rays
        c.strokeStyle = "rgba(255,230,140,0.5)";
        c.lineWidth = 6;
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          c.beginPath();
          c.moveTo(w / 2 + Math.cos(a) * 80, h * 0.45 + Math.sin(a) * 80);
          c.lineTo(w / 2 + Math.cos(a) * 220, h * 0.45 + Math.sin(a) * 220);
          c.stroke();
        }
        // eye
        c.fillStyle = "#fff6e0";
        c.beginPath();
        c.ellipse(w / 2, h * 0.45, 92, 50, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#2ab8c8";
        c.beginPath();
        c.arc(w / 2, h * 0.45, 38, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#1a1418";
        c.beginPath();
        c.arc(w / 2, h * 0.45, 18, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(w / 2 + 10, h * 0.45 - 10, 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffe48a";
        fitText(c, "THE MIND", w / 2, 50, w - 30, 46, SERIF);
        fitText(c, "KNOWS", w / 2, h - 80, w - 30, 44, SERIF);
        c.font = `bold 18px ${FONT}`;
        c.fillStyle = "#ffffff";
        c.fillText("SYMPOSIUM 1979", w / 2, h - 34);
      } else if (idx === 2) {
        c.fillStyle = "#f8f4ea";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#1a1418";
        fitText(c, "ELEMENTS", w / 2, 34, w - 30, 30);
        const cols = ["#ffb4a8", "#ffd88a", "#b6e6a0", "#a8d4ff", "#e0b8ff"];
        const r = mulberry32(12);
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 9; i++) {
            if (j < 2 && i > 1 && i < 7) continue;
            c.fillStyle = cols[Math.floor(r() * cols.length)];
            c.fillRect(16 + i * 30, 70 + j * 42, 27, 38);
            c.fillStyle = "#1a1418";
            c.font = `bold 13px ${FONT}`;
            c.fillText(String.fromCharCode(65 + Math.floor(r() * 26)) + (r() > 0.5 ? String.fromCharCode(97 + Math.floor(r() * 26)) : ""), 30 + i * 30, 90 + j * 42);
          }
      } else {
        c.fillStyle = "#1c3fa8";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffffff";
        c.fillRect(14, 14, w - 28, h - 28);
        c.fillStyle = "#1c3fa8";
        c.fillRect(22, 22, w - 44, h - 44);
        c.fillStyle = "#ffffff";
        fitText(c, "SILENCE", w / 2, 120, w - 60, 56);
        fitText(c, "TEST IN", w / 2, 210, w - 60, 40);
        fitText(c, "PROGRESS", w / 2, 260, w - 60, 40);
        c.fillStyle = "#ffe14a";
        c.beginPath();
        c.arc(w / 2, 330, 22, 0, Math.PI * 2);
        c.fill();
      }
    },
    false,
  );

/** Window view: autumn campus (day) or dusk blue with lit windows (evening). */
export const labWindowTex = (night: boolean) =>
  canvasTex(
    night ? "labWinNightA" : "labWinDayA",
    256,
    256,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      if (night) {
        g.addColorStop(0, "#1a1d4a");
        g.addColorStop(0.6, "#3a3a7a");
        g.addColorStop(1, "#7a4a7a");
      } else {
        g.addColorStop(0, "#5fb4ff");
        g.addColorStop(0.7, "#bfe6ff");
        g.addColorStop(1, "#ffe9c4");
      }
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // far building
      c.fillStyle = night ? "#2a2238" : "#b5513a";
      c.fillRect(20, 120, 150, 140);
      c.fillRect(70, 80, 50, 50);
      c.beginPath();
      c.moveTo(66, 80);
      c.lineTo(95, 40);
      c.lineTo(124, 80);
      c.fill();
      const r = mulberry32(night ? 9 : 8);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 5; i++) {
          c.fillStyle = night ? (r() > 0.4 ? "#ffd27a" : "#3a3050") : "#e8dcc0";
          c.fillRect(32 + i * 28, 140 + j * 36, 14, 22);
        }
      // trees
      const tc = night ? ["#2a2a3a", "#33304a"] : ["#e8812a", "#c8452e", "#f2b632"];
      for (let i = 0; i < 9; i++) {
        c.fillStyle = tc[i % tc.length];
        c.beginPath();
        c.arc(r() * w, 190 + r() * 40, 26 + r() * 22, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = night ? "#1a2a1a" : "#7bb34f";
      c.fillRect(0, 230, w, 30);
      if (night) {
        c.fillStyle = "#fff6d8";
        c.beginPath();
        c.arc(200, 50, 14, 0, Math.PI * 2);
        c.fill();
      }
    },
    false,
  );

/** Steel matcap: toon-banded studio reflection with a bright horizon band (spoons, forks, chrome). */
export const steelMatcapTex = () =>
  canvasTex(
    "steelMatcapA",
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#000";
      c.fillRect(0, 0, w, h);
      c.save();
      c.beginPath();
      c.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
      c.clip();
      // vertical bands (top = sky/ceiling, then a sharp bright window band, then dark floor reflection)
      const bands: [number, string][] = [
        [0.0, "#e8ecf2"],
        [0.18, "#c4cad6"],
        [0.34, "#ffffff"],
        [0.43, "#8e94a4"],
        [0.58, "#5a5c6a"],
        [0.74, "#7a6e66"],
        [0.88, "#a89a8a"],
      ];
      for (let i = 0; i < bands.length; i++) {
        const y0 = bands[i][0] * h;
        const y1 = (i + 1 < bands.length ? bands[i + 1][0] : 1) * h;
        c.fillStyle = bands[i][1];
        c.fillRect(0, y0, w, y1 - y0);
      }
      // a bright diagonal glint
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.ellipse(w * 0.33, h * 0.24, w * 0.12, h * 0.05, -0.6, 0, Math.PI * 2);
      c.fill();
      // rim darkening (toon)
      c.strokeStyle = "#3a3c48";
      c.lineWidth = w * 0.07;
      c.beginPath();
      c.arc(w / 2, h / 2, w / 2 - w * 0.035, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    },
    false,
  );

/** Four-point twinkle star (white, alpha). */
export const twinkleTexA = () =>
  canvasTex(
    "twinkleA",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.15, "rgba(255,255,255,0.6)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(cx, 0);
      c.quadraticCurveTo(cx + 4, cy - 4, w, cy);
      c.quadraticCurveTo(cx + 4, cy + 4, cx, h);
      c.quadraticCurveTo(cx - 4, cy + 4, 0, cy);
      c.quadraticCurveTo(cx - 4, cy - 4, cx, 0);
      c.fill();
    },
    false,
  );

/** Small puffy smoke blob (white, soft alpha). */
export const smokeTexA = () =>
  canvasTex(
    "smokeA",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const r = mulberry32(55);
      for (let i = 0; i < 7; i++) {
        const x = w / 2 + (r() - 0.5) * w * 0.4;
        const y = h / 2 + (r() - 0.5) * h * 0.4;
        const rad = w * (0.18 + r() * 0.12);
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, "rgba(255,255,255,0.8)");
        g.addColorStop(0.7, "rgba(255,255,255,0.5)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fill();
      }
    },
    false,
  );

/** Yellow/black hazard tape stripe (for the strict floor line). 1 tile = 0.5 m. */
export const hazardTapeTex = () =>
  canvasTex("hazardTapeA", 128, 32, (c, w, h) => {
    c.fillStyle = "#ffd21f";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1418";
    for (let x = -h; x < w + h; x += 32) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + 16, h);
      c.lineTo(x + 16 + h, 0);
      c.lineTo(x + h, 0);
      c.closePath();
      c.fill();
    }
  });

/** Reel-to-reel / VU meter face (green-black window with a scale). */
export const vuTex = () =>
  canvasTex(
    "vuA",
    128,
    80,
    (c, w, h) => {
      c.fillStyle = "#f2e6b0";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#1a1418";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(w / 2, h * 1.1, h * 0.85, -Math.PI * 0.78, -Math.PI * 0.22);
      c.stroke();
      c.strokeStyle = "#d8322a";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(w / 2, h * 1.1, h * 0.85, -Math.PI * 0.34, -Math.PI * 0.22);
      c.stroke();
      c.fillStyle = "#1a1418";
      c.font = `bold 14px ${FONT}`;
      c.textAlign = "center";
      c.fillText("VU", w / 2, h * 0.62);
    },
    false,
  );

/** Typed sheets / clipboard paper with lines of "text". */
export const paperTex = (seed: number) =>
  canvasTex(
    `paperA${seed}`,
    128,
    168,
    (c, w, h) => {
      c.fillStyle = "#fbf8ee";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(seed);
      c.fillStyle = "rgba(30,30,50,0.55)";
      for (let y = 16; y < h - 12; y += 9) {
        const lw = (w - 24) * (0.55 + r() * 0.45);
        c.fillRect(12, y, lw, 3);
      }
    },
    false,
  );

