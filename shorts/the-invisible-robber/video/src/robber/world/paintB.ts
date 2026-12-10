// World B Canvas2D textures (police interrogation room, psychology office, hero lemon).
// All cached through `canvasTex` from the shared toolkit; nothing here is downloaded.
import * as THREE from "three";
import { mulberry32 } from "./toon";
import { canvasTex } from "./paint";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';
const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';

function specks(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  seed: number,
  rgb: string,
  alpha: number,
  size = 2,
) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${rgb},${alpha * (0.3 + 0.7 * r())})`;
    const s = 0.6 + r() * size;
    c.fillRect(r() * w, r() * h, s, s);
  }
}

// ================================================================== POLICE ROOM
/** Painted cinder block, greyscale (tint with material colour). 1 tile = 0.8 m x 0.8 m (2 blocks x 4 courses). */
export const cinderTex = () =>
  canvasTex("b_cinder", 256, 256, (c, w, h) => {
    c.fillStyle = "#9a9a9a";
    c.fillRect(0, 0, w, h);
    const rows = 4;
    const bh = h / rows;
    const bw = w / 2;
    const rnd = mulberry32(301);
    for (let r = 0; r < rows; r++) {
      for (let k = -1; k < 3; k++) {
        const x = k * bw + (r % 2 ? bw / 2 : 0);
        const y = r * bh;
        const v = 236 + rnd() * 14;
        const g = c.createLinearGradient(0, y, 0, y + bh);
        g.addColorStop(0, `rgb(${v + 8},${v + 8},${v + 8})`);
        g.addColorStop(0.75, `rgb(${v},${v},${v})`);
        g.addColorStop(1, `rgb(${v - 30},${v - 30},${v - 30})`);
        c.fillStyle = g;
        c.beginPath();
        c.roundRect(x + 3, y + 3, bw - 6, bh - 6, 5);
        c.fill();
        // pitted block face under thick paint
        const pr = mulberry32(400 + r * 7 + k);
        for (let i = 0; i < 40; i++) {
          c.fillStyle = `rgba(90,90,90,${0.05 + pr() * 0.08})`;
          c.beginPath();
          c.arc(x + 6 + pr() * (bw - 12), y + 6 + pr() * (bh - 12), 0.8 + pr() * 1.8, 0, 7);
          c.fill();
        }
      }
    }
    // occasional scuffs
    specks(c, w, h, 900, 302, "60,60,60", 0.08, 2.5);
  });

/** Speckled VCT floor tiles, two greys (tint). 1 tile = 0.6 m (2x2 tiles). */
export const vctTex = () =>
  canvasTex("b_vct", 256, 256, (c, w, h) => {
    const tones = ["#e9e9e4", "#d2d4cc"];
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        c.fillStyle = tones[(i + j) % 2];
        c.fillRect(i * 128, j * 128, 128, 128);
      }
    specks(c, w, h, 2600, 311, "70,75,70", 0.35, 2.2);
    specks(c, w, h, 900, 312, "255,255,255", 0.5, 1.6);
    c.strokeStyle = "rgba(40,40,40,0.35)";
    c.lineWidth = 2;
    c.strokeRect(1, 1, 127, 127);
    c.strokeRect(129, 129, 126, 126);
    c.strokeRect(129, 1, 126, 127);
    c.strokeRect(1, 129, 127, 126);
  });

/** Acoustic ceiling tiles with fissures and a T-bar grid. 1 tile = 1.2 m (2x2 tiles). */
export const acousticTex = () =>
  canvasTex("b_acoustic", 256, 256, (c, w, h) => {
    c.fillStyle = "#f2f0ea";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(321);
    for (let i = 0; i < 700; i++) {
      c.strokeStyle = `rgba(110,105,95,${0.15 + r() * 0.25})`;
      c.lineWidth = 1;
      const x = r() * w;
      const y = r() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 7, y + (r() - 0.5) * 7);
      c.stroke();
    }
    c.fillStyle = "#c9c9c4";
    c.fillRect(0, 0, w, 5);
    c.fillRect(0, 126, w, 5);
    c.fillRect(0, 0, 5, h);
    c.fillRect(126, 0, 5, h);
  });

/** Brown water stain decal (alpha). */
export const waterStainTex = () =>
  canvasTex(
    "b_stain",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const r = mulberry32(331);
      for (let ring = 0; ring < 3; ring++) {
        c.beginPath();
        for (let k = 0; k <= 40; k++) {
          const a = (k / 40) * Math.PI * 2;
          const rad = (0.42 - ring * 0.1) * w * (0.85 + r() * 0.25);
          const x = w / 2 + Math.cos(a) * rad;
          const y = h / 2 + Math.sin(a) * rad * 0.8;
          if (k === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.closePath();
        c.fillStyle = `rgba(150,110,50,${0.12 + ring * 0.05})`;
        c.fill();
        c.strokeStyle = "rgba(120,80,30,0.35)";
        c.lineWidth = 2;
        c.stroke();
      }
    },
    false,
  );

/** One-way mirror glass: dark smoky blue with diagonal reflection streaks. */
export const oneWayTex = () =>
  canvasTex(
    "b_oneway",
    512,
    256,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#3b4a55");
      g.addColorStop(0.5, "#1f2a33");
      g.addColorStop(1, "#141b22");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // reflection streaks
      const streak = (x0: number, wd: number, a: number) => {
        c.fillStyle = `rgba(200,225,235,${a})`;
        c.beginPath();
        c.moveTo(x0, h);
        c.lineTo(x0 + wd, h);
        c.lineTo(x0 + wd + h * 0.7, 0);
        c.lineTo(x0 + h * 0.7, 0);
        c.closePath();
        c.fill();
      };
      streak(40, 70, 0.1);
      streak(130, 18, 0.12);
      streak(330, 46, 0.07);
      streak(395, 10, 0.1);
      // faint silhouettes of the people behind the glass (comic)
      c.fillStyle = "rgba(0,0,0,0.22)";
      for (const [x, s] of [
        [0.66, 1],
        [0.79, 0.9],
      ] as const) {
        c.beginPath();
        c.ellipse(w * x, h * 0.42, 22 * s, 27 * s, 0, 0, 7);
        c.fill();
        c.beginPath();
        c.ellipse(w * x, h * 0.95, 48 * s, 60 * s, 0, 0, 7);
        c.fill();
      }
      // a glowing coffee cup ember dot behind the glass
      c.fillStyle = "rgba(255,170,90,0.25)";
      c.beginPath();
      c.arc(w * 0.73, h * 0.75, 4, 0, 7);
      c.fill();
    },
    false,
  );

/** Simple sign: dark text on a coloured plate. */
export const signTex = (key: string, lines: string[], bg: string, fg: string, w = 512, h = 192) =>
  canvasTex(
    `b_sign_${key}`,
    w,
    h,
    (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = fg;
      c.lineWidth = 10;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const n = lines.length;
      const fs = Math.min(h * 0.62 / n, (w * 1.6) / Math.max(...lines.map((l) => l.length)));
      c.font = `bold ${fs}px ${FONT}`;
      lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (n - 1) / 2) * fs * 1.15 + 2));
    },
    false,
  );

/** "NO SMOKING" sign with the circle-slash icon. */
export const noSmokingTex = () =>
  canvasTex(
    "b_nosmoke",
    384,
    256,
    (c, w, h) => {
      c.fillStyle = "#f4f1e6";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#1c1c1c";
      c.lineWidth = 8;
      c.strokeRect(6, 6, w - 12, h - 12);
      const cx = w / 2;
      const cy = 100;
      c.fillStyle = "#3a3a3a";
      c.fillRect(cx - 52, cy - 7, 84, 14);
      c.fillStyle = "#e8873a";
      c.fillRect(cx + 32, cy - 7, 14, 14);
      c.strokeStyle = "rgba(120,120,120,0.8)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx + 46, cy - 10);
      c.bezierCurveTo(cx + 56, cy - 30, cx + 40, cy - 40, cx + 52, cy - 58);
      c.stroke();
      c.strokeStyle = "#cc2a22";
      c.lineWidth = 14;
      c.beginPath();
      c.arc(cx, cy, 70, 0, 7);
      c.stroke();
      c.beginPath();
      c.moveTo(cx - 50, cy - 50);
      c.lineTo(cx + 50, cy + 50);
      c.stroke();
      c.fillStyle = "#1c1c1c";
      c.font = `bold 44px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("NO SMOKING", cx, 214);
    },
    false,
  );

