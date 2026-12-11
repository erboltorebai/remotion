// World A textures for the crusade hall (Canvas2D, cached through canvasTex).
// Same flat toon look as the characters: flat fills, plum ink, one shade tone.
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const INK = "#241726";
const SANS = '"Nunito", "DejaVu Sans", "Liberation Sans", sans-serif';
const SCRIPT = '"Caveat", "DejaVu Serif", serif';

// ------------------------------------------------------------------ crowd atlas
// CROWD_VARIANTS columns. Rows: 0 front arms down, 1 back arms down, 2 front arms up, 3 back arms up.
export const CROWD_VARIANTS = 24;
export const CROWD_CELL_W = 144;
export const CROWD_CELL_H = 256;
export const CROWD_ROWS = 4;

type Hair =
  | "short"
  | "afro"
  | "perm"
  | "feather"
  | "bald"
  | "mullet"
  | "bob"
  | "beehive"
  | "ponytail"
  | "cap"
  | "church"
  | "cowboy"
  | "spiky"
  | "bun";
type PersonSpec = {
  skin: string;
  shirt: string;
  hair: Hair;
  hairC: string;
  hatC?: string;
  pads?: boolean;
  glasses?: boolean;
  collar?: string;
  wide?: number;
};

const SKINS = ["#f6d2b4", "#eab793", "#d19a6e", "#ae7449", "#86522f", "#5e3820"];
const PEOPLE: PersonSpec[] = [
  { skin: SKINS[0], shirt: "#ff4fa3", hair: "feather", hairC: "#f2cf6a", pads: true },
  { skin: SKINS[4], shirt: "#2bb7b3", hair: "afro", hairC: "#2a1c18" },
  { skin: SKINS[1], shirt: "#6a4bd1", hair: "perm", hairC: "#8a4a2a", glasses: true },
  { skin: SKINS[0], shirt: "#8e9aa8", hair: "bald", hairC: "#d9d4cc", glasses: true, collar: "#ffffff" },
  { skin: SKINS[2], shirt: "#ffd23f", hair: "mullet", hairC: "#5a3a22" },
  { skin: SKINS[5], shirt: "#e8463a", hair: "church", hairC: "#1e1418", hatC: "#f0f0f0" },
  { skin: SKINS[1], shirt: "#3d6fd8", hair: "cap", hairC: "#6b4a2e", hatC: "#d93b3b" },
  { skin: SKINS[0], shirt: "#c9e86a", hair: "beehive", hairC: "#b8b2ae" },
  { skin: SKINS[3], shirt: "#f08a24", hair: "short", hairC: "#241812", collar: "#fff3dc" },
  { skin: SKINS[0], shirt: "#45c4ff", hair: "ponytail", hairC: "#d8a24a", pads: true },
  { skin: SKINS[2], shirt: "#7a3a5a", hair: "cowboy", hairC: "#3a2618", hatC: "#c49a62" },
  { skin: SKINS[4], shirt: "#ffffff", hair: "bob", hairC: "#18100e", pads: true },
  { skin: SKINS[1], shirt: "#ff7a7a", hair: "spiky", hairC: "#e0c060" },
  { skin: SKINS[0], shirt: "#5a6b8a", hair: "short", hairC: "#9a9a9a", glasses: true, collar: "#e9e2f0" },
  { skin: SKINS[5], shirt: "#c43bd6", hair: "perm", hairC: "#241614", pads: true },
  { skin: SKINS[0], shirt: "#2e8a5a", hair: "church", hairC: "#cfcac4", hatC: "#ff8fc0" },
  { skin: SKINS[2], shirt: "#1f2d5c", hair: "bun", hairC: "#2a1a12" },
  { skin: SKINS[3], shirt: "#ffb6d9", hair: "feather", hairC: "#3a2214" },
  { skin: SKINS[1], shirt: "#9be7d8", hair: "bald", hairC: "#7a5a3a", collar: "#ffffff", wide: 1.1 },
  { skin: SKINS[0], shirt: "#d6402e", hair: "mullet", hairC: "#c98a3a", glasses: true },
  { skin: SKINS[4], shirt: "#ffe066", hair: "church", hairC: "#18100e", hatC: "#6a2bb8" },
  { skin: SKINS[0], shirt: "#4a4aa8", hair: "afro", hairC: "#a8481e" },
  { skin: SKINS[2], shirt: "#ff6ad5", hair: "bob", hairC: "#f0d27a" },
  { skin: SKINS[1], shirt: "#6b6e78", hair: "cap", hairC: "#2a1a12", hatC: "#2b6be0", wide: 1.1 },
];

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function inked(c: CanvasRenderingContext2D, fill: string, path: () => void, lw = 4) {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.stroke();
}

