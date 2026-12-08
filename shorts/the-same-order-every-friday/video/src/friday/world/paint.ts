// Procedural Canvas2D textures (no downloads). All cached; `rep()` returns a cheap clone
// with its own repeat (GPU upload is shared through the texture Source).
import * as THREE from "three";
import { mulberry32 } from "./toon";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
const texCache = new Map<string, THREE.CanvasTexture>();

export function canvasTex(
  key: string,
  w: number,
  h: number,
  draw: Draw,
  wrap = true,
): THREE.CanvasTexture {
  let t = texCache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d")!;
    draw(ctx, w, h);
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (wrap) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    }
    texCache.set(key, t);
  }
  return t;
}

const repCache = new Map<string, THREE.Texture>();
export function rep(
  t: THREE.Texture,
  rx: number,
  ry: number,
  ox = 0,
  oy = 0,
): THREE.Texture {
  const key = `${t.uuid}|${rx}|${ry}|${ox}|${oy}`;
  let c = repCache.get(key);
  if (!c) {
    c = t.clone();
    c.repeat.set(rx, ry);
    c.offset.set(ox, oy);
    c.needsUpdate = true;
    repCache.set(key, c);
  }
  return c;
}

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';

function noise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  seed: number,
  alpha: number,
  dark = true,
) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const v = dark ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

// --------------------------------------------------------------- exterior
/** White clapboard siding, 1 tile = 1 m, 5 boards. Tint with material colour. */
export const sidingTex = () =>
  canvasTex("siding", 256, 256, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const n = 5;
    const bh = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * bh;
      const g = c.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.75, "#f1f1f4");
      g.addColorStop(0.92, "#d4d4dc");
      g.addColorStop(1, "#8d8d9c");
      c.fillStyle = g;
      c.fillRect(0, y, w, bh);
    }
    noise(c, w, h, 900, 3, 0.05);
  });

/** Scalloped roof shingles, white-ish (tint). 1 tile = 1 m. */
export const shingleTex = () =>
  canvasTex("shingle", 256, 256, (c, w, h) => {
    c.fillStyle = "#c9c9d1";
    c.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    const cols = 6;
    const cw = w / cols;
    const rnd = mulberry32(11);
    for (let r = -1; r < rows + 1; r++) {
      for (let k = -1; k < cols + 1; k++) {
        const x = k * cw + (r % 2 ? cw / 2 : 0);
        const y = r * rh;
        const v = 225 + Math.floor(rnd() * 30);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.beginPath();
        c.moveTo(x + 1, y);
        c.lineTo(x + cw - 1, y);
        c.lineTo(x + cw - 1, y + rh * 0.6);
        c.quadraticCurveTo(x + cw / 2, y + rh * 1.15, x + 1, y + rh * 0.6);
        c.closePath();
        c.fill();
        c.strokeStyle = "rgba(40,30,50,0.55)";
        c.lineWidth = 2;
        c.stroke();
      }
    }
  });

/** Red brick (already coloured). 1 tile = 1 m (~13 courses). */
export const brickTex = () =>
  canvasTex("brick", 256, 256, (c, w, h) => {
    c.fillStyle = "#cbb8a6";
    c.fillRect(0, 0, w, h);
    const rows = 13;
    const bh = h / rows;
    const bw = w / 4;
    const rnd = mulberry32(5);
    for (let r = 0; r < rows; r++) {
      for (let k = -1; k < 5; k++) {
        const x = k * bw + (r % 2 ? bw / 2 : 0);
        const t = rnd();
        const R = 160 + t * 40;
        const G = 72 + t * 25;
        const B = 58 + t * 16;
        c.fillStyle = `rgb(${R},${G},${B})`;
        c.fillRect(x + 2, r * bh + 2, bw - 4, bh - 3);
        c.fillStyle = "rgba(255,220,200,0.15)";
        c.fillRect(x + 2, r * bh + 2, bw - 4, 3);
      }
    }
    noise(c, w, h, 1500, 9, 0.12);
  });