/** Manila case file cover with a typed label. */
export const caseFileTex = () =>
  canvasTex(
    "b_casefile",
    512,
    384,
    (c, w, h) => {
      c.fillStyle = "#e3c27e";
      c.fillRect(0, 0, w, h);
      specks(c, w, h, 1500, 341, "120,90,40", 0.15, 2);
      c.fillStyle = "#f7f0dc";
      c.fillRect(150, 70, 300, 92);
      c.strokeStyle = "#7a5a2a";
      c.lineWidth = 3;
      c.strokeRect(150, 70, 300, 92);
      c.fillStyle = "#222";
      c.font = `bold 34px ${MONO}`;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText("CASE 95-0419", 165, 100);
      c.font = `28px ${MONO}`;
      c.fillText("ROBBERY x2", 165, 138);
      c.fillStyle = "rgba(200,40,40,0.85)";
      c.save();
      c.translate(300, 270);
      c.rotate(-0.15);
      c.strokeStyle = "rgba(200,40,40,0.85)";
      c.lineWidth = 7;
      c.strokeRect(-130, -38, 260, 76);
      c.font = `bold 52px ${FONT}`;
      c.textAlign = "center";
      c.fillText("SOLVED", 0, 4);
      c.restore();
      // coffee ring (comic)
      c.strokeStyle = "rgba(110,70,30,0.35)";
      c.lineWidth = 6;
      c.beginPath();
      c.arc(90, 300, 44, 0.3, 5.9);
      c.stroke();
    },
    false,
  );