function drawPerson(c: CanvasRenderingContext2D, ox: number, oy: number, s: PersonSpec, front: boolean, up: boolean, seed: number) {
  const W = CROWD_CELL_W;
  const H = CROWD_CELL_H;
  const r = mulberry32(seed);
  const cx = ox + W / 2;
  const headY = oy + 116;
  const hx = 27;
  const hy = 31;
  const sh = (s.pads ? 50 : 43) * (s.wide ?? 1);
  const shY = oy + 152;
  const bot = oy + H - 3;
  const lean = (r() - 0.5) * 6;
  c.lineJoin = "round";
  c.lineCap = "round";

  // arms up: behind the torso, a V of sleeves
  const arm = (side: number) => {
    const sx = cx + side * (sh - 8);
    const ex = cx + side * (sh + 12 + r() * 6);
    const ey = oy + 92 + r() * 10;
    const hx2 = cx + side * (sh - 2 + r() * 10);
    const hy2 = oy + 30 + r() * 12;
    c.lineWidth = 24;
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(sx, shY + 8);
    c.lineTo(ex, ey);
    c.lineTo(hx2, hy2 + 8);
    c.stroke();
    c.lineWidth = 16;
    c.strokeStyle = s.shirt;
    c.stroke();
    inked(c, s.skin, () => c.ellipse(hx2, hy2, 10, 12, side * 0.3, 0, Math.PI * 2), 3.5);
    // fingers spread
    c.strokeStyle = INK;
    c.lineWidth = 3;
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.moveTo(hx2 + k * 5, hy2 - 8);
      c.lineTo(hx2 + k * 8, hy2 - 16);
      c.stroke();
    }
  };
  if (up) {
    arm(-1);
    arm(1);
  }

  // hair that sits behind the head (afro, feather, mullet back, ponytail)
  const behind = () => {
    if (s.hair === "afro") inked(c, s.hairC, () => c.ellipse(cx, headY - 10, 46, 44, 0, 0, Math.PI * 2));
    if (s.hair === "feather")
      inked(c, s.hairC, () => {
        c.moveTo(cx - 40, headY + 34);
        c.quadraticCurveTo(cx - 52, headY - 30, cx, headY - 44);
        c.quadraticCurveTo(cx + 52, headY - 30, cx + 40, headY + 34);
        c.quadraticCurveTo(cx, headY + 20, cx - 40, headY + 34);
      });
    if (s.hair === "mullet" || (s.hair === "bob" && !front))
      inked(c, s.hairC, () => c.roundRect(cx - 30, headY - 20, 60, s.hair === "mullet" ? 66 : 50, 14));
    if (s.hair === "ponytail")
      inked(c, s.hairC, () => c.ellipse(cx + 30, headY + 14, 12, 30, 0.5, 0, Math.PI * 2));
    if (s.hair === "perm")
      for (let k = 0; k < 9; k++) {
        const a = Math.PI * (0.05 + (k / 8) * 0.9);
        inked(c, s.hairC, () => c.arc(cx - Math.cos(a) * 32, headY - Math.sin(a) * 30 + 6, 14, 0, Math.PI * 2), 3);
      }
    if (s.hair === "beehive") inked(c, s.hairC, () => c.ellipse(cx, headY - 40, 28, 36, 0, 0, Math.PI * 2));
    if (s.hair === "bun") inked(c, s.hairC, () => c.arc(cx, headY - 34, 14, 0, Math.PI * 2));
  };
  behind();

  // torso
  inked(c, s.shirt, () => {
    c.moveTo(cx - sh + lean, shY + 12);
    c.quadraticCurveTo(cx - sh + lean, shY - 4, cx - sh + 16 + lean, shY - 6);
    c.lineTo(cx + sh - 16 + lean, shY - 6);
    c.quadraticCurveTo(cx + sh + lean, shY - 4, cx + sh + lean, shY + 12);
    c.lineTo(cx + sh - 6, bot);
    c.lineTo(cx - sh + 6, bot);
    c.closePath();
  });
  // shade crescent on the right
  c.fillStyle = shade(s.shirt, 0.78);
  c.beginPath();
  c.moveTo(cx + sh - 14 + lean, shY - 2);
  c.quadraticCurveTo(cx + sh - 2 + lean, shY + 6, cx + sh - 8, bot - 2);
  c.lineTo(cx + sh - 20, bot - 2);
  c.quadraticCurveTo(cx + sh - 16, shY + 40, cx + sh - 14 + lean, shY - 2);
  c.fill();
  if (front && s.collar) {
    inked(c, s.collar, () => {
      c.moveTo(cx - 16 + lean, shY - 6);
      c.lineTo(cx + lean, shY + 22);
      c.lineTo(cx + 16 + lean, shY - 6);
      c.closePath();
    }, 3);
  }
  if (front && !s.collar) {
    // neckline
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx + lean, shY - 8, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
  }
  // arms down: sleeves at the sides, hands in the lap (front)
  if (!up) {
    for (const side of [-1, 1]) {
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx + side * (sh - 12) + lean, shY + 14);
      c.quadraticCurveTo(cx + side * (sh - 10), shY + 60, cx + side * (sh - 16), bot - 12);
      c.stroke();
      if (front) inked(c, s.skin, () => c.ellipse(cx + side * 14, bot - 14, 11, 8, 0, 0, Math.PI * 2), 3);
    }
  }
  // neck
  c.fillStyle = shade(s.skin, 0.85);
  c.fillRect(cx - 8 + lean * 0.5, headY + 22, 16, shY - headY - 24);
  // head
  inked(c, s.skin, () => c.ellipse(cx + lean * 0.5, headY, hx, hy, 0, 0, Math.PI * 2));
  // ears
  for (const side of [-1, 1]) inked(c, s.skin, () => c.ellipse(cx + lean * 0.5 + side * (hx + 1), headY + 4, 6, 9, 0, 0, Math.PI * 2), 3);
  const hxc = cx + lean * 0.5;
  if (front) {
    // face
    c.fillStyle = INK;
    const eyeY = headY + 2;
    c.beginPath();
    c.ellipse(hxc - 10, eyeY, 3.6, up ? 4.6 : 4, 0, 0, Math.PI * 2);
    c.ellipse(hxc + 10, eyeY, 3.6, up ? 4.6 : 4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,110,130,0.35)";
    c.beginPath();
    c.ellipse(hxc - 16, eyeY + 10, 6, 4, 0, 0, Math.PI * 2);
    c.ellipse(hxc + 16, eyeY + 10, 6, 4, 0, 0, Math.PI * 2);
    c.fill();
    if (up) {
      inked(c, "#7a2232", () => c.ellipse(hxc, eyeY + 15, 7, 8, 0, 0, Math.PI * 2), 3);
    } else {
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(hxc, eyeY + 8, 9, 0.2 * Math.PI, 0.8 * Math.PI);
      c.stroke();
    }
    if (s.glasses) {
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(hxc - 10, eyeY, 8, 0, Math.PI * 2);
      c.moveTo(hxc + 18, eyeY);
      c.arc(hxc + 10, eyeY, 8, 0, Math.PI * 2);
      c.moveTo(hxc - 2, eyeY);
      c.lineTo(hxc + 2, eyeY);
      c.stroke();
    }
  }
  // hair on top / hats
  const cap = (fill: string, y0: number) =>
    inked(c, fill, () => {
      c.moveTo(hxc - hx - 2, y0);
      c.quadraticCurveTo(hxc - hx - 4, headY - hy - 10, hxc, headY - hy - 8);
      c.quadraticCurveTo(hxc + hx + 4, headY - hy - 10, hxc + hx + 2, y0);
      c.quadraticCurveTo(hxc, y0 - 12, hxc - hx - 2, y0);
    });
  if (!front && s.hair !== "bald" && s.hair !== "cap" && s.hair !== "church" && s.hair !== "cowboy") {
    // back of the head: hair covers it
    inked(c, s.hairC, () => c.ellipse(hxc, headY - 2, hx + 1, hy + 1, 0, 0, Math.PI * 2));
  }
  switch (s.hair) {
    case "short":
    case "mullet":
    case "bob":
    case "feather":
    case "ponytail":
      cap(s.hairC, headY - (s.hair === "bob" ? 4 : 10));
      if (s.hair === "bob" && front) {
        for (const side of [-1, 1]) inked(c, s.hairC, () => c.roundRect(hxc + side * (hx - 2) - 7, headY - 12, 14, 40, 7), 3);
      }
      break;
    case "spiky":
      inked(c, s.hairC, () => {
        c.moveTo(hxc - hx, headY - 8);
        for (let k = 0; k <= 6; k++) c.lineTo(hxc - hx + (k * 2 * hx) / 6, headY - hy - (k % 2 === 0 ? 4 : 18));
        c.lineTo(hxc + hx, headY - 8);
        c.closePath();
      });
      break;
    case "afro":
    case "perm":
      cap(s.hairC, headY - 12);
      break;
    case "beehive":
    case "bun":
      cap(s.hairC, headY - 8);
      break;
    case "bald":
      for (const side of [-1, 1]) inked(c, s.hairC, () => c.ellipse(hxc + side * (hx - 3), headY - 4, 7, 12, 0, 0, Math.PI * 2), 3);
      if (!front) {
        c.fillStyle = "rgba(255,255,255,0.5)";
        c.beginPath();
        c.ellipse(hxc - 8, headY - 18, 7, 4, -0.4, 0, Math.PI * 2);
        c.fill();
      }
      break;
    case "cap":
      cap(s.hatC ?? "#d33", headY - 8);
      if (front) inked(c, s.hatC ?? "#d33", () => c.ellipse(hxc, headY - 10, hx + 10, 7, 0, 0, Math.PI * 2), 3);
      break;
    case "church": {
      cap(s.hairC, headY - 8);
      inked(c, s.hatC ?? "#fff", () => c.ellipse(hxc, headY - hy + 4, hx + 24, 9, 0, 0, Math.PI * 2));
      inked(c, s.hatC ?? "#fff", () => c.roundRect(hxc - hx + 4, headY - hy - 18, 2 * hx - 8, 22, 8));
      inked(c, "#ff5a8a", () => c.arc(hxc + 14, headY - hy - 6, 7, 0, Math.PI * 2), 3);
      break;
    }
    case "cowboy":
      cap(s.hairC, headY - 8);
      inked(c, s.hatC ?? "#c49a62", () => c.ellipse(hxc, headY - hy + 2, hx + 22, 8, 0, 0, Math.PI * 2));
      inked(c, s.hatC ?? "#c49a62", () => {
        c.moveTo(hxc - hx + 2, headY - hy + 2);
        c.lineTo(hxc - hx + 6, headY - hy - 24);
        c.quadraticCurveTo(hxc, headY - hy - 14, hxc + hx - 6, headY - hy - 24);
        c.lineTo(hxc + hx - 2, headY - hy + 2);
        c.closePath();
      });
      break;
  }
}