/** Grey stone foundation blocks (tint). */
export const stoneTex = () =>
  canvasTex("stone", 256, 128, (c, w, h) => {
    c.fillStyle = "#8f8a95";
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(21);
    const rows = 3;
    const bh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 40;
      while (x < w) {
        const bw = 40 + rnd() * 50;
        const v = 200 + rnd() * 50;
        c.fillStyle = `rgb(${v},${v - 4},${v + 4})`;
        c.beginPath();
        c.roundRect(x + 2, r * bh + 2, bw - 4, bh - 4, 6);
        c.fill();
        x += bw;
      }
    }
    noise(c, w, h, 700, 22, 0.12);
  });

/** Wood planks along U (deck / floor), coloured. 1 tile = 1 m, 8 planks. */
export const plankTex = (base = "#b07a4a", key = "plank") =>
  canvasTex(key, 256, 256, (c, w, h) => {
    const col = new THREE.Color(base);
    const rnd = mulberry32(key.length * 7 + 3);
    const n = 8;
    const ph = h / n;
    for (let i = 0; i < n; i++) {
      const k = 0.85 + rnd() * 0.25;
      c.fillStyle = `rgb(${col.r * 255 * k},${col.g * 255 * k},${col.b * 255 * k})`;
      c.fillRect(0, i * ph, w, ph);
      // grain
      c.strokeStyle = `rgba(60,30,20,0.18)`;
      c.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const y = i * ph + 3 + rnd() * (ph - 6);
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= w; x += 32)
          c.lineTo(x, y + Math.sin(x * 0.05 + g) * 1.5);
        c.stroke();
      }
      // seam + butt joint
      c.fillStyle = "rgba(40,20,15,0.85)";
      c.fillRect(0, i * ph + ph - 2, w, 2);
      const bx = rnd() * w;
      c.fillRect(bx, i * ph, 2, ph);
    }
  });

export const grassTex = (base = "#5f9a48", key = "grass") =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(31);
    const col = new THREE.Color(base);
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const k = 0.75 + rnd() * 0.5;
      c.strokeStyle = `rgba(${col.r * 255 * k},${col.g * 255 * k},${col.b * 255 * k},0.9)`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd() - 0.5) * 4, y - 4 - rnd() * 6);
      c.stroke();
    }
  });

export const asphaltTex = (key = "asphalt", base = "#c4c6cc") =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    noise(c, w, h, 5000, 41, 0.25);
    noise(c, w, h, 2500, 42, 0.1, false);
    // a few cracks / patches
    const rnd = mulberry32(43);
    c.strokeStyle = "rgba(10,10,20,0.35)";
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      let x = rnd() * w;
      let y = rnd() * h;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (rnd() - 0.5) * 30;
        y += (rnd() - 0.5) * 30;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });

/** Sidewalk slabs (tint), 1 tile = 1.5 m. */
export const slabTex = () =>
  canvasTex("slab", 256, 256, (c, w, h) => {
    c.fillStyle = "#e8e6ea";
    c.fillRect(0, 0, w, h);
    noise(c, w, h, 2500, 51, 0.12);
    c.fillStyle = "rgba(60,55,70,0.55)";
    c.fillRect(0, 0, w, 3);
    c.fillRect(0, 0, 3, h);
  });

/** Diagonal porch lattice (white on dark, alpha for see-through look). */
export const latticeTex = () =>
  canvasTex("lattice", 128, 128, (c, w, h) => {
    c.fillStyle = "#1a1622";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 9;
    for (let k = -2; k < 3; k++) {
      c.beginPath();
      c.moveTo(k * w * 0.5, 0);
      c.lineTo(k * w * 0.5 + w, h);
      c.stroke();
      c.beginPath();
      c.moveTo(k * w * 0.5 + w, 0);
      c.lineTo(k * w * 0.5, h);
      c.stroke();
    }
  });