/** The grainy CCTV still shown on the interrogation TV: a bank lobby and a very visible grinning man. */
export const cctvPictureTex = () =>
  canvasTex(
    "b_cctv",
    512,
    384,
    (c, w, h) => {
      // lobby, seen from a high corner
      c.fillStyle = "#7d8790";
      c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#a7b0b6");
      g.addColorStop(0.5, "#8a949b");
      g.addColorStop(1, "#5a636a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // floor tiles in perspective
      c.strokeStyle = "rgba(40,45,50,0.35)";
      c.lineWidth = 2;
      for (let i = -6; i <= 12; i++) {
        c.beginPath();
        c.moveTo(w * 0.5 + i * 18, h * 0.38);
        c.lineTo(w * 0.5 + i * 90 - 200, h);
        c.stroke();
      }
      for (let j = 0; j < 7; j++) {
        const y = h * 0.38 + Math.pow(j / 6, 1.6) * h * 0.62;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      // teller counter
      c.fillStyle = "#4a5258";
      c.fillRect(w * 0.05, h * 0.2, w * 0.55, h * 0.16);
      c.fillStyle = "#bfc7cc";
      c.fillRect(w * 0.05, h * 0.03, w * 0.55, h * 0.17);
      c.strokeStyle = "#3a4045";
      c.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(w * (0.05 + i * 0.1375), h * 0.03);
        c.lineTo(w * (0.05 + i * 0.1375), h * 0.36);
        c.stroke();
      }
      // the robber: bean head, big grin, windbreaker
      const cx = w * 0.62;
      const cy = h * 0.5;
      c.fillStyle = "#2f363b";
      c.beginPath();
      c.ellipse(cx, cy + 105, 70, 80, 0, 0, 7);
      c.fill();
      c.fillStyle = "#4d5357";
      c.beginPath();
      c.ellipse(cx, cy, 52, 62, 0, 0, 7);
      c.fill();
      c.fillStyle = "#1e2326";
      c.beginPath();
      c.ellipse(cx, cy - 46, 46, 22, 0, Math.PI, 0);
      c.fill();
      // eyes looking up at the camera
      c.fillStyle = "#e6ecee";
      c.beginPath();
      c.ellipse(cx - 18, cy - 10, 9, 11, 0, 0, 7);
      c.ellipse(cx + 18, cy - 10, 9, 11, 0, 0, 7);
      c.fill();
      c.fillStyle = "#111";
      c.beginPath();
      c.arc(cx - 18, cy - 14, 4.5, 0, 7);
      c.arc(cx + 18, cy - 14, 4.5, 0, 7);
      c.fill();
      // grin
      c.fillStyle = "#f2f5f6";
      c.beginPath();
      c.moveTo(cx - 30, cy + 18);
      c.quadraticCurveTo(cx, cy + 58, cx + 30, cy + 18);
      c.closePath();
      c.fill();
      c.strokeStyle = "#111";
      c.lineWidth = 3;
      c.stroke();
      // a shine on the forehead (the juice!)
      c.fillStyle = "rgba(255,255,255,0.55)";
      c.beginPath();
      c.ellipse(cx - 16, cy - 36, 12, 5, -0.3, 0, 7);
      c.fill();
      // HUD
      c.fillStyle = "#ffffff";
      c.font = `bold 26px ${MONO}`;
      c.textBaseline = "top";
      c.textAlign = "left";
      c.fillText("CAM 02", 18, 14);
      c.textAlign = "right";
      c.fillText("01-06-95", w - 18, h - 70);
      c.fillText("14:32:07", w - 18, h - 40);
      c.fillStyle = "#ff3b30";
      c.beginPath();
      c.arc(w - 98, 28, 9, 0, 7);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillText("REC", w - 18, 14);
    },
    false,
  );

/** Wood-grain laminate (tint), 1 tile = 1 m. */
export const laminateTex = (key: string, base: string, seed: number) =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const r = mulberry32(seed);
    for (let i = 0; i < 70; i++) {
      const y = r() * h;
      c.strokeStyle = `rgba(70,35,15,${0.06 + r() * 0.12})`;
      c.lineWidth = 1 + r() * 2;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.03 + i) * 3 + Math.sin(x * 0.11 + i * 2) * 1.2);
      c.stroke();
    }
    specks(c, w, h, 500, seed + 1, "60,30,10", 0.08, 2);
  });

// ================================================================== LEMON
/** Lemon peel colour: bright yellow with greener poles, warm patches and oil-gland specks.
 *  u = around the fruit, v = along the long axis (0 stem end -> 1 tip). */
export const lemonPeelTex = () =>
  canvasTex(
    "b_lemonpeel",
    1024,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      // canvas y=0 is v=1 (tip)
      g.addColorStop(0, "#c9c22c");
      g.addColorStop(0.07, "#f2d21e");
      g.addColorStop(0.3, "#ffd81f");
      g.addColorStop(0.55, "#ffd51a");
      g.addColorStop(0.85, "#f7d21c");
      g.addColorStop(0.95, "#d9c629");
      g.addColorStop(1, "#a9b33a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const r = mulberry32(351);
      // warm sun-kissed patches + paler patches (wrap-safe)
      for (let i = 0; i < 26; i++) {
        const x = r() * w;
        const y = h * (0.15 + r() * 0.7);
        const rad = 40 + r() * 110;
        const warm = r() < 0.6;
        for (const dx of [-w, 0, w]) {
          const rg = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
          rg.addColorStop(0, warm ? "rgba(255,185,20,0.22)" : "rgba(255,240,120,0.22)");
          rg.addColorStop(1, "rgba(255,200,40,0)");
          c.fillStyle = rg;
          c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
        }
      }
      // oil glands: darker pits with a lighter rim
      for (let i = 0; i < 9000; i++) {
        const x = r() * w;
        const y = r() * h;
        const s = 1.2 + r() * 2.2;
        c.fillStyle = `rgba(190,130,0,${0.12 + r() * 0.16})`;
        c.beginPath();
        c.arc(x, y, s, 0, 7);
        c.fill();
        c.fillStyle = `rgba(255,250,190,${0.1 + r() * 0.12})`;
        c.beginPath();
        c.arc(x - s * 0.5, y - s * 0.5, s * 0.5, 0, 7);
        c.fill();
      }
      // tiny brown blemishes near the poles
      for (let i = 0; i < 40; i++) {
        const y = r() < 0.5 ? r() * h * 0.08 : h - r() * h * 0.08;
        c.fillStyle = `rgba(110,90,30,${0.2 + r() * 0.3})`;
        c.beginPath();
        c.arc(r() * w, y, 1 + r() * 2, 0, 7);
        c.fill();
      }
    },
    true,
  );