/** Crowd atlas: CROWD_VARIANTS x 4 cells (front/back x arms down/up), transparent background. */
export const crowdAtlasTex = () => {
  const t = canvasTex(
    "crowdAtlas",
    CROWD_VARIANTS * CROWD_CELL_W,
    CROWD_ROWS * CROWD_CELL_H,
    (c) => {
      PEOPLE.forEach((p, v) => {
        for (let row = 0; row < 4; row++) {
          const front = row % 2 === 0;
          const up = row >= 2;
          c.save();
          c.beginPath();
          c.rect(v * CROWD_CELL_W, row * CROWD_CELL_H, CROWD_CELL_W, CROWD_CELL_H);
          c.clip();
          drawPerson(c, v * CROWD_CELL_W, row * CROWD_CELL_H, p, front, up, 1000 + v * 7);
          c.restore();
        }
      });
    },
    false,
  );
  return t;
};

// ------------------------------------------------------------------ fabrics & surfaces
/** Velvet curtain folds, greyscale (tint with the material colour). 1 tile = 2 m wide. */
export const velvetTex = () =>
  canvasTex("velvet", 256, 64, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 5 + 0.6 * Math.sin(u * Math.PI * 2 * 2));
      const k = 0.42 + 0.58 * Math.pow(v, 1.4);
      const g = Math.round(255 * k);
      c.fillStyle = `rgb(${g},${g},${g})`;
      c.fillRect(x, 0, 1, h);
    }
    // fold creases
    c.fillStyle = "rgba(36,23,38,0.45)";
    for (let k = 0; k < 5; k++) c.fillRect(((k + 0.72) / 5) * w, 0, 2, h);
  });

