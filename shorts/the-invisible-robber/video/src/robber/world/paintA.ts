// Canvas2D textures for World A sets: Apartment, Bank, BankStreet (no downloads, cached via canvasTex).
import * as THREE from "three";
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';

function noise(
  c: CanvasRenderingContext2D,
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
    c.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

/** Centered text that shrinks to fit maxW. */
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

// ================================================================ APARTMENT
/** 70s kitchen tiles: yellow-green 15 cm squares with avocado/mustard daisy accents. 1 tile = 0.6 m. */
export const aptTileTex = () =>
  canvasTex("aptTile", 256, 256, (c, w, h) => {
    c.fillStyle = "#c9c38a";
    c.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    const rnd = mulberry32(711);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const accent = (i + j * 3) % 5 === 1;
        const k = 0.94 + rnd() * 0.08;
        const base = accent ? [234, 178, 52] : [196, 214, 92];
        c.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`;
        rr(c, i * s + 3, j * s + 3, s - 6, s - 6, 5);
        c.fill();
        // glaze highlight
        c.fillStyle = "rgba(255,255,230,0.55)";
        c.fillRect(i * s + 8, j * s + 8, s * 0.42, 4);
        c.fillRect(i * s + 8, j * s + 8, 4, s * 0.3);
        if (accent) {
          // daisy
          const cx = i * s + s / 2;
          const cy = j * s + s / 2;
          c.fillStyle = "#fff6d8";
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            c.beginPath();
            c.ellipse(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, 8, 4.5, a, 0, 7);
            c.fill();
          }
          c.fillStyle = "#c2621c";
          c.beginPath();
          c.arc(cx, cy, 6, 0, 7);
          c.fill();
        }
      }
  });

/** Dark-ish 70s wood panelling, vertical grooves. 1 tile = 1.2 m (u) x 1.2 m (v). Coloured. */
export const woodPanelTex = () =>
  canvasTex("woodPanel", 256, 256, (c, w, h) => {
    const rnd = mulberry32(919);
    const planks = 6;
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const k = 0.86 + rnd() * 0.24;
      c.fillStyle = `rgb(${158 * k},${96 * k},${54 * k})`;
      c.fillRect(i * pw, 0, pw, h);
      // grain
      for (let g = 0; g < 9; g++) {
        const x0 = i * pw + 3 + rnd() * (pw - 6);
        c.strokeStyle = `rgba(70,32,14,${0.16 + rnd() * 0.2})`;
        c.lineWidth = 1 + rnd() * 1.5;
        c.beginPath();
        c.moveTo(x0, 0);
        for (let y = 0; y <= h; y += 16) c.lineTo(x0 + Math.sin(y * 0.05 + g * 2 + i) * 2.5, y);
        c.stroke();
      }
      // knot
      if (rnd() > 0.5) {
        const ky = rnd() * h;
        const kx = i * pw + pw / 2;
        c.strokeStyle = "rgba(70,32,14,0.45)";
        c.lineWidth = 1.5;
        for (let r = 3; r < 12; r += 3) {
          c.beginPath();
          c.ellipse(kx, ky, r * 0.6, r * 1.4, 0, 0, 7);
          c.stroke();
        }
      }
      // groove
      c.fillStyle = "rgba(30,12,6,0.85)";
      c.fillRect(i * pw, 0, 3, h);
      c.fillStyle = "rgba(255,210,160,0.18)";
      c.fillRect(i * pw + 3, 0, 2, h);
    }
  });

/** Burnt orange shag carpet. 1 tile = 1 m. */
export const shagTex = () =>
  canvasTex("shag", 256, 256, (c, w, h) => {
    c.fillStyle = "#c46a2c";
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(5151);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const k = 0.7 + rnd() * 0.55;
      c.strokeStyle = `rgba(${220 * k},${120 * k},${50 * k},0.85)`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (rnd() - 0.5) * 5, y + (rnd() - 0.5) * 5);
      c.stroke();
    }
  });

/** Kitchen linoleum: mustard / cream diamond checker. 1 tile = 0.6 m. */
export const linoTex = () =>
  canvasTex("lino", 256, 256, (c, w, h) => {
    c.fillStyle = "#f1e3b8";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#d9a441";
    const s = w / 2;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        if ((i + j) % 2) continue;
        c.fillRect(i * s, j * s, s, s);
      }
    c.fillStyle = "#a35a2a";
    for (let i = 0; i <= 2; i++)
      for (let j = 0; j <= 2; j++) {
        c.save();
        c.translate(i * s, j * s);
        c.rotate(Math.PI / 4);
        c.fillRect(-9, -9, 18, 18);
        c.restore();
      }
    noise(c, w, h, 1500, 61, 0.08);
  });

/** Posters for Wheeler's walls. 0 BELIEVE (sunset mountain), 1 SLAM (basketball), 2 lemon "WHEN LIFE GIVES YOU LEMONS", 3 band "THE SQUEEZE". */
export const aptPosterTex = (idx: number) =>
  canvasTex(
    `aptPoster${idx}`,
    320,
    440,
    (c, w, h) => {
      if (idx === 0) {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#3a1d6e");
        g.addColorStop(0.45, "#e2477a");
        g.addColorStop(0.7, "#ffb347");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffe36b";
        c.beginPath();
        c.arc(w / 2, h * 0.58, 70, 0, 7);
        c.fill();
        c.fillStyle = "#2a1546";
        c.beginPath();
        c.moveTo(0, h * 0.8);
        c.lineTo(w * 0.28, h * 0.5);
        c.lineTo(w * 0.45, h * 0.66);
        c.lineTo(w * 0.68, h * 0.42);
        c.lineTo(w, h * 0.74);
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
        c.fillStyle = "#ffffff";
        c.textAlign = "center";
        c.textBaseline = "middle";
        fitText(c, "BELIEVE", w / 2, h * 0.88, w * 0.85, 64, SERIF);
        c.font = `16px ${SERIF}`;
        c.fillText("YOU CAN DO ANYTHING", w / 2, h * 0.95);
      } else if (idx === 1) {
        c.fillStyle = "#1b9aaa";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#7b2cbf";
        for (let i = -4; i < 12; i++) {
          c.save();
          c.translate(i * 50, 0);
          c.rotate(0.35);
          c.fillRect(0, -50, 22, h * 1.4);
          c.restore();
        }
        // ball
        c.fillStyle = "#f28c28";
        c.beginPath();
        c.arc(w * 0.55, h * 0.42, 90, 0, 7);
        c.fill();
        c.strokeStyle = "#3a1d0a";
        c.lineWidth = 6;
        c.stroke();
        c.beginPath();
        c.moveTo(w * 0.55 - 90, h * 0.42);
        c.lineTo(w * 0.55 + 90, h * 0.42);
        c.moveTo(w * 0.55, h * 0.42 - 90);
        c.lineTo(w * 0.55, h * 0.42 + 90);
        c.stroke();
        c.beginPath();
        c.arc(w * 0.55 - 120, h * 0.42, 90, -0.8, 0.8);
        c.stroke();
        c.beginPath();
        c.arc(w * 0.55 + 120, h * 0.42, 90, Math.PI - 0.8, Math.PI + 0.8);
        c.stroke();
        c.fillStyle = "#ffe14d";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.save();
        c.translate(w / 2, h * 0.8);
        c.rotate(-0.08);
        c.strokeStyle = "#1a0b2e";
        c.lineWidth = 10;
        c.font = `bold italic 92px ${FONT}`;
        c.strokeText("SLAM!", 0, 0);
        c.fillText("SLAM!", 0, 0);
        c.restore();
      } else if (idx === 2) {
        c.fillStyle = "#fff4c2";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#3cb371";
        c.beginPath();
        c.ellipse(w * 0.62, h * 0.2, 46, 20, -0.6, 0, 7);
        c.fill();
        c.fillStyle = "#ffd21f";
        c.beginPath();
        c.ellipse(w / 2, h * 0.43, 112, 84, -0.3, 0, 7);
        c.fill();
        c.strokeStyle = "#c79a00";
        c.lineWidth = 6;
        c.stroke();
        c.fillStyle = "#fff9d8";
        c.beginPath();
        c.ellipse(w * 0.42, h * 0.36, 30, 14, -0.5, 0, 7);
        c.fill();
        // sunglasses on the lemon
        c.fillStyle = "#151020";
        rr(c, w * 0.3, h * 0.4, 62, 34, 12);
        c.fill();
        rr(c, w * 0.53, h * 0.4, 62, 34, 12);
        c.fill();
        c.fillRect(w * 0.46, h * 0.42, 24, 6);
        c.fillStyle = "#2a1546";
        c.textAlign = "center";
        c.textBaseline = "middle";
        fitText(c, "WHEN LIFE GIVES", w / 2, h * 0.72, w * 0.86, 34);
        fitText(c, "YOU LEMONS...", w / 2, h * 0.8, w * 0.86, 34);
        c.fillStyle = "#e2477a";
        fitText(c, "BE COOL.", w / 2, h * 0.91, w * 0.86, 44);
      } else {
        c.fillStyle = "#151020";
        c.fillRect(0, 0, w, h);
        const g = c.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.4, 200);
        g.addColorStop(0, "#00e5ff");
        g.addColorStop(1, "rgba(0,229,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ff2fa0";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `bold 40px ${FONT}`;
        c.fillText("THE", w / 2, h * 0.14);
        fitText(c, "SQUEEZE", w / 2, h * 0.24, w * 0.9, 80);
        // three silhouettes
        c.fillStyle = "#0a0612";
        for (let i = 0; i < 3; i++) {
          const x = w * (0.25 + i * 0.25);
          c.beginPath();
          c.arc(x, h * 0.5, 26, 0, 7);
          c.fill();
          c.fillRect(x - 32, h * 0.56, 64, 120);
        }
        c.fillStyle = "#ffe14d";
        c.font = `bold 26px ${FONT}`;
        c.fillText("LIVE '95 TOUR", w / 2, h * 0.9);
      }
      c.strokeStyle = "rgba(255,255,255,0.9)";
      c.lineWidth = 8;
      c.strokeRect(4, 4, w - 8, h - 8);
    },
    false,
  );

/** CRT screen pictures. "show" = bright cartoon game show, "static" = snow (offset per frame). */
export const crtShowTex = () =>
  canvasTex(
    "crtShow",
    256,
    192,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#2f6bff");
      g.addColorStop(1, "#8a2be2");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // spotlight rays
      c.fillStyle = "rgba(255,255,255,0.18)";
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(w / 2, -10);
        c.lineTo(i * 40 - 20, h);
        c.lineTo(i * 40 + 5, h);
        c.fill();
      }
      // wheel
      const cx = w * 0.5;
      const cy = h * 0.5;
      const cols = ["#ff3b3b", "#ffd21f", "#2ecc71", "#1e90ff", "#ff7f00", "#ff2fa0"];
      for (let i = 0; i < 12; i++) {
        c.fillStyle = cols[i % cols.length];
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, 58, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(cx, cy, 10, 0, 7);
      c.fill();
      c.fillStyle = "#ffe14d";
      c.font = `bold 26px ${FONT}`;
      c.textAlign = "center";
      c.fillText("$$ SPIN! $$", cx, h - 14);
      // scanlines
      c.fillStyle = "rgba(0,0,0,0.18)";
      for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
    },
    false,
  );

export const crtStaticTex = () =>
  canvasTex("crtStatic", 128, 128, (c, w, h) => {
    const rnd = mulberry32(4242);
    const img = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = 60 + rnd() * 195;
      img.data[i * 4] = v * 0.92;
      img.data[i * 4 + 1] = v * 0.97;
      img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    c.fillStyle = "rgba(0,0,0,0.25)";
    for (let y = 0; y < h; y += 2) c.fillRect(0, y, w, 1);
  });

/** VCR display "12:00" (green). */
export const vcrTex = () =>
  canvasTex(
    "vcr1200",
    128,
    40,
    (c, w, h) => {
      c.fillStyle = "#050806";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#4dff7a";
      c.font = `bold 30px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("12:00", w / 2, h / 2 + 1);
    },
    false,
  );

/** Apartment number plaque "2B". */
export const aptNumberTex = () =>
  canvasTex(
    "aptNumber2B",
    128,
    96,
    (c, w, h) => {
      c.fillStyle = "#d8b45a";
      rr(c, 2, 2, w - 4, h - 4, 10);
      c.fill();
      c.strokeStyle = "#6a4d14";
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = "#2a1c08";
      c.font = `bold 62px ${SERIF}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("2B", w / 2, h / 2 + 3);
    },
    false,
  );

/** Fridge magnets / note: "BUY LEMONS!!" shopping list. */
export const lemonNoteTex = () =>
  canvasTex(
    "lemonNote",
    160,
    200,
    (c, w, h) => {
      c.fillStyle = "#fff59a";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(80,120,220,0.5)";
      c.lineWidth = 1.5;
      for (let y = 40; y < h; y += 26) {
        c.beginPath();
        c.moveTo(6, y);
        c.lineTo(w - 6, y);
        c.stroke();
      }
      c.fillStyle = "#1c2a7a";
      c.font = `bold 22px ${FONT}`;
      c.fillText("TO DO:", 12, 30);
      c.font = `20px ${FONT}`;
      c.fillText("- lemons", 12, 62);
      c.fillText("- MORE lemons", 12, 88);
      c.fillText("- bag", 12, 114);
      c.fillStyle = "#d62020";
      c.font = `bold 24px ${FONT}`;
      c.fillText("BE INVISIBLE", 8, 150);
      c.strokeStyle = "#d62020";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(w / 2, 144, w / 2 - 4, 20, 0, 0, 7);
      c.stroke();
    },
    false,
  );

/** Wall calendar "JAN 1995". */
export const calendar95Tex = () =>
  canvasTex(
    "calendar95",
    200,
    260,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1e90ff";
      c.fillRect(0, 0, w, h * 0.42);
      c.fillStyle = "#ffd21f";
      c.beginPath();
      c.arc(w * 0.7, h * 0.15, 22, 0, 7);
      c.fill();
      c.fillStyle = "#2ecc71";
      c.beginPath();
      c.moveTo(0, h * 0.42);
      c.quadraticCurveTo(w * 0.4, h * 0.2, w, h * 0.42);
      c.fill();
      c.fillStyle = "#c62828";
      c.font = `bold 30px ${FONT}`;
      c.textAlign = "center";
      c.fillText("JAN 1995", w / 2, h * 0.53);
      c.fillStyle = "#333";
      c.font = `14px ${FONT}`;
      for (let r = 0; r < 5; r++)
        for (let k = 0; k < 7; k++) {
          const n = r * 7 + k + 1;
          if (n > 31) continue;
          c.fillText(String(n), 18 + k * 27, h * 0.62 + r * 20);
        }
      c.strokeStyle = "#d62020";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(18 + 5 * 27, h * 0.62 + 20 - 5, 11, 0, 7);
      c.stroke();
    },
    false,
  );

// ================================================================ BANK
/** Checkerboard marble floor with veins. 1 tile = 1.2 m (2x2 squares of 0.6 m). */
export const marbleFloorTex = (a: string, b: string, key: string) =>
  canvasTex(key, 512, 512, (c, w, h) => {
    const s = w / 2;
    const rnd = mulberry32(key.length * 31 + 7);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const col = (i + j) % 2 ? b : a;
        c.fillStyle = col;
        c.fillRect(i * s, j * s, s, s);
        // soft clouds
        for (let k = 0; k < 14; k++) {
          const gx = i * s + rnd() * s;
          const gy = j * s + rnd() * s;
          const g = c.createRadialGradient(gx, gy, 0, gx, gy, 30 + rnd() * 60);
          const light = rnd() > 0.5;
          g.addColorStop(0, light ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.07)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = g;
          c.fillRect(i * s, j * s, s, s);
        }
        // veins
        c.save();
        c.beginPath();
        c.rect(i * s, j * s, s, s);
        c.clip();
        for (let v = 0; v < 4; v++) {
          let x = i * s + rnd() * s;
          let y = j * s;
          c.strokeStyle = (i + j) % 2 ? "rgba(255,255,255,0.35)" : "rgba(90,80,90,0.32)";
          c.lineWidth = 1 + rnd() * 2;
          c.beginPath();
          c.moveTo(x, y);
          while (y < (j + 1) * s) {
            x += (rnd() - 0.5) * 30;
            y += 10 + rnd() * 18;
            c.lineTo(x, y);
          }
          c.stroke();
        }
        c.restore();
        // polished highlight bevel
        c.fillStyle = "rgba(255,255,255,0.22)";
        c.fillRect(i * s + 3, j * s + 3, s - 6, 3);
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(i * s, j * s, s, 2);
        c.fillRect(i * s, j * s, 2, s);
      }
  });

/** Veined marble wall panel (tint). 1 tile = 1 m. */
export const marbleWallTex = () =>
  canvasTex("marbleWall", 256, 256, (c, w, h) => {
    c.fillStyle = "#f4efe6";
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(8080);
    for (let k = 0; k < 12; k++) {
      const gx = rnd() * w;
      const gy = rnd() * h;
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, 40 + rnd() * 60);
      g.addColorStop(0, "rgba(120,110,120,0.10)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    for (let v = 0; v < 5; v++) {
      let x = rnd() * w;
      let y = 0;
      c.strokeStyle = "rgba(110,100,115,0.35)";
      c.lineWidth = 1 + rnd() * 1.5;
      c.beginPath();
      c.moveTo(x, y);
      while (y < h) {
        x += (rnd() - 0.5) * 26;
        y += 12 + rnd() * 16;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = "rgba(60,50,60,0.35)";
    c.fillRect(0, 0, w, 2);
    c.fillRect(0, 0, 2, h);
  });

export type BankLookTex = { name: string; plaque: string; letter: string; accent: string };

/** Bank name plaque for inside the lobby (gold letters on coloured panel). */
export const bankPlaqueTex = (v: BankLookTex, key: string) =>
  canvasTex(
    key,
    1024,
    160,
    (c, w, h) => {
      c.fillStyle = v.plaque;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = v.letter;
      c.lineWidth = 6;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.lineWidth = 2;
      c.strokeRect(20, 20, w - 40, h - 40);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "rgba(0,0,0,0.35)";
      fitText(c, v.name, w / 2 + 3, h / 2 + 4, w - 90, 84, SERIF);
      c.fillStyle = v.letter;
      fitText(c, v.name, w / 2, h / 2 + 1, w - 90, 84, SERIF);
    },
    false,
  );

/** Brass teller placard: "TELLER n" / "CLOSED". */
export const tellerSignTex = (label: string, accent: string) =>
  canvasTex(
    `tellerSign_${label}_${accent}`,
    256,
    80,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#fbe39a");
      g.addColorStop(0.5, "#d4a23c");
      g.addColorStop(1, "#9c6e1c");
      c.fillStyle = g;
      rr(c, 2, 2, w - 4, h - 4, 10);
      c.fill();
      c.fillStyle = accent;
      rr(c, 10, 10, w - 20, h - 20, 6);
      c.fill();
      c.fillStyle = "#fff6dc";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, label, w / 2, h / 2 + 2, w - 40, 40, SERIF);
    },
    false,
  );

/** 1995 bank posters: 0 FREE CHECKING, 1 RATES board, 2 "WE ♥ PITTSBURGH" / home loans. */
export const bankPosterTex = (idx: number, accent: string, key: string) =>
  canvasTex(
    key,
    320,
    420,
    (c, w, h) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (idx === 0) {
        c.fillStyle = "#fffaf0";
        c.fillRect(0, 0, w, h);
        c.fillStyle = accent;
        c.fillRect(0, 0, w, h * 0.3);
        c.fillStyle = "#ffe14d";
        fitText(c, "FREE", w / 2, h * 0.1, w * 0.9, 56);
        c.fillStyle = "#fff";
        fitText(c, "CHECKING!", w / 2, h * 0.21, w * 0.9, 54);
        // piggy bank
        c.fillStyle = "#ff8fb1";
        c.beginPath();
        c.ellipse(w / 2, h * 0.55, 90, 64, 0, 0, 7);
        c.fill();
        c.beginPath();
        c.arc(w / 2 + 84, h * 0.53, 26, 0, 7);
        c.fill();
        c.fillRect(w / 2 - 60, h * 0.62, 22, 44);
        c.fillRect(w / 2 + 34, h * 0.62, 22, 44);
        c.fillStyle = "#c2185b";
        c.fillRect(w / 2 - 20, h * 0.43, 40, 8);
        c.beginPath();
        c.arc(w / 2 + 40, h * 0.5, 6, 0, 7);
        c.fill();
        c.fillStyle = "#ffd21f";
        c.beginPath();
        c.arc(w / 2, h * 0.37, 22, 0, 7);
        c.fill();
        c.fillStyle = "#9c6e1c";
        c.font = `bold 26px ${FONT}`;
        c.fillText("$", w / 2, h * 0.375);
        c.fillStyle = "#222";
        fitText(c, "No minimum balance*", w / 2, h * 0.84, w * 0.88, 24, FONT, "");
        c.font = `13px ${FONT}`;
        c.fillText("*Ask a teller today", w / 2, h * 0.92);
      } else if (idx === 1) {
        c.fillStyle = "#14261c";
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "#d4a23c";
        c.lineWidth = 8;
        c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = "#fbe39a";
        fitText(c, "TODAY'S RATES", w / 2, h * 0.11, w * 0.84, 36, SERIF);
        const rows = [
          ["SAVINGS", "3.10%"],
          ["6 MO CD", "5.25%"],
          ["1 YR CD", "5.85%"],
          ["IRA", "6.10%"],
          ["30 YR", "7.95%"],
        ];
        rows.forEach(([a, b], i) => {
          const y = h * (0.26 + i * 0.13);
          c.fillStyle = "#ffffff";
          c.textAlign = "left";
          c.font = `bold 26px ${FONT}`;
          c.fillText(a, 30, y);
          c.textAlign = "right";
          c.fillStyle = "#7dffa0";
          c.fillText(b, w - 30, y);
        });
        c.textAlign = "center";
      } else {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#7fd3ff");
        g.addColorStop(1, "#fff6d0");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // little house
        c.fillStyle = "#e85d4a";
        c.beginPath();
        c.moveTo(w * 0.25, h * 0.45);
        c.lineTo(w * 0.5, h * 0.25);
        c.lineTo(w * 0.75, h * 0.45);
        c.fill();
        c.fillStyle = "#fff";
        c.fillRect(w * 0.3, h * 0.45, w * 0.4, h * 0.22);
        c.fillStyle = accent;
        c.fillRect(w * 0.45, h * 0.53, w * 0.1, h * 0.14);
        c.fillStyle = "#4caf50";
        c.fillRect(0, h * 0.67, w, h * 0.05);
        c.fillStyle = accent;
        fitText(c, "HOME LOANS", w / 2, h * 0.8, w * 0.88, 44);
        c.fillStyle = "#333";
        fitText(c, "Your dream starts here", w / 2, h * 0.89, w * 0.88, 22, FONT, "");
      }
    },
    false,
  );

/** Big lobby clock face (Roman numerals, brass rim). */
export const bankClockTex = (rim: string, key: string) =>
  canvasTex(
    key,
    512,
    512,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const g = c.createRadialGradient(cx - 60, cy - 60, 10, cx, cy, w / 2);
      g.addColorStop(0, "#fff4c4");
      g.addColorStop(0.7, rim);
      g.addColorStop(1, "#6a4a10");
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, w / 2, 0, 7);
      c.fill();
      c.fillStyle = "#fffdf4";
      c.beginPath();
      c.arc(cx, cy, w * 0.42, 0, 7);
      c.fill();
      c.strokeStyle = "#2a2025";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, w * 0.39, 0, 7);
      c.stroke();
      const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      c.fillStyle = "#2a2025";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold 40px ${SERIF}`;
      for (let n = 0; n < 12; n++) {
        const a = (n / 12) * Math.PI * 2;
        c.save();
        c.translate(cx + Math.sin(a) * w * 0.31, cy - Math.cos(a) * w * 0.31);
        c.rotate(a);
        c.fillText(roman[n], 0, 0);
        c.restore();
      }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        c.save();
        c.translate(cx + Math.sin(a) * w * 0.4, cy - Math.cos(a) * w * 0.4);
        c.rotate(a);
        c.fillRect(-1.5, -6, 3, 12);
        c.restore();
      }
      c.font = `bold 18px ${SERIF}`;
      c.fillText("EST. 1902", cx, cy + w * 0.16);
    },
    false,
  );