// --------------------------------------------------------------- windows
/** Warm lit window with curtains and an interior hint. */
export const windowLitTex = (variant: 0 | 1 | 2 = 0) =>
  canvasTex(
    `winlit${variant}`,
    128,
    192,
    (c, w, h) => {
      const g = c.createRadialGradient(
        w * 0.5,
        h * 0.55,
        5,
        w * 0.5,
        h * 0.5,
        h * 0.75,
      );
      g.addColorStop(0, "#fff1c4");
      g.addColorStop(0.5, "#ffc66e");
      g.addColorStop(1, "#e9873e");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // interior silhouettes
      c.fillStyle = "rgba(150,70,40,0.35)";
      if (variant === 0) {
        // lamp
        c.fillRect(w * 0.68, h * 0.55, 4, h * 0.35);
        c.beginPath();
        c.moveTo(w * 0.6, h * 0.55);
        c.lineTo(w * 0.8, h * 0.55);
        c.lineTo(w * 0.75, h * 0.42);
        c.lineTo(w * 0.65, h * 0.42);
        c.fill();
      } else if (variant === 1) {
        // picture frame and plant
        c.fillRect(w * 0.3, h * 0.25, w * 0.25, h * 0.15);
        c.beginPath();
        c.ellipse(w * 0.3, h * 0.78, 14, 18, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillRect(0, h * 0.75, w, h * 0.25);
      }
      // curtains
      c.fillStyle = "#c2563f";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w * 0.26, 0);
      c.quadraticCurveTo(w * 0.14, h * 0.5, w * 0.2, h);
      c.lineTo(0, h);
      c.fill();
      c.beginPath();
      c.moveTo(w, 0);
      c.lineTo(w * 0.74, 0);
      c.quadraticCurveTo(w * 0.86, h * 0.5, w * 0.8, h);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.fillRect(w * 0.06, 0, 4, h);
      c.fillRect(w * 0.9, 0, 4, h);
      c.fillStyle = "#9c3d2d";
      c.fillRect(0, 0, w, 8);
    },
    false,
  );

/** Unlit window at day (cool sky reflection). */
export const windowDarkTex = () =>
  canvasTex(
    "windark",
    128,
    192,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#8d9db2");
      g.addColorStop(0.45, "#4c5a70");
      g.addColorStop(1, "#2b3345");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.22)";
      c.beginPath();
      c.moveTo(w * 0.15, h);
      c.lineTo(w * 0.45, h);
      c.lineTo(w * 0.95, h * 0.3);
      c.lineTo(w * 0.8, h * 0.2);
      c.fill();
      c.fillStyle = "rgba(220,215,205,0.55)";
      c.fillRect(0, 0, w * 0.18, h);
      c.fillRect(w * 0.82, 0, w * 0.18, h);
    },
    false,
  );

/** Night unlit window (blue-black with moon reflection). */
export const windowNightTex = () =>
  canvasTex(
    "winnight",
    128,
    192,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#3b4a74");
      g.addColorStop(1, "#141a33");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(160,180,255,0.18)";
      c.beginPath();
      c.moveTo(w * 0.2, h);
      c.lineTo(w * 0.45, h);
      c.lineTo(w * 0.95, h * 0.35);
      c.lineTo(w * 0.85, h * 0.25);
      c.fill();
    },
    false,
  );