/** Gold tinsel / sequin backdrop (greyscale sparkles on dark). 1 tile = 1 m. */
export const tinselTex = () =>
  canvasTex("tinsel", 256, 256, (c, w, h) => {
    c.fillStyle = "#3a2a30";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(77);
    for (let x = 0; x < w; x += 16) {
      const g = 110 + r() * 120;
      const grad = c.createLinearGradient(x, 0, x + 14, 0);
      grad.addColorStop(0, `rgb(${g * 0.5},${g * 0.45},${g * 0.4})`);
      grad.addColorStop(0.5, `rgb(${g},${g * 0.92},${g * 0.78})`);
      grad.addColorStop(1, `rgb(${g * 0.5},${g * 0.45},${g * 0.4})`);
      c.fillStyle = grad;
      c.fillRect(x + 1, 0, 14, h);
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,250,230,${0.5 + r() * 0.5})`;
      c.beginPath();
      c.arc(r() * w, r() * h, 2 + r() * 2, 0, Math.PI * 2);
      c.fill();
    }
  });

/** Red runway carpet with gold borders (u across the width). */
export const carpetTex = () =>
  canvasTex("runwayCarpet", 128, 256, (c, w, h) => {
    c.fillStyle = "#b3122e";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#8e0c24";
    for (let y = 0; y < h; y += 32) {
      c.beginPath();
      c.moveTo(w / 2, y);
      c.lineTo(w / 2 + 14, y + 16);
      c.lineTo(w / 2, y + 32);
      c.lineTo(w / 2 - 14, y + 16);
      c.fill();
    }
    c.fillStyle = "#f2c14e";
    c.fillRect(0, 0, 10, h);
    c.fillRect(w - 10, 0, 10, h);
    c.fillStyle = "#c8932c";
    c.fillRect(12, 0, 3, h);
    c.fillRect(w - 15, 0, 3, h);
  });

/** Hall floor: 80s hotel carpet (navy with teal/magenta diamonds). 1 tile = 2 m. */
export const hallCarpetTex = () =>
  canvasTex("hallCarpet", 256, 256, (c, w, h) => {
    c.fillStyle = "#2a1f4a";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const px = x * 64 + (y % 2) * 32;
        const py = y * 64;
        c.fillStyle = (x + y) % 2 ? "#3b8a8c" : "#9a3a7a";
        c.beginPath();
        c.moveTo(px + 32, py + 14);
        c.lineTo(px + 46, py + 32);
        c.lineTo(px + 32, py + 50);
        c.lineTo(px + 18, py + 32);
        c.fill();
        c.fillStyle = "#c9a14a";
        c.fillRect(px + 30, py + 30, 4, 4);
      }
  });

/** Glossy stage deck: dark plum planks (1 tile = 2 m). */
export const stageDeckTex = () =>
  canvasTex("stageDeck", 256, 256, (c, w, h) => {
    c.fillStyle = "#3a2440";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(5);
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = `rgba(${40 + r() * 30},${20 + r() * 16},${50 + r() * 30},0.6)`;
      c.fillRect(0, y, w, 15);
      c.fillStyle = "rgba(10,4,14,0.8)";
      c.fillRect(0, y + 15, w, 1);
      const sx = r() * w;
      c.fillRect(sx, y, 1, 15);
    }
  });

/** Speaker grille: black with a dot mesh. */
export const grilleTex = () =>
  canvasTex("grille", 64, 64, (c, w, h) => {
    c.fillStyle = "#1d1a22";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#3a3542";
    for (let y = 2; y < h; y += 4) for (let x = 2 + ((y / 4) % 2) * 2; x < w; x += 4) c.fillRect(x, y, 2, 2);
  });

/** Acoustic wall panels for the hall (1 tile = 4 m wide x 4 m high). */
export const hallWallTex = () =>
  canvasTex("hallWall", 256, 256, (c, w, h) => {
    c.fillStyle = "#3b2350";
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? "#462a5e" : "#341e48";
      c.fillRect(k * 64 + 3, 0, 58, h);
      c.fillStyle = "rgba(20,8,30,0.7)";
      c.fillRect(k * 64, 0, 3, h);
    }
    c.fillStyle = "#5a3a6e";
    c.fillRect(0, h * 0.62, w, 6);
  });

/** Soft noisy haze blob (white, alpha). */
export const hazeTex = () =>
  canvasTex(
    "haze",
    256,
    256,
    (c, w, h) => {
      const r = mulberry32(31);
      for (let i = 0; i < 70; i++) {
        const x = w * (0.2 + 0.6 * r());
        const y = h * (0.25 + 0.5 * r());
        const rad = 30 + r() * 60;
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(255,255,255,${0.05 + r() * 0.06})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      // vignette mask so the quad edge is invisible
      c.globalCompositeOperation = "destination-in";
      const m = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      m.addColorStop(0, "rgba(0,0,0,1)");
      m.addColorStop(0.7, "rgba(0,0,0,0.6)");
      m.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = m;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
    },
    false,
  );

/** Soft round dot (for dust motes / camera flashes). */
export const dotTex = () =>
  canvasTex(
    "dotA",
    64,
    64,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, "rgba(255,255,255,0.6)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Four-point star flare (camera flashes, sparkle on the earpiece / bulbs). */
export const starTex = () =>
  canvasTex(
    "starA",
    128,
    128,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.22);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const lg = c.createLinearGradient(w / 2 - dx * w * 0.5, h / 2 - dy * h * 0.5, w / 2 + dx * w * 0.5, h / 2 + dy * h * 0.5);
        lg.addColorStop(0, "rgba(255,255,255,0)");
        lg.addColorStop(0.5, "rgba(255,255,255,0.95)");
        lg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = lg;
        if (dx) c.fillRect(0, h / 2 - 2, w, 4);
        else c.fillRect(w / 2 - 2, 0, 4, h);
      }
    },
    false,
  );

// ------------------------------------------------------------------ signs
/** "Miracle Crusade" banner text (transparent, gold script with plum ink). Draw once fonts are ready. */
export const bannerTextTex = () =>
  canvasTex(
    "bannerText",
    2048,
    410,
    (c, w, h) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `700 300px ${SCRIPT}`;
      const y = h * 0.52;
      c.save();
      c.translate(w / 2, y);
      c.transform(1, 0, -0.12, 1, 0, 0);
      c.lineJoin = "round";
      // drop shadow
      c.fillStyle = "rgba(30,8,30,0.9)";
      c.fillText("Miracle Crusade", 10, 14);
      c.lineWidth = 22;
      c.strokeStyle = INK;
      c.strokeText("Miracle Crusade", 0, 0);
      const g = c.createLinearGradient(0, -120, 0, 120);
      g.addColorStop(0, "#fff6c8");
      g.addColorStop(0.35, "#ffd24a");
      g.addColorStop(0.55, "#d48a12");
      g.addColorStop(0.62, "#ffe27a");
      g.addColorStop(1, "#b8640a");
      c.fillStyle = g;
      c.fillText("Miracle Crusade", 0, 0);
      c.lineWidth = 3;
      c.strokeStyle = "rgba(255,255,240,0.8)";
      c.strokeText("Miracle Crusade", -2, -3);
      c.restore();
      // stars at both ends
      for (const sx of [0.045, 0.955]) {
        c.save();
        c.translate(w * sx, h * 0.5);
        c.fillStyle = "#ffe27a";
        c.strokeStyle = INK;
        c.lineWidth = 8;
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          const rr = k % 2 ? 26 : 64;
          c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath();
        c.stroke();
        c.fill();
        c.restore();
      }
    },
    false,
  );

/** Banner cloth behind the script: royal purple with a gold double border. */
export const bannerClothTex = () =>
  canvasTex(
    "bannerCloth",
    1024,
    205,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#5a1a7a");
      g.addColorStop(1, "#2c0a44");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#f2c14e";
      c.lineWidth = 8;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.lineWidth = 3;
      c.strokeRect(24, 24, w - 48, h - 48);
      c.fillStyle = "rgba(255,255,255,0.05)";
      for (let x = 0; x < w; x += 40) c.fillRect(x, 0, 18, h);
    },
    false,
  );

/** "HEALING NIGHT · 1986" chrome sign (transparent background). */
export const subBannerTex = () =>
  canvasTex(
    "subBanner",
    1536,
    200,
    (c, w, h) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `italic 900 132px ${SANS}`;
      const txt = "HEALING NIGHT · 1986";
      c.lineJoin = "round";
      c.lineWidth = 18;
      c.strokeStyle = INK;
      c.strokeText(txt, w / 2, h / 2 + 4);
      const g = c.createLinearGradient(0, h * 0.15, 0, h * 0.85);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.45, "#9ff3ff");
      g.addColorStop(0.52, "#ff4fb8");
      g.addColorStop(1, "#ffd0f0");
      c.fillStyle = g;
      c.fillText(txt, w / 2, h / 2 + 4);
    },
    false,
  );

/** Green "EXIT" sign face. */
export const exitTex = () =>
  canvasTex(
    "exitSign",
    256,
    96,
    (c, w, h) => {
      c.fillStyle = "#0a1a0e";
      c.fillRect(0, 0, w, h);
      c.font = `900 70px ${SANS}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#6bff8a";
      c.fillText("EXIT", w / 2, h / 2 + 3);
    },
    false,
  );