/** Dimple bump map for the peel (white = high). */
export const lemonBumpTex = () => {
  const t = canvasTex(
    "b_lemonbump",
    1024,
    512,
    (c, w, h) => {
      c.fillStyle = "#c8c8c8";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(361);
      for (let i = 0; i < 14000; i++) {
        const x = r() * w;
        const y = r() * h;
        const s = 1.4 + r() * 2.4;
        const rg = c.createRadialGradient(x, y, 0, x, y, s);
        rg.addColorStop(0, "rgba(40,40,40,0.75)");
        rg.addColorStop(1, "rgba(40,40,40,0)");
        c.fillStyle = rg;
        c.fillRect(x - s, y - s, s * 2, s * 2);
      }
      // a few broad lumps
      for (let i = 0; i < 60; i++) {
        const x = r() * w;
        const y = r() * h;
        const s = 20 + r() * 40;
        const rg = c.createRadialGradient(x, y, 0, x, y, s);
        rg.addColorStop(0, "rgba(255,255,255,0.12)");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = rg;
        c.fillRect(x - s, y - s, s * 2, s * 2);
      }
    },
    true,
  );
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

/** Lemon cross-section: rind, pith, juicy segments with pips (cut face of a half). */
export const lemonFleshTex = () =>
  canvasTex(
    "b_lemonflesh",
    512,
    512,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const R = w / 2;
      c.fillStyle = "#f2cc1a";
      c.beginPath();
      c.arc(cx, cy, R, 0, 7);
      c.fill();
      c.fillStyle = "#fbf3cf";
      c.beginPath();
      c.arc(cx, cy, R * 0.93, 0, 7);
      c.fill();
      const n = 10;
      const r = mulberry32(371);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + 0.035;
        const a1 = ((i + 1) / n) * Math.PI * 2 - 0.035;
        const am = (a0 + a1) / 2;
        const g = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.85);
        g.addColorStop(0, "#fff3a0");
        g.addColorStop(0.6, "#ffe24a");
        g.addColorStop(1, "#ffd21c");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(cx + Math.cos(am) * R * 0.1, cy + Math.sin(am) * R * 0.1);
        c.arc(cx, cy, R * 0.83, a0, a1);
        c.closePath();
        c.fill();
        // juice vesicles
        for (let k = 0; k < 40; k++) {
          const a = a0 + (a1 - a0) * (0.1 + r() * 0.8);
          const rad = R * (0.18 + r() * 0.62);
          const x = cx + Math.cos(a) * rad;
          const y = cy + Math.sin(a) * rad;
          c.fillStyle = `rgba(255,255,230,${0.25 + r() * 0.35})`;
          c.beginPath();
          c.ellipse(x, y, 2 + r() * 3, 6 + r() * 6, a, 0, 7);
          c.fill();
        }
      }
      // pips
      for (const a of [0.7, 2.6, 4.4]) {
        c.fillStyle = "#f6edc8";
        c.strokeStyle = "rgba(160,130,60,0.6)";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3, 7, 13, a, 0, 7);
        c.fill();
        c.stroke();
      }
      c.fillStyle = "#fbf3cf";
      c.beginPath();
      c.arc(cx, cy, R * 0.09, 0, 7);
      c.fill();
    },
    false,
  );

/** 4-point twinkle star (white with alpha) for a glint. */
export const twinkleTex = () =>
  canvasTex(
    "b_twinkle",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.08, "rgba(255,255,255,0.6)");
      g.addColorStop(0.3, "rgba(255,255,255,0.08)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      for (const [sx, sy] of [
        [1, 0.045],
        [0.045, 1],
      ]) {
        c.beginPath();
        c.ellipse(cx, cy, (w / 2) * sx, (h / 2) * sy, 0, 0, 7);
        c.fill();
      }
    },
    false,
  );