/** Soft radial glow sprite (white, alpha falloff). */
export const glowSpriteTex = () =>
  canvasTex(
    "glowsprite",
    128,
    128,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, "rgba(255,255,255,0.55)");
      g.addColorStop(0.6, "rgba(255,255,255,0.15)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Light pool on ground: soft ellipse. */
export const poolTex = () =>
  canvasTex(
    "pool",
    128,
    128,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.5, "rgba(255,255,255,0.4)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Wet-road reflection streak: bright near v=1 (light source), wobbly fade toward v=0. */
export const streakTex = () =>
  canvasTex(
    "streak",
    64,
    256,
    (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / h; // 0 top (far end, near camera) .. 1 bottom (source)
        const along = Math.pow(v, 1.6);
        const wob = 0.75 + 0.25 * Math.sin(y * 0.35) * Math.sin(y * 0.11);
        for (let x = 0; x < w; x++) {
          const u = (x / (w - 1)) * 2 - 1;
          const across = Math.exp(-u * u * 5);
          const a = along * across * wob;
          const i = (y * w + x) * 4;
          img.data[i] = 255;
          img.data[i + 1] = 255;
          img.data[i + 2] = 255;
          img.data[i + 3] = Math.min(255, a * 255);
        }
      }
      c.putImageData(img, 0, 0);
    },
    false,
  );

// --------------------------------------------------------------- signs
export const forSaleTex = () =>
  canvasTex(
    "forsale",
    512,
    320,
    (c, w, h) => {
      c.fillStyle = "#f6f1e6";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c8312b";
      c.fillRect(0, 0, w, 120);
      c.fillStyle = "#ffffff";
      c.font = `bold 96px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("FOR SALE", w / 2, 64);
      c.fillStyle = "#2b2430";
      c.font = `bold 46px ${FONT}`;
      c.fillText("CALL 555-0142", w / 2, 190);
      c.font = `34px ${FONT}`;
      c.fillText("Realty", w / 2, 255);
      c.strokeStyle = "#2b2430";
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
    },
    false,
  );

export const houseNumberTex = (n: string) =>
  canvasTex(
    `housenum${n}`,
    128,
    64,
    (c, w, h) => {
      c.fillStyle = "#f2e6c8";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#3b2a22";
      c.lineWidth = 6;
      c.strokeRect(3, 3, w - 6, h - 6);
      c.fillStyle = "#3b2a22";
      c.font = `bold 44px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(n, w / 2, h / 2 + 2);
    },
    false,
  );

// --------------------------------------------------------------- interior
/** Wallpaper: cream with sage stripes and tiny flowers. 1 tile = 0.5 m. */
export const wallpaperTex = (
  key = "wallpaper",
  base = "#efdcb8",
  stripe = "#c9b98d",
  flower = "#b5524a",
) =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.fillStyle = stripe;
    c.fillRect(0, 0, 28, h);
    c.fillRect(128, 0, 28, h);
    c.fillStyle = "rgba(255,255,255,0.25)";
    c.fillRect(34, 0, 4, h);
    c.fillRect(162, 0, 4, h);
    const drawFlower = (x: number, y: number) => {
      c.fillStyle = flower;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        c.beginPath();
        c.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#f2c04f";
      c.beginPath();
      c.arc(x, y, 3.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#7b8d58";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y + 8);
      c.quadraticCurveTo(x + 10, y + 18, x + 4, y + 28);
      c.stroke();
    };
    drawFlower(78, 50);
    drawFlower(206, 178);
    drawFlower(78, 178 + 0);
    drawFlower(206, 50);
    noise(c, w, h, 600, 61, 0.04);
  });