/** Deposit slip pad / pen holder top. */
export const slipTex = (accent: string) =>
  canvasTex(
    `slip_${accent}`,
    256,
    128,
    (c, w, h) => {
      c.fillStyle = "#f6f1df";
      c.fillRect(0, 0, w, h);
      c.fillStyle = accent;
      c.fillRect(0, 0, w, 20);
      c.fillStyle = "#fff";
      c.font = `bold 13px ${FONT}`;
      c.fillText("DEPOSIT TICKET", 8, 15);
      c.strokeStyle = "rgba(40,60,90,0.5)";
      for (let y = 40; y < h; y += 18) {
        c.beginPath();
        c.moveTo(10, y);
        c.lineTo(w - 10, y);
        c.stroke();
      }
    },
    false,
  );

/** Teller-side little sign "PLEASE WAIT HERE / NEXT TELLER". */
export const waitSignTex = (accent: string) =>
  canvasTex(
    `waitSign_${accent}`,
    256,
    160,
    (c, w, h) => {
      c.fillStyle = accent;
      rr(c, 0, 0, w, h, 14);
      c.fill();
      c.fillStyle = "#fff6dc";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, "PLEASE WAIT", w / 2, h * 0.36, w - 30, 38);
      fitText(c, "FOR NEXT TELLER", w / 2, h * 0.66, w - 30, 26);
    },
    false,
  );