// ================================================================== OFFICE
/** Chalk-ify whatever was drawn: punch random holes (dry chalk grain). */
function chalkGrain(c: CanvasRenderingContext2D, w: number, h: number, seed: number, n: number) {
  c.save();
  c.globalCompositeOperation = "destination-out";
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.65})`;
    const s = 0.8 + r() * 2.4;
    c.fillRect(r() * w, r() * h, s, s * (0.5 + r()));
  }
  c.restore();
}

/** Stroke a polyline in "chalk": several jittered passes. */
function chalkLine(
  c: CanvasRenderingContext2D,
  pts: [number, number][],
  width: number,
  seed: number,
  color = "255,255,250",
) {
  const r = mulberry32(seed);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let pass = 0; pass < 4; pass++) {
    c.strokeStyle = `rgba(${color},${pass === 0 ? 0.85 : 0.35})`;
    c.lineWidth = width * (pass === 0 ? 1 : 0.55 + r() * 0.5);
    c.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = pass === 0 ? 0 : (r() - 0.5) * width * 0.5;
      const jy = pass === 0 ? 0 : (r() - 0.5) * width * 0.5;
      if (i === 0) c.moveTo(x + jx, y + jy);
      else c.lineTo(x + jx, y + jy);
    });
    c.stroke();
  }
}

function chalkText(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  seed: number,
  rot = 0,
  color = "255,255,250",
  align: CanvasTextAlign = "center",
) {
  const r = mulberry32(seed);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.font = `bold ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  for (let pass = 0; pass < 3; pass++) {
    c.fillStyle = `rgba(${color},${pass === 0 ? 0.85 : 0.3})`;
    c.fillText(text, (r() - 0.5) * size * 0.06, (r() - 0.5) * size * 0.06);
  }
  c.restore();
}

/** Dunning-Kruger curve keypoints (graph box fractions, y up): fast climb, early peak, dip, slow rise. */
const DK_KEYS: [number, number][] = [
  [0, 0.04],
  [0.07, 0.5],
  [0.16, 0.95],
  [0.26, 0.62],
  [0.38, 0.26],
  [0.5, 0.17],
  [0.64, 0.27],
  [0.8, 0.45],
  [1, 0.64],
];
/** Samples the curve with Catmull-Rom (n+1 points, graph box fractions). */
export const dkCurvePoints = (n: number): [number, number][] => {
  const k = DK_KEYS;
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (k.length - 1);
    const s = Math.min(k.length - 2, Math.floor(t));
    const u = t - s;
    const p0 = k[Math.max(0, s - 1)];
    const p1 = k[s];
    const p2 = k[s + 1];
    const p3 = k[Math.min(k.length - 1, s + 2)];
    const cr = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
};

/** Big green chalkboard: axes, CONFIDENCE / KNOWLEDGE labels, the Dunning-Kruger curve, a lemon doodle on the peak. */
export const chalkboardTex = () =>
  canvasTex(
    "b_chalkboard",
    1400,
    1200,
    (c, w, h) => {
      // slate
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#2f5a46");
      g.addColorStop(0.5, "#29503f");
      g.addColorStop(1, "#244636");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // old eraser swirls
      const r = mulberry32(381);
      for (let i = 0; i < 26; i++) {
        const x = r() * w;
        const y = r() * h;
        const rad = 60 + r() * 160;
        c.strokeStyle = `rgba(230,240,230,${0.025 + r() * 0.035})`;
        c.lineWidth = 30 + r() * 50;
        c.beginPath();
        c.arc(x, y, rad, r() * 6, r() * 6 + 2 + r() * 3);
        c.stroke();
      }
      specks(c, w, h, 3000, 382, "220,235,225", 0.08, 2);

      // ---- graph box (pixel space)
      const ox = 230;
      const oy = 1000;
      const gx = 1080; // width of the x axis
      const gy = 820; // height of the y axis
      const P = (x: number, y: number): [number, number] => [ox + x * gx, oy - y * gy];
      // axes with arrows
      chalkLine(c, [P(0, 0), P(0, 1.04)], 14, 383);
      chalkLine(c, [P(0, 0), P(1.04, 0)], 14, 384);
      chalkLine(c, [[P(0, 1.04)[0] - 28, P(0, 1.04)[1] + 40], P(0, 1.04), [P(0, 1.04)[0] + 28, P(0, 1.04)[1] + 40]], 13, 385);
      chalkLine(c, [[P(1.04, 0)[0] - 40, P(1.04, 0)[1] - 28], P(1.04, 0), [P(1.04, 0)[0] - 40, P(1.04, 0)[1] + 28]], 13, 386);
      // labels
      chalkText(c, "CONFIDENCE", ox - 80, oy - gy * 0.5, 74, 387, -Math.PI / 2);
      chalkText(c, "KNOWLEDGE", ox + gx * 0.5, oy + 92, 74, 388);
      // the curve
      const pts = dkCurvePoints(160).map(([x, y]) => P(x * 0.97 + 0.015, y * 0.9 + 0.02));
      chalkLine(c, pts, 20, 389, "255,236,120");
      // lemon doodle on the peak with a smug face
      let best = 0;
      pts.forEach((p, i) => {
        if (p[1] < pts[best][1]) best = i;
      });
      const [px, py] = pts[best];
      const lx = px + 4;
      const ly = py - 78;
      c.save();
      c.translate(lx, ly);
      c.rotate(-0.12);
      const lem: [number, number][] = [];
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const pointy = 1 + 0.22 * Math.pow(Math.abs(Math.cos(a)), 8);
        lem.push([Math.cos(a) * 70 * pointy, Math.sin(a) * 50]);
      }
      chalkLine(c, lem, 10, 390, "255,236,120");
      chalkLine(c, [[-26, -8], [-18, -14], [-10, -8]], 7, 391);
      chalkLine(c, [[10, -8], [18, -14], [26, -8]], 7, 392);
      chalkLine(c, [[-22, 14], [0, 28], [24, 12]], 7, 393);
      c.restore();
      // a little star burst next to the lemon
      chalkLine(c, [[lx + 96, ly - 40], [lx + 126, ly - 70]], 7, 394);
      chalkLine(c, [[lx + 100, ly - 2], [lx + 140, ly - 4]], 7, 395);
      chalkLine(c, [[lx - 96, ly - 40], [lx - 120, ly - 70]], 7, 396);
      // scribbles in the margins
      chalkText(c, "Study 1: humor", 1150, 110, 40, 397, -0.03, "235,240,235");
      chalkText(c, "Study 2: logic", 1150, 166, 40, 398, -0.03, "235,240,235");
      chalkText(c, "Study 3: grammar", 1150, 222, 40, 399, -0.03, "235,240,235");
      chalkLine(c, [[930, 252], [1340, 244]], 5, 400, "235,240,235");
      chalkText(c, "?!", 760, 760, 64, 401, 0.1, "255,180,170");
      chalkLine(c, [P(0.47, 0.22), [760 - 40, 760 + 40]], 5, 402, "255,180,170");
      chalkGrain(c, w, h, 403, 26000);
      // re-lay the slate under the holes
      c.save();
      c.globalCompositeOperation = "destination-over";
      c.fillStyle = "#29503f";
      c.fillRect(0, 0, w, h);
      c.restore();
    },
    false,
  );