export const rugTex = () =>
  canvasTex(
    "rug",
    512,
    340,
    (c, w, h) => {
      c.fillStyle = "#c9b48a";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#2f5560";
      c.fillRect(16, 16, w - 32, h - 32);
      c.strokeStyle = "#e9d9b0";
      c.lineWidth = 8;
      c.strokeRect(30, 30, w - 60, h - 60);
      c.strokeStyle = "#b8573d";
      c.lineWidth = 6;
      c.strokeRect(44, 44, w - 88, h - 88);
      // border vine dots
      c.fillStyle = "#e9d9b0";
      for (let x = 60; x < w - 50; x += 22) {
        c.beginPath();
        c.arc(x, 37, 3, 0, Math.PI * 2);
        c.arc(x, h - 37, 3, 0, Math.PI * 2);
        c.fill();
      }
      // central oval medallion with petals
      c.save();
      c.translate(w / 2, h / 2);
      c.fillStyle = "#b8573d";
      c.beginPath();
      c.ellipse(0, 0, 120, 78, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e9d9b0";
      c.beginPath();
      c.ellipse(0, 0, 102, 62, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#2f5560";
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        c.beginPath();
        c.ellipse(
          Math.cos(a) * 58,
          Math.sin(a) * 34,
          20,
          11,
          a,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.fillStyle = "#b8573d";
      c.beginPath();
      c.arc(0, 0, 22, 0, Math.PI * 2);
      c.fill();
      c.restore();
      // corner flowers
      for (const [x, y] of [
        [95, 90],
        [w - 95, 90],
        [95, h - 90],
        [w - 95, h - 90],
      ]) {
        c.fillStyle = "#e9a94a";
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          c.beginPath();
          c.arc(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 7, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#b8573d";
        c.beginPath();
        c.arc(x, y, 6, 0, Math.PI * 2);
        c.fill();
      }
      // fringe
      c.fillStyle = "#efe0bf";
      for (let x = 0; x < w; x += 6) {
        c.fillRect(x, 0, 3, 8);
        c.fillRect(x, h - 8, 3, 8);
      }
      noise(c, w, h, 3000, 71, 0.12);
    },
    false,
  );

export const tableclothTex = () =>
  canvasTex("tablecloth", 256, 256, (c, w, h) => {
    c.fillStyle = "#f4ead6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(196,72,60,0.55)";
    const s = 32;
    for (let i = 0; i < w / s; i++) {
      c.fillRect(i * s, 0, s / 2, h);
      c.fillRect(0, i * s, w, s / 2);
    }
    c.fillStyle = "rgba(196,72,60,0.35)";
    for (let i = 0; i < w / s; i++)
      for (let j = 0; j < h / s; j++) c.fillRect(i * s, j * s, s / 2, s / 2);
  });

/** Checker floor tiles, 1 tile = 0.6 m (2x2 squares). */
export const checkerTex = (a = "#efe4cf", b = "#b5463c", key = "checker") =>
  canvasTex(key, 128, 128, (c, w, h) => {
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b;
    c.fillRect(0, 0, w / 2, h / 2);
    c.fillRect(w / 2, h / 2, w / 2, h / 2);
    c.strokeStyle = "rgba(40,30,30,0.35)";
    c.lineWidth = 2;
    c.strokeRect(0, 0, w / 2, h / 2);
    c.strokeRect(w / 2, h / 2, w / 2, h / 2);
    noise(c, w, h, 300, 81, 0.08);
  });

/** Pizza top: crust ring, sauce, cheese, pepperoni. Mapped onto cylinder caps. */
export const pizzaTex = () =>
  canvasTex(
    "pizza",
    512,
    512,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      c.fillStyle = "#c98a3e";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e0a352";
      c.beginPath();
      c.arc(cx, cy, w * 0.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#c9432b";
      c.beginPath();
      c.arc(cx, cy, w * 0.43, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f7d56b";
      const rnd = mulberry32(91);
      c.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const r = w * (0.39 + rnd() * 0.035);
        c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      c.fill();
      c.fillStyle = "rgba(255,240,170,0.6)";
      for (let i = 0; i < 40; i++) {
        c.beginPath();
        c.arc(
          cx + (rnd() - 0.5) * w * 0.6,
          cy + (rnd() - 0.5) * h * 0.6,
          4 + rnd() * 8,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      // pepperoni: 3 per slice
      for (let s = 0; s < 8; s++) {
        for (let k = 0; k < 3; k++) {
          const a = ((s + 0.25 + k * 0.25) / 8) * Math.PI * 2;
          const r = w * (k === 1 ? 0.27 : 0.15 + k * 0.06);
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          c.fillStyle = "#a3261d";
          c.beginPath();
          c.arc(x, y, 19, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#c63a2b";
          c.beginPath();
          c.arc(x - 3, y - 3, 13, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "rgba(90,15,10,0.6)";
          c.beginPath();
          c.arc(x + 5, y + 4, 2.5, 0, Math.PI * 2);
          c.arc(x - 6, y + 2, 2, 0, Math.PI * 2);
          c.fill();
        }
      }
      // cut lines
      c.strokeStyle = "rgba(120,60,20,0.5)";
      c.lineWidth = 3;
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * w * 0.5, cy + Math.sin(a) * w * 0.5);
        c.stroke();
      }
    },
    false,
  );

export const cardboardTex = () =>
  canvasTex("cardboard", 256, 256, (c, w, h) => {
    c.fillStyle = "#d9b27c";
    c.fillRect(0, 0, w, h);
    noise(c, w, h, 1500, 101, 0.08);
    c.strokeStyle = "rgba(120,80,40,0.25)";
    for (let y = 0; y < h; y += 6) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
  });

/** Pizza box lid (top) with a red slice icon, no brand. */
export const boxLidTex = () =>
  canvasTex(
    "boxlid",
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#f3ead8";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#c8312b";
      c.lineWidth = 10;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = "#c8312b";
      c.beginPath();
      c.moveTo(w / 2, h * 0.7);
      c.lineTo(w * 0.33, h * 0.32);
      c.quadraticCurveTo(w / 2, h * 0.22, w * 0.67, h * 0.32);
      c.closePath();
      c.fill();
      c.fillStyle = "#f3ead8";
      for (const [x, y] of [
        [0.47, 0.38],
        [0.55, 0.45],
        [0.49, 0.53],
      ]) {
        c.beginPath();
        c.arc(w * x, h * y, 9, 0, Math.PI * 2);
        c.fill();
      }
    },
    false,
  );

/** Clock face; hands are separate meshes. */
export const clockFaceTex = (
  key = "clockface",
  rim = "#5a3a2a",
  face = "#fbf4e2",
) =>
  canvasTex(
    key,
    512,
    512,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      c.fillStyle = rim;
      c.beginPath();
      c.arc(cx, cy, w / 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = face;
      c.beginPath();
      c.arc(cx, cy, w * 0.44, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#2a2025";
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const big = i % 5 === 0;
        c.save();
        c.translate(cx + Math.sin(a) * w * 0.4, cy - Math.cos(a) * w * 0.4);
        c.rotate(a);
        c.fillRect(big ? -5 : -2, 0, big ? 10 : 4, big ? 18 : 10);
        c.restore();
      }
      c.font = `bold 52px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let n = 1; n <= 12; n++) {
        const a = (n / 12) * Math.PI * 2;
        c.fillText(
          String(n),
          cx + Math.sin(a) * w * 0.29,
          cy - Math.cos(a) * w * 0.29 + 3,
        );
      }
    },
    false,
  );

/** Order screen: empty order list. */
export const orderScreenTex = () =>
  canvasTex(
    "orderscreen",
    512,
    384,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#123a52");
      g.addColorStop(1, "#0b2236");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1f8fb0";
      c.fillRect(0, 0, w, 64);
      c.fillStyle = "#e9fbff";
      c.font = `bold 40px ${FONT}`;
      c.textBaseline = "middle";
      c.fillText("ORDERS", 24, 34);
      c.textAlign = "right";
      c.font = `bold 30px ${FONT}`;
      c.fillText("FRI", w - 24, 34);
      c.textAlign = "left";
      // empty rows
      for (let i = 0; i < 5; i++) {
        const y = 92 + i * 52;
        c.strokeStyle = "rgba(140,220,255,0.25)";
        c.lineWidth = 3;
        c.setLineDash([12, 10]);
        c.strokeRect(24, y, w - 48, 40);
      }
      c.setLineDash([]);
      c.fillStyle = "rgba(200,240,255,0.85)";
      c.font = `bold 34px ${FONT}`;
      c.textAlign = "center";
      c.fillText("No new orders", w / 2, 92 + 2 * 52 + 20);
      c.fillStyle = "#6fe3a8";
      c.beginPath();
      c.arc(w - 40, h - 30, 10, 0, Math.PI * 2);
      c.fill();
    },
    false,
  );

/** Menu board (chalk on dark green, no brand names). idx picks contents. */
export const menuTex = (idx: number) =>
  canvasTex(
    `menu${idx}`,
    512,
    384,
    (c, w, h) => {
      c.fillStyle = "#23352e";
      c.fillRect(0, 0, w, h);
      noise(c, w, h, 2000, 111 + idx, 0.1, false);
      c.strokeStyle = "#c79a5b";
      c.lineWidth = 16;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = "#f5ecd7";
      c.textBaseline = "middle";
      c.font = `bold 46px ${SERIF}`;
      c.textAlign = "center";
      const titles = ["PIZZAS", "SIDES", "DRINKS"];
      c.fillText(titles[idx % 3], w / 2, 58);
      const items = [
        ["Pepperoni", "12"],
        ["Margherita", "10"],
        ["Veggie", "11"],
        ["Four Cheese", "13"],
        ["Garlic Knots", "5"],
        ["Wings", "8"],
        ["Salad", "6"],
        ["Breadsticks", "4"],
        ["Soda", "2"],
        ["Lemonade", "3"],
        ["Iced Tea", "3"],
        ["Water", "1"],
      ];
      c.font = `30px ${FONT}`;
      for (let i = 0; i < 4; i++) {
        const [n, p] = items[(idx % 3) * 4 + i];
        const y = 120 + i * 60;
        c.textAlign = "left";
        c.fillStyle = "#f5ecd7";
        c.fillText(n, 40, y);
        c.textAlign = "right";
        c.fillStyle = "#f4c35a";
        c.fillText(p, w - 40, y);
        c.strokeStyle = "rgba(245,236,215,0.25)";
        c.lineWidth = 2;
        c.setLineDash([4, 8]);
        c.beginPath();
        c.moveTo(60 + n.length * 16, y + 6);
        c.lineTo(w - 90, y + 6);
        c.stroke();
        c.setLineDash([]);
      }
    },
    false,
  );

/** Neon PIZZA (transparent background) - used with additive glow. */
export const neonTex = (text = "PIZZA", color = "#ff4a5c", key = "neon") =>
  canvasTex(
    key,
    1024,
    320,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.font = `bold 200px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowColor = color;
      c.shadowBlur = 40;
      c.strokeStyle = color;
      c.lineWidth = 22;
      c.strokeText(text, w / 2, h / 2 + 10);
      c.shadowBlur = 10;
      c.strokeStyle = "#ffe3e6";
      c.lineWidth = 7;
      c.strokeText(text, w / 2, h / 2 + 10);
    },
    false,
  );

/** Small framed pictures (generic art) for walls/shelves. */
export const pictureTex = (idx: number) =>
  canvasTex(
    `picture${idx}`,
    128,
    160,
    (c, w, h) => {
      const sets = [
        ["#e7c99a", "#7d9a6a", "#5a7fa8"],
        ["#d9b48a", "#8a5a44", "#3f3a50"],
        ["#f1d7a8", "#c97f5d", "#6f8fb0"],
        ["#cfc3a8", "#6c7a60", "#a65d4b"],
      ][idx % 4];
      c.fillStyle = sets[0];
      c.fillRect(0, 0, w, h);
      if (idx % 2 === 0) {
        // landscape: hills + sun
        c.fillStyle = sets[2];
        c.fillRect(0, 0, w, h * 0.55);
        c.fillStyle = "#f6e3a3";
        c.beginPath();
        c.arc(w * 0.7, h * 0.28, 14, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = sets[1];
        c.beginPath();
        c.moveTo(0, h * 0.6);
        c.quadraticCurveTo(w * 0.4, h * 0.38, w, h * 0.62);
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
      } else {
        // two little portrait silhouettes (a couple)
        c.fillStyle = sets[1];
        c.beginPath();
        c.arc(w * 0.38, h * 0.4, 16, 0, Math.PI * 2);
        c.arc(w * 0.64, h * 0.42, 14, 0, Math.PI * 2);
        c.fill();
        c.fillRect(w * 0.22, h * 0.52, w * 0.32, h * 0.48);
        c.fillRect(w * 0.5, h * 0.54, w * 0.28, h * 0.46);
        c.fillStyle = sets[2];
        c.fillRect(w * 0.5, h * 0.54, w * 0.28, h * 0.2);
      }
      c.strokeStyle = "#f8f1e2";
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
    },
    false,
  );

/** Book spines row for shelves. */
export const booksTex = () =>
  canvasTex(
    "books",
    256,
    64,
    (c, w, h) => {
      const cols = [
        "#8f3b33",
        "#2f5470",
        "#c99a3f",
        "#4f6b44",
        "#6b4a6a",
        "#c56a4a",
        "#2e3d55",
      ];
      const rnd = mulberry32(121);
      let x = 0;
      while (x < w) {
        const bw = 8 + rnd() * 12;
        const bh = h * (0.7 + rnd() * 0.3);
        c.fillStyle = cols[Math.floor(rnd() * cols.length)];
        c.fillRect(x, h - bh, bw - 1, bh);
        c.fillStyle = "rgba(255,230,180,0.5)";
        c.fillRect(x + 2, h - bh + 6, bw - 5, 2);
        c.fillRect(x + 2, h - 10, bw - 5, 2);
        x += bw;
      }
    },
    false,
  );

export const doorPanelTex = (base: string, key: string) =>
  canvasTex(
    key,
    128,
    256,
    (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      const panel = (x: number, y: number, pw: number, ph: number) => {
        c.fillStyle = "rgba(0,0,0,0.22)";
        c.fillRect(x, y, pw, ph);
        c.fillStyle = "rgba(255,255,255,0.12)";
        c.fillRect(x + 4, y + 4, pw - 8, ph - 8);
        c.fillStyle = base;
        c.fillRect(x + 8, y + 8, pw - 16, ph - 16);
      };
      panel(14, 120, 44, 120);
      panel(70, 120, 44, 120);
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(0, 0, 4, h);
      c.fillRect(w - 4, 0, 4, h);
    },
    false,
  );