/** Daylight street seen through the bank's front glass (flat painted backdrop). */
export const bankOutsideTex = (variant: "bank1" | "bank2") =>
  canvasTex(
    `bankOutside_${variant}`,
    1024,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h * 0.6);
      g.addColorStop(0, "#5fb8ff");
      g.addColorStop(1, "#cdeeff");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const rnd = mulberry32(variant === "bank1" ? 33 : 77);
      // buildings across the street
      let x = -20;
      const cols = variant === "bank1" ? ["#c8664a", "#e9c27a", "#9a5848", "#d9a184", "#7d9ab0"] : ["#b8b0d8", "#e7a77b", "#8fb38a", "#d47a6a", "#e9d39a"];
      while (x < w) {
        const bw = 110 + rnd() * 120;
        const bh = h * (0.45 + rnd() * 0.35);
        const col = cols[Math.floor(rnd() * cols.length)];
        c.fillStyle = col;
        c.fillRect(x, h * 0.78 - bh, bw, bh);
        c.fillStyle = "rgba(0,0,0,0.12)";
        c.fillRect(x, h * 0.78 - bh, bw, 10);
        // windows
        for (let wy = h * 0.78 - bh + 22; wy < h * 0.66; wy += 42)
          for (let wx = x + 12; wx < x + bw - 24; wx += 30) {
            c.fillStyle = rnd() > 0.7 ? "#fff3c4" : "#3d5a7a";
            c.fillRect(wx, wy, 16, 24);
          }
        // shop awning
        c.fillStyle = ["#e53935", "#1e88e5", "#43a047", "#fb8c00"][Math.floor(rnd() * 4)];
        c.fillRect(x + 8, h * 0.68, bw - 16, 18);
        x += bw + 6;
      }
      // sidewalk + road
      c.fillStyle = "#d9d4cc";
      c.fillRect(0, h * 0.78, w, h * 0.06);
      c.fillStyle = "#6e6f78";
      c.fillRect(0, h * 0.84, w, h * 0.16);
      c.fillStyle = "#ffe14d";
      for (let k = 0; k < w; k += 90) c.fillRect(k, h * 0.92, 50, 5);
      // a couple of parked cars
      for (let k = 0; k < 3; k++) {
        const cx = 120 + k * 330 + rnd() * 60;
        c.fillStyle = ["#d62828", "#2a9d8f", "#f4a261"][k];
        rr(c, cx, h * 0.8, 170, 46, 12);
        c.fill();
        rr(c, cx + 30, h * 0.76, 100, 34, 10);
        c.fill();
        c.fillStyle = "#cfe6ff";
        c.fillRect(cx + 40, h * 0.77, 80, 18);
        c.fillStyle = "#1a1a1a";
        c.beginPath();
        c.arc(cx + 36, h * 0.89, 16, 0, 7);
        c.arc(cx + 134, h * 0.89, 16, 0, 7);
        c.fill();
      }
    },
    false,
  );