/** Autumn campus outside the office window. */
export const autumnOutsideTex = () =>
  canvasTex(
    "b_autumn",
    768,
    768,
    (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h * 0.7);
      sky.addColorStop(0, "#6fa8dc");
      sky.addColorStop(0.6, "#b9d7ec");
      sky.addColorStop(1, "#f4e4c4");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      const r = mulberry32(411);
      // clouds
      c.fillStyle = "rgba(255,255,255,0.8)";
      for (let i = 0; i < 4; i++) {
        const x = r() * w;
        const y = 60 + r() * 140;
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.ellipse(x + k * 28 - 56, y + Math.sin(k) * 8, 40, 22, 0, 0, 7);
          c.fill();
        }
      }
      // distant brick building with white windows
      c.fillStyle = "#a35a43";
      c.fillRect(w * 0.45, h * 0.32, w * 0.6, h * 0.4);
      c.fillStyle = "#7c3f2f";
      c.beginPath();
      c.moveTo(w * 0.42, h * 0.33);
      c.lineTo(w * 0.75, h * 0.2);
      c.lineTo(w * 1.08, h * 0.33);
      c.fill();
      c.fillStyle = "#e8ece8";
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) c.fillRect(w * 0.5 + i * 70, h * 0.37 + j * 70, 30, 44);
      // lawn
      c.fillStyle = "#7da046";
      c.fillRect(0, h * 0.72, w, h * 0.28);
      c.fillStyle = "#c9a35a";
      c.beginPath();
      c.moveTo(w * 0.3, h);
      c.quadraticCurveTo(w * 0.45, h * 0.8, w * 0.7, h * 0.72);
      c.lineTo(w * 0.78, h * 0.72);
      c.quadraticCurveTo(w * 0.6, h * 0.82, w * 0.52, h);
      c.fill();
      // trees
      const tree = (x: number, y: number, s: number, col: string[]) => {
        c.fillStyle = "#4a3326";
        c.fillRect(x - 8 * s, y, 16 * s, 150 * s);
        for (let k = 0; k < 16; k++) {
          c.fillStyle = col[Math.floor(r() * col.length)];
          c.beginPath();
          c.arc(x + (r() - 0.5) * 150 * s, y - 20 * s + (r() - 0.5) * 140 * s, (40 + r() * 34) * s, 0, 7);
          c.fill();
        }
        c.fillStyle = "rgba(255,240,180,0.25)";
        c.beginPath();
        c.arc(x - 30 * s, y - 60 * s, 40 * s, 0, 7);
        c.fill();
      };
      tree(w * 0.18, h * 0.5, 1.3, ["#e0662a", "#f08a2c", "#c94a22", "#f2b33a"]);
      tree(w * 0.62, h * 0.6, 1.0, ["#f2c23a", "#e8a02c", "#f6d860", "#d9822a"]);
      tree(w * 0.92, h * 0.52, 1.2, ["#b8382a", "#d9532e", "#e8783a", "#9c2e26"]);
      // fallen leaves on the lawn
      for (let i = 0; i < 160; i++) {
        c.fillStyle = ["#e0662a", "#f2b33a", "#c94a22"][i % 3];
        c.fillRect(r() * w, h * 0.74 + r() * h * 0.26, 4, 3);
      }
    },
    false,
  );