/** Press mic flag cube face: station call letters. */
export const micFlagTex = (label: string, bg: string, fg: string) =>
  canvasTex(
    `micflag_${label}_${bg}`,
    128,
    128,
    (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = fg;
      c.lineWidth = 6;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const size = label.length > 4 ? 30 : label.length > 3 ? 38 : 50;
      c.font = `900 ${size}px ${SANS}`;
      c.fillText(label, w / 2, h / 2 + 2);
    },
    false,
  );

/** Litter atlas (4 cells across): prayer card, flyer, program, crumpled paper. */
export const litterTex = () =>
  canvasTex(
    "litter",
    512,
    128,
    (c) => {
      // prayer card: white with blue lines
      c.fillStyle = "#fbf8ee";
      c.fillRect(4, 20, 120, 88);
      c.strokeStyle = "#7aa0e0";
      c.lineWidth = 2;
      for (let y = 40; y < 104; y += 12) {
        c.beginPath();
        c.moveTo(12, y);
        c.lineTo(116, y);
        c.stroke();
      }
      c.fillStyle = "#c0392b";
      c.fillRect(10, 24, 108, 8);
      c.strokeStyle = "#2a3a8a";
      c.lineWidth = 2;
      for (let y = 38; y < 100; y += 12) {
        c.beginPath();
        c.moveTo(16, y);
        c.bezierCurveTo(40, y - 5, 60, y + 4, 90 + (y % 20), y - 2);
        c.stroke();
      }
      // flyer: pink with a gold star
      c.fillStyle = "#ff9ad0";
      c.fillRect(132, 8, 120, 112);
      c.fillStyle = "#ffd24a";
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = k % 2 ? 14 : 34;
        c.lineTo(192 + Math.cos(a) * rr, 50 + Math.sin(a) * rr);
      }
      c.fill();
      c.fillStyle = "#5a1a7a";
      c.fillRect(146, 92, 92, 8);
      c.fillRect(156, 104, 72, 6);
      // program: cream folded
      c.fillStyle = "#f3e3c0";
      c.fillRect(264, 12, 112, 104);
      c.fillStyle = "#d8c29a";
      c.fillRect(318, 12, 4, 104);
      c.fillStyle = "#5a1a7a";
      c.fillRect(276, 24, 36, 18);
      c.fillStyle = "#9a8a70";
      for (let y = 50; y < 108; y += 8) c.fillRect(276, y, 36, 3);
      // crumpled ball
      c.fillStyle = "#ece6d8";
      c.beginPath();
      c.arc(448, 64, 40, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#b8ae98";
      c.lineWidth = 3;
      const r = mulberry32(9);
      for (let k = 0; k < 9; k++) {
        c.beginPath();
        c.moveTo(448 + (r() - 0.5) * 60, 64 + (r() - 0.5) * 60);
        c.lineTo(448 + (r() - 0.5) * 60, 64 + (r() - 0.5) * 60);
        c.stroke();
      }
    },
    false,
  );

/** Podium front: walnut panel with gold pinstripes and a blank brass plaque. */
export const podiumFrontTex = () =>
  canvasTex(
    "podiumFront",
    256,
    320,
    (c, w, h) => {
      c.fillStyle = "#5a2e1c";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(3);
      for (let i = 0; i < 40; i++) {
        c.strokeStyle = `rgba(30,12,6,${0.2 + r() * 0.3})`;
        c.lineWidth = 1 + r() * 2;
        const x = r() * w;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h);
        c.stroke();
      }
      c.strokeStyle = "#e0b04a";
      c.lineWidth = 5;
      c.strokeRect(18, 18, w - 36, h - 36);
      c.lineWidth = 2;
      c.strokeRect(30, 30, w - 60, h - 60);
      // brass plaque (oval)
      c.fillStyle = "#d9a63a";
      c.beginPath();
      c.ellipse(w / 2, h * 0.36, 62, 40, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#7a4a10";
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = "#fff2b0";
      c.beginPath();
      c.ellipse(w / 2 - 16, h * 0.36 - 14, 18, 7, -0.3, 0, Math.PI * 2);
      c.fill();
    },
    false,
  );