// ================================================================ STREET
/** Limestone ashlar blocks (tint). 1 tile = 2 m x 1 m (4 x 2 blocks). */
export const ashlarTex = () =>
  canvasTex("ashlar", 512, 256, (c, w, h) => {
    c.fillStyle = "#cfc6b4";
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(3131);
    const rows = 2;
    const bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? w / 8 : 0;
      for (let k = -1; k < 5; k++) {
        const x = k * (w / 4) + off;
        const v = 236 + rnd() * 18;
        c.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
        c.fillRect(x + 3, r * bh + 3, w / 4 - 6, bh - 6);
        c.fillStyle = "rgba(255,255,255,0.35)";
        c.fillRect(x + 3, r * bh + 3, w / 4 - 6, 3);
        c.fillStyle = "rgba(0,0,0,0.12)";
        c.fillRect(x + 3, r * bh + bh - 6, w / 4 - 6, 3);
      }
    }
    noise(c, w, h, 2500, 3132, 0.1);
  });

/** Carved name in the stone frieze: dark engraved letters with a light lower lip. */
export const friezeTex = (name: string, stone: string, key: string) =>
  canvasTex(
    key,
    1024,
    128,
    (c, w, h) => {
      c.fillStyle = stone;
      c.fillRect(0, 0, w, h);
      noise(c, w, h, 2000, 99, 0.08);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "rgba(255,255,255,0.65)";
      fitText(c, name, w / 2 + 2, h / 2 + 4, w - 60, 86, SERIF);
      c.fillStyle = "#3b3226";
      fitText(c, name, w / 2, h / 2 + 1, w - 60, 86, SERIF);
    },
    false,
  );