/** 90s CRT screen: blue word processor with the paper's title. */
export const wpScreenTex = () =>
  canvasTex(
    "b_wpscreen",
    512,
    384,
    (c, w, h) => {
      c.fillStyle = "#1d2fa8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#b9bfd0";
      c.fillRect(0, 0, w, 28);
      c.fillStyle = "#101040";
      c.font = `bold 20px ${MONO}`;
      c.textBaseline = "middle";
      c.fillText("File  Edit  View  Layout", 10, 15);
      c.fillStyle = "#ffffff";
      c.font = `bold 26px ${MONO}`;
      c.fillText("UNSKILLED AND", 30, 80);
      c.fillText("UNAWARE OF IT", 30, 114);
      c.font = `18px ${MONO}`;
      c.fillStyle = "#d8dcff";
      const r = mulberry32(421);
      for (let i = 0; i < 8; i++) {
        const len = 200 + r() * 240;
        c.fillRect(30, 160 + i * 22, len, 8);
      }
      c.fillStyle = "#ffffff";
      c.fillRect(30 + 120, 160 + 7 * 22 - 4, 12, 16);
      c.fillStyle = "#b9bfd0";
      c.fillRect(0, h - 24, w, 24);
      c.fillStyle = "#101040";
      c.font = `16px ${MONO}`;
      c.fillText("Doc 1 Pg 1 Ln 4.2\" Pos 1.5\"", 10, h - 12);
    },
    false,
  );

/** Folded newspaper front page with the lemon story (generic masthead). */
export const newspaperTex = () =>
  canvasTex(
    "b_newspaper",
    512,
    640,
    (c, w, h) => {
      c.fillStyle = "#efe9da";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1a1a1a";
      c.font = `bold 50px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("The Daily Courier", w / 2, 50);
      c.fillRect(20, 84, w - 40, 4);
      c.font = `16px ${SERIF}`;
      c.fillText("PITTSBURGH  ·  1995  ·  25¢", w / 2, 102);
      c.fillRect(20, 116, w - 40, 2);
      c.font = `bold 56px ${FONT}`;
      c.fillText("ROBBER USED", w / 2, 170);
      c.fillText("LEMON JUICE", w / 2, 232);
      c.font = `italic 26px ${SERIF}`;
      c.fillText('"But I wore the juice!"', w / 2, 284);
      // photo: grinning CCTV still
      c.fillStyle = "#8d949a";
      c.fillRect(30, 316, 220, 180);
      c.fillStyle = "#4a5055";
      c.beginPath();
      c.ellipse(140, 395, 46, 56, 0, 0, 7);
      c.fill();
      c.fillStyle = "#eeeeee";
      c.beginPath();
      c.moveTo(115, 410);
      c.quadraticCurveTo(140, 440, 165, 410);
      c.fill();
      // columns of text
      c.fillStyle = "rgba(30,30,30,0.7)";
      const r = mulberry32(431);
      for (let col = 0; col < 2; col++) {
        const x0 = col === 0 ? 270 : 30;
        const y0 = col === 0 ? 320 : 512;
        const x1 = w - 30;
        for (let y = y0; y < h - 20; y += 13) c.fillRect(x0, y, (x1 - x0) * (0.75 + r() * 0.25), 6);
      }
    },
    false,
  );

/** Poster: brain diagram (psych office decor). */
export const brainPosterTex = () =>
  canvasTex(
    "b_brainposter",
    384,
    512,
    (c, w, h) => {
      c.fillStyle = "#f3ecdc";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#2b3a5a";
      c.font = `bold 40px ${SERIF}`;
      c.textAlign = "center";
      c.fillText("THE BRAIN", w / 2, 60);
      const parts: [string, number, number, number, number][] = [
        ["#e9867a", 150, 230, 95, 70],
        ["#f2c45a", 245, 215, 80, 75],
        ["#86b6d9", 275, 300, 70, 50],
        ["#9fcf86", 165, 315, 90, 55],
      ];
      for (const [col, x, y, rx, ry] of parts) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = "rgba(60,40,40,0.6)";
      c.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        const x = 100 + i * 20;
        c.moveTo(x, 190);
        c.bezierCurveTo(x + 20, 230, x - 20, 280, x + 10, 340);
        c.stroke();
      }
      c.fillStyle = "#c78a7a";
      c.fillRect(230, 340, 26, 70);
      c.fillStyle = "#2b3a5a";
      c.font = `22px ${SERIF}`;
      for (let i = 0; i < 4; i++) c.fillRect(60, 420 + i * 18, 260 - i * 30, 6);
      c.strokeStyle = "#2b3a5a";
      c.lineWidth = 8;
      c.strokeRect(6, 6, w - 12, h - 12);
    },
    false,
  );

/** Framed diploma. */
export const diplomaTex = () =>
  canvasTex(
    "b_diploma",
    384,
    288,
    (c, w, h) => {
      c.fillStyle = "#f7f1de";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#b8963e";
      c.lineWidth = 8;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = "#3a2a1a";
      c.textAlign = "center";
      c.font = `bold 32px ${SERIF}`;
      c.fillText("Doctor of", w / 2, 80);
      c.fillText("Philosophy", w / 2, 118);
      c.font = `italic 20px ${SERIF}`;
      c.fillText("Psychology", w / 2, 158);
      c.fillStyle = "rgba(60,40,20,0.5)";
      c.fillRect(70, 200, 110, 3);
      c.fillRect(210, 200, 110, 3);
      c.fillStyle = "#b8302a";
      c.beginPath();
      c.arc(w / 2, 230, 24, 0, 7);
      c.fill();
    },
    false,
  );

/** Mug print: "PSYCH DEPT" with a tiny brain. */
export const mugTex = () =>
  canvasTex("b_mug", 256, 128, (c, w, h) => {
    c.fillStyle = "#f6f1e6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#c0392b";
    c.fillRect(0, 10, w, 10);
    c.fillRect(0, h - 20, w, 10);
    c.fillStyle = "#2c3e70";
    c.font = `bold 22px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("PSYCH DEPT", w * 0.25, h / 2);
    c.fillStyle = "#e9867a";
    c.beginPath();
    c.ellipse(w * 0.25, h / 2 + 30, 14, 9, 0, 0, 7);
    c.fill();
  });