/** Gold-leaf door transom lettering + hours ("OPEN 9-3"). */
export const doorHoursTex = (accent: string) =>
  canvasTex(
    `doorHours_${accent}`,
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#e9c25a";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold 30px ${SERIF}`;
      c.fillText("BANKING HOURS", w / 2, 50);
      c.font = `24px ${SERIF}`;
      c.fillText("MON-FRI  9-3", w / 2, 96);
      c.fillText("SAT  9-12", w / 2, 132);
      c.fillStyle = accent;
      rr(c, 40, 170, w - 80, 56, 10);
      c.fill();
      c.fillStyle = "#ffffff";
      c.font = `bold 34px ${FONT}`;
      c.fillText("OPEN", w / 2, 199);
    },
    false,
  );

/** Shop sign board text. */
export const shopSignTex = (text: string, bg: string, fg: string) =>
  canvasTex(
    `shopSign_${text}_${bg}`,
    512,
    96,
    (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.fillRect(0, 0, w, 6);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, text, w / 2, h / 2 + 3, w - 30, 62);
    },
    false,
  );

/** Shop window: display goods silhouettes + reflection streaks. */
export const shopWindowTex = (seed: number) =>
  canvasTex(
    `shopWindow${seed}`,
    256,
    192,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#2e4258");
      g.addColorStop(1, "#5b6f86");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed);
      const cols = ["#ff6b6b", "#ffd93d", "#6bcB77", "#4d96ff", "#f2f2f2", "#ff9f45"];
      for (let i = 0; i < 9; i++) {
        c.fillStyle = cols[Math.floor(rnd() * cols.length)];
        const bw = 18 + rnd() * 30;
        const bh = 20 + rnd() * 60;
        c.fillRect(10 + rnd() * (w - 40), h - bh - 10, bw, bh);
      }
      c.fillStyle = "rgba(255,255,255,0.35)";
      c.beginPath();
      c.moveTo(w * 0.15, 0);
      c.lineTo(w * 0.35, 0);
      c.lineTo(w * 0.1, h);
      c.lineTo(-w * 0.1, h);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.beginPath();
      c.moveTo(w * 0.55, 0);
      c.lineTo(w * 0.62, 0);
      c.lineTo(w * 0.42, h);
      c.lineTo(w * 0.35, h);
      c.fill();
    },
    false,
  );

/** Upper-floor sash window: sky reflection + blind. */
export const upperWindowTex = (seed: number) =>
  canvasTex(
    `upperWindow${seed}`,
    128,
    192,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#bfe6ff");
      g.addColorStop(0.5, "#5d88b0");
      g.addColorStop(1, "#30475f");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed);
      const blind = rnd() * 0.5;
      c.fillStyle = rnd() > 0.5 ? "#f4e7c8" : "#e8d2a8";
      c.fillRect(0, 0, w, h * blind);
      c.fillStyle = "rgba(0,0,0,0.15)";
      for (let y = 4; y < h * blind; y += 8) c.fillRect(0, y, w, 1);
      c.fillStyle = "#f6f2ea";
      c.fillRect(0, h / 2 - 4, w, 8);
      c.fillRect(w / 2 - 3, 0, 6, h);
      c.fillStyle = "rgba(255,255,255,0.3)";
      c.beginPath();
      c.moveTo(w * 0.1, h);
      c.lineTo(w * 0.5, 0);
      c.lineTo(w * 0.7, 0);
      c.lineTo(w * 0.3, h);
      c.fill();
    },
    false,
  );

/** Newspaper box front: "DAILY NEWS 35¢" with a headline window. */
export const newsBoxTex = () =>
  canvasTex(
    "newsBoxFront",
    256,
    320,
    (c, w, h) => {
      c.fillStyle = "#1e5aa8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, "DAILY NEWS", w / 2, 30, w - 20, 36, SERIF);
      c.fillStyle = "#cfe3f5";
      c.fillRect(20, 60, w - 40, 150);
      c.fillStyle = "#f4f1e8";
      c.fillRect(30, 70, w - 60, 130);
      c.fillStyle = "#111";
      fitText(c, "STEELERS WIN!", w / 2, 92, w - 80, 26, SERIF);
      c.fillStyle = "#777";
      for (let i = 0; i < 5; i++) c.fillRect(40, 116 + i * 14, w - 80, 6);
      c.fillStyle = "rgba(255,255,255,0.45)";
      c.beginPath();
      c.moveTo(40, 60);
      c.lineTo(90, 60);
      c.lineTo(50, 210);
      c.lineTo(20, 210);
      c.fill();
      c.fillStyle = "#ffe14d";
      fitText(c, "35¢", w / 2, 250, w - 40, 44);
    },
    false,
  );