/** Wall calendar (Nov 1995). */
export const calendarBTex = () =>
  canvasTex(
    "b_calendar",
    256,
    352,
    (c, w, h) => {
      c.fillStyle = "#fbf8f0";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#d9822a";
      c.fillRect(0, 0, w, 150);
      c.fillStyle = "#f2c23a";
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.arc(30 + i * 26, 70 + Math.sin(i) * 30, 22, 0, 7);
        c.fill();
      }
      c.fillStyle = "#222";
      c.font = `bold 30px ${FONT}`;
      c.textAlign = "center";
      c.fillText("NOV 1995", w / 2, 182);
      c.strokeStyle = "rgba(0,0,0,0.35)";
      c.lineWidth = 1.5;
      for (let i = 0; i <= 7; i++) {
        c.beginPath();
        c.moveTo(12 + i * 33, 200);
        c.lineTo(12 + i * 33, 340);
        c.stroke();
      }
      for (let j = 0; j <= 5; j++) {
        c.beginPath();
        c.moveTo(12, 200 + j * 28);
        c.lineTo(243, 200 + j * 28);
        c.stroke();
      }
      c.strokeStyle = "#c0392b";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(12 + 4.5 * 33, 200 + 2.5 * 28, 14, 0, 7);
      c.stroke();
    },
    false,
  );

/** Venetian-blind stripes (white bars, alpha) for light decals. */
export const blindStripeTex = () =>
  canvasTex(
    "b_blindstripes",
    128,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const y = (i / n) * h;
        const g = c.createLinearGradient(0, y, 0, y + h / n);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.2, "rgba(255,255,255,0.9)");
        g.addColorStop(0.55, "rgba(255,255,255,0.9)");
        g.addColorStop(0.7, "rgba(255,255,255,0)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, y, w, h / n);
      }
      // soft edges left/right
      c.globalCompositeOperation = "destination-in";
      const e = c.createLinearGradient(0, 0, w, 0);
      e.addColorStop(0, "rgba(0,0,0,0)");
      e.addColorStop(0.15, "rgba(0,0,0,1)");
      e.addColorStop(0.85, "rgba(0,0,0,1)");
      e.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = e;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
    },
    false,
  );

/** VCR LED digits ("12:00") on black, used additively. */
export const vcrClockTex = () =>
  canvasTex(
    "b_vcrclock",
    256,
    64,
    (c, w, h) => {
      c.fillStyle = "#000000";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#40ff9a";
      c.font = `bold 44px ${MONO}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("12:00", w * 0.42, h / 2 + 2);
      c.font = `bold 18px ${MONO}`;
      c.fillText("PLAY", w * 0.86, h / 2);
    },
    false,
  );

/** Low-pile office carpet (tint), 1 tile = 1 m. */
export const carpetTex = () =>
  canvasTex("b_carpet", 256, 256, (c, w, h) => {
    c.fillStyle = "#c8c8c8";
    c.fillRect(0, 0, w, h);
    specks(c, w, h, 9000, 441, "60,60,60", 0.28, 1.6);
    specks(c, w, h, 5000, 442, "255,255,255", 0.3, 1.4);
    // faint berber rows
    c.fillStyle = "rgba(0,0,0,0.05)";
    for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3);
  });

/** Painted plaster (tint), 1 tile = 1 m. */
export const plasterTex = () =>
  canvasTex("b_plaster", 256, 256, (c, w, h) => {
    c.fillStyle = "#f4f4f4";
    c.fillRect(0, 0, w, h);
    specks(c, w, h, 2500, 451, "120,110,100", 0.06, 2.4);
    const r = mulberry32(452);
    for (let i = 0; i < 30; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 20 + r() * 50;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, "rgba(255,255,255,0.18)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });

/** Brushed, scuffed steel table top (tint), 1 tile = 1 m. */
export const brushedSteelTex = () =>
  canvasTex("b_steel", 512, 512, (c, w, h) => {
    c.fillStyle = "#e2e4e4";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(471);
    for (let i = 0; i < 1400; i++) {
      const y = r() * h;
      const v = r() < 0.5 ? 255 : 150;
      c.strokeStyle = `rgba(${v},${v},${v},${0.025 + r() * 0.045})`;
      c.lineWidth = 1;
      const x = r() * w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 20 + r() * 90, y + (r() - 0.5) * 1.5);
      c.stroke();
    }
    // scratches + an old coffee ring
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(90,95,100,${0.15 + r() * 0.2})`;
      c.lineWidth = 1;
      const x = r() * w;
      const y = r() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 30);
      c.stroke();
    }
    c.strokeStyle = "rgba(120,90,60,0.22)";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(w * 0.78, h * 0.3, 34, 0.4, 5.8);
    c.stroke();
  });