/** River water: blue with light ripple dashes (tile = 8 m). */
export const riverTex = () =>
  canvasTex("riverA", 256, 256, (c, w, h) => {
    c.fillStyle = "#3f8fd0";
    c.fillRect(0, 0, w, h);
    const rnd = mulberry32(2020);
    for (let i = 0; i < 160; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const l = 8 + rnd() * 26;
      c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.45)" : "rgba(20,60,120,0.35)";
      c.fillRect(x, y, l, 2);
    }
  });

/** Hillside: grass with tiny houses + tree dots (tile). */
export const hillTex = (base: string, key: string, houses: boolean) =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const col = new THREE.Color(base);
    const rnd = mulberry32(key.length * 13 + 5);
    for (let i = 0; i < 220; i++) {
      const k = 0.7 + rnd() * 0.35;
      c.fillStyle = `rgb(${col.r * 255 * k},${col.g * 255 * k},${col.b * 255 * k})`;
      c.beginPath();
      c.arc(rnd() * w, rnd() * h, 4 + rnd() * 9, 0, 7);
      c.fill();
    }
    if (houses) {
      const hc = ["#f4efe6", "#e8b07a", "#d46a5a", "#f2d27a", "#9ab8d8"];
      for (let i = 0; i < 26; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        c.fillStyle = hc[Math.floor(rnd() * hc.length)];
        c.fillRect(x, y, 9, 7);
        c.fillStyle = "#7a3a30";
        c.beginPath();
        c.moveTo(x - 1, y);
        c.lineTo(x + 4.5, y - 4);
        c.lineTo(x + 10, y);
        c.fill();
      }
    }
  });

/** Distant downtown skyline windows (tint). */
export const towerTex = () =>
  canvasTex("towerA", 128, 256, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#9fb4cc";
    for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) c.fillRect(x, y, 7, 8);
  });
