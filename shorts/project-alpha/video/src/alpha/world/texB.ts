// World B Canvas2D textures (Study, PressRoom, Stage). Built on the shared `canvasTex` cache.
import * as THREE from "three";
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const SANS = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';
const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';
const INK = "#241726";

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, a: number, light = false) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    c.fillStyle = `rgba(${v},${v},${v},${a * r()})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
  }
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, pts = 5, inner = 0.45) {
  c.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function fitText(c: CanvasRenderingContext2D, text: string, maxW: number, size: number, font: string, weight = "bold") {
  let s = size;
  c.font = `${weight} ${s}px ${font}`;
  while (c.measureText(text).width > maxW && s > 8) {
    s -= 2;
    c.font = `${weight} ${s}px ${font}`;
  }
  return s;
}

// ------------------------------------------------------------------ study
/** Deep red damask wallpaper. 1 tile = 0.6 m. */
export const damaskTex = () =>
  canvasTex("b2_damask", 256, 256, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const motif = (x: number, y: number, s: number) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = "rgba(90,10,20,0.32)";
      // ogee medallion
      c.beginPath();
      c.moveTo(0, -60);
      c.bezierCurveTo(34, -40, 40, -8, 0, 60);
      c.bezierCurveTo(-40, -8, -34, -40, 0, -60);
      c.fill();
      c.fillStyle = "rgba(255,210,150,0.16)";
      c.beginPath();
      c.moveTo(0, -40);
      c.bezierCurveTo(20, -24, 22, 0, 0, 36);
      c.bezierCurveTo(-22, 0, -20, -24, 0, -40);
      c.fill();
      c.fillStyle = "rgba(90,10,20,0.3)";
      for (const sx of [-1, 1]) {
        c.beginPath();
        c.ellipse(sx * 30, 10, 9, 22, sx * 0.5, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    };
    motif(64, 64, 0.9);
    motif(192, 192, 0.9);
    motif(192, -64, 0.9);
    motif(64, 320, 0.9);
    motif(-64, 192, 0.9);
    motif(320, 64, 0.9);
    // fine vertical stripe
    c.fillStyle = "rgba(255,220,170,0.07)";
    for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 2, h);
    speckle(c, w, h, 500, 31, 0.05);
  });

/** Persian-style rug, deep red field, navy border, gold medallion. */
export const persianTex = () =>
  canvasTex(
    "b2_persian",
    512,
    340,
    (c, w, h) => {
      c.fillStyle = "#1f2a52";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e2b45a";
      c.fillRect(14, 14, w - 28, h - 28);
      c.fillStyle = "#1f2a52";
      c.fillRect(22, 22, w - 44, h - 44);
      // border pattern
      c.fillStyle = "#c9443a";
      for (let x = 30; x < w - 30; x += 22) {
        c.beginPath();
        c.arc(x + 8, 32, 6, 0, Math.PI * 2);
        c.arc(x + 8, h - 32, 6, 0, Math.PI * 2);
        c.fill();
      }
      for (let y = 46; y < h - 40; y += 22) {
        c.beginPath();
        c.arc(32, y + 6, 6, 0, Math.PI * 2);
        c.arc(w - 32, y + 6, 6, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#a3222a";
      c.fillRect(46, 46, w - 92, h - 92);
      // medallion
      c.save();
      c.translate(w / 2, h / 2);
      c.fillStyle = "#1f2a52";
      c.beginPath();
      c.moveTo(0, -110);
      c.lineTo(150, 0);
      c.lineTo(0, 110);
      c.lineTo(-150, 0);
      c.closePath();
      c.fill();
      c.fillStyle = "#e2b45a";
      c.beginPath();
      c.moveTo(0, -80);
      c.lineTo(108, 0);
      c.lineTo(0, 80);
      c.lineTo(-108, 0);
      c.closePath();
      c.fill();
      c.fillStyle = "#a3222a";
      c.beginPath();
      c.arc(0, 0, 42, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f1d9a0";
      star(c, 0, 0, 30, 8, 0.5);
      c.fill();
      c.restore();
      // corner spandrels
      c.fillStyle = "#e2b45a";
      for (const [x, y] of [
        [60, 60],
        [w - 60, 60],
        [60, h - 60],
        [w - 60, h - 60],
      ]) {
        c.beginPath();
        c.arc(x, y, 22, 0, Math.PI * 2);
        c.fill();
      }
      speckle(c, w, h, 1600, 77, 0.12);
    },
    false,
  );

export type PosterKind = "amazing" | "presto" | "sawn" | "escape";

/** Vintage lithograph magic posters (generic). 512x720. */
export const posterTex = (kind: PosterKind) =>
  canvasTex(
    `b2_poster_${kind}`,
    512,
    720,
    (c, w, h) => {
      const cream = "#f3e3bf";
      c.fillStyle = cream;
      c.fillRect(0, 0, w, h);
      const m = 22;
      const iw = w - m * 2;
      const ih = h - m * 2;
      c.save();
      c.beginPath();
      c.rect(m, m, iw, ih);
      c.clip();
      if (kind === "amazing") {
        // indigo night with a gold sunburst behind a giant top hat
        c.fillStyle = "#23205a";
        c.fillRect(m, m, iw, ih);
        c.save();
        c.translate(w / 2, h * 0.52);
        for (let i = 0; i < 24; i++) {
          c.rotate((Math.PI * 2) / 24);
          c.fillStyle = i % 2 ? "#3a2f7a" : "#e8a93a";
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(-40, -520);
          c.lineTo(40, -520);
          c.closePath();
          c.fill();
        }
        c.restore();
        c.fillStyle = "rgba(35,32,90,0.55)";
        c.beginPath();
        c.arc(w / 2, h * 0.52, 120, 0, Math.PI * 2);
        c.fill();
        // top hat
        c.fillStyle = "#16131f";
        c.fillRect(w / 2 - 70, h * 0.37, 140, 150);
        c.fillStyle = "#c22c3c";
        c.fillRect(w / 2 - 70, h * 0.37 + 112, 140, 22);
        c.fillStyle = "#16131f";
        c.beginPath();
        c.ellipse(w / 2, h * 0.37 + 152, 118, 22, 0, 0, Math.PI * 2);
        c.fill();
        // wand
        c.save();
        c.translate(w / 2 + 92, h * 0.4);
        c.rotate(0.6);
        c.fillStyle = "#16131f";
        c.fillRect(-7, -90, 14, 160);
        c.fillStyle = "#fff6e2";
        c.fillRect(-7, -90, 14, 26);
        c.restore();
        // sparkles
        c.fillStyle = "#fff2c4";
        const r = mulberry32(9);
        for (let i = 0; i < 14; i++) {
          star(c, m + r() * iw, h * 0.25 + r() * h * 0.55, 6 + r() * 10, 4, 0.3);
          c.fill();
        }
        c.textAlign = "center";
        c.fillStyle = "#f7d36a";
        c.strokeStyle = "#7a1d24";
        c.lineWidth = 8;
        fitText(c, "THE", iw, 60, SERIF);
        c.strokeText("THE", w / 2, 100);
        c.fillText("THE", w / 2, 100);
        fitText(c, "AMAZING", iw - 20, 110, SERIF);
        c.strokeText("AMAZING", w / 2, 200);
        c.fillText("AMAZING", w / 2, 200);
        c.fillStyle = "#c22c3c";
        c.fillRect(m, h - 150, iw, 92);
        c.fillStyle = "#fff1cf";
        fitText(c, "MASTER OF MYSTERY", iw - 40, 46, SERIF);
        c.fillText("MASTER OF MYSTERY", w / 2, h - 90);
      } else if (kind === "presto") {
        c.fillStyle = "#c8323c";
        c.fillRect(m, m, iw, ih);
        c.fillStyle = "#e85a4a";
        c.beginPath();
        c.arc(w / 2, h * 0.55, 190, 0, Math.PI * 2);
        c.fill();
        // rabbit out of hat
        const hx = w / 2;
        const hy = h * 0.64;
        c.fillStyle = "#fbf6ee";
        c.strokeStyle = INK;
        c.lineWidth = 6;
        for (const s of [-1, 1]) {
          c.beginPath();
          c.ellipse(hx + s * 26, hy - 190, 20, 62, s * 0.18, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = "#f4a3b4";
          c.beginPath();
          c.ellipse(hx + s * 26, hy - 186, 8, 42, s * 0.18, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#fbf6ee";
        }
        c.beginPath();
        c.ellipse(hx, hy - 96, 66, 60, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(hx - 22, hy - 104, 7, 0, Math.PI * 2);
        c.arc(hx + 22, hy - 104, 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#f4a3b4";
        c.beginPath();
        c.arc(hx, hy - 86, 8, 0, Math.PI * 2);
        c.fill();
        // hat
        c.fillStyle = "#16131f";
        c.beginPath();
        c.ellipse(hx, hy - 40, 100, 22, 0, 0, Math.PI * 2);
        c.fill();
        c.fillRect(hx - 80, hy - 40, 160, 150);
        c.fillStyle = "#f2c34a";
        c.fillRect(hx - 80, hy - 22, 160, 20);
        c.textAlign = "center";
        c.fillStyle = "#fff1cf";
        c.strokeStyle = "#3a1220";
        c.lineWidth = 10;
        fitText(c, "PRESTO!", iw - 30, 128, SERIF);
        c.strokeText("PRESTO!", w / 2, 150);
        c.fillText("PRESTO!", w / 2, 150);
        c.fillStyle = "#f2c34a";
        fitText(c, "NOW YOU SEE IT...", iw - 40, 40, SANS);
        c.fillText("NOW YOU SEE IT...", w / 2, h - 70);
      } else if (kind === "sawn") {
        c.fillStyle = "#f0a531";
        c.fillRect(m, m, iw, ih);
        for (let i = 0; i < 12; i++) {
          c.fillStyle = i % 2 ? "rgba(255,240,190,0.25)" : "rgba(200,80,40,0.15)";
          c.fillRect(m, m + i * 60, iw, 30);
        }
        // the box, cut in two
        const by = h * 0.55;
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.fillStyle = "#2b4fa0";
        c.fillRect(70, by - 50, 170, 100);
        c.strokeRect(70, by - 50, 170, 100);
        c.fillRect(272, by - 50, 170, 100);
        c.strokeRect(272, by - 50, 170, 100);
        c.fillStyle = "#f2c34a";
        star(c, 155, by, 28);
        c.fill();
        star(c, 357, by, 28);
        c.fill();
        // head + feet
        c.fillStyle = "#f2c9a0";
        c.beginPath();
        c.arc(48, by - 6, 30, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = "#5a2a16";
        c.beginPath();
        c.arc(42, by - 20, 26, Math.PI, Math.PI * 2);
        c.fill();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(56, by - 8, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#c22c3c";
        c.fillRect(442, by - 36, 40, 22);
        c.fillRect(442, by + 4, 40, 22);
        // saw
        c.fillStyle = "#c9ced6";
        c.beginPath();
        c.moveTo(250, by - 190);
        c.lineTo(266, by - 190);
        c.lineTo(262, by + 10);
        c.lineTo(254, by + 10);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = "#8a4a22";
        c.fillRect(232, by - 236, 52, 50);
        c.strokeRect(232, by - 236, 52, 50);
        c.textAlign = "center";
        c.fillStyle = "#7a1d24";
        fitText(c, "SAWN", iw, 120, SERIF);
        c.fillText("SAWN", w / 2, 150);
        fitText(c, "IN HALF!", iw, 90, SERIF);
        c.fillText("IN HALF!", w / 2, 240);
        c.fillStyle = "#23205a";
        fitText(c, "LIVE ON STAGE", iw - 60, 40, SANS);
        c.fillText("LIVE ON STAGE", w / 2, h - 70);
      } else {
        // escape
        c.fillStyle = "#1f5a4a";
        c.fillRect(m, m, iw, ih);
        c.fillStyle = "#2f7a62";
        c.beginPath();
        c.arc(w / 2, h * 0.55, 170, 0, Math.PI * 2);
        c.fill();
        // chains
        c.strokeStyle = "#d9dde2";
        c.lineWidth = 10;
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.ellipse(90 + i * 42, h * 0.48 + Math.sin(i * 0.8) * 40, 22, 12, i % 2 ? 0.4 : -0.4, 0, Math.PI * 2);
          c.stroke();
        }
        // padlock
        c.strokeStyle = "#c8cdd4";
        c.lineWidth = 16;
        c.beginPath();
        c.arc(w / 2, h * 0.56, 42, Math.PI, Math.PI * 2);
        c.stroke();
        c.fillStyle = "#e2b45a";
        c.fillRect(w / 2 - 62, h * 0.56, 124, 100);
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.strokeRect(w / 2 - 62, h * 0.56, 124, 100);
        c.fillStyle = INK;
        c.beginPath();
        c.arc(w / 2, h * 0.56 + 40, 12, 0, Math.PI * 2);
        c.fill();
        c.fillRect(w / 2 - 5, h * 0.56 + 40, 10, 32);
        c.textAlign = "center";
        c.fillStyle = "#f7d36a";
        c.strokeStyle = "#0f2a22";
        c.lineWidth = 8;
        fitText(c, "ESCAPE!", iw - 30, 120, SERIF);
        c.strokeText("ESCAPE!", w / 2, 150);
        c.fillText("ESCAPE!", w / 2, 150);
        c.fillStyle = "#fff1cf";
        fitText(c, "NO LOCK CAN HOLD HIM", iw - 50, 34, SANS);
        c.fillText("NO LOCK CAN HOLD HIM", w / 2, h - 70);
      }
      c.restore();
      // aged paper
      const g = c.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
      g.addColorStop(0, "rgba(120,80,30,0)");
      g.addColorStop(1, "rgba(120,80,30,0.32)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      speckle(c, w, h, 1400, kind.length * 13, 0.12);
    },
    false,
  );

/** Cork board. */
export const corkTex = () =>
  canvasTex("b2_cork", 256, 192, (c, w, h) => {
    c.fillStyle = "#c08a52";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(42);
    for (let i = 0; i < 2600; i++) {
      const v = r();
      c.fillStyle = v > 0.5 ? `rgba(120,70,30,${0.5 * r()})` : `rgba(240,200,140,${0.4 * r()})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
  });

/** Snapshot of one of the boys (light-blue backdrop, bean head, plum ink). */
export const boyPhotoTex = (who: "steve" | "mike") =>
  canvasTex(
    `b2_photo_${who}`,
    200,
    240,
    (c, w, h) => {
      c.fillStyle = "#fbf8f0";
      c.fillRect(0, 0, w, h);
      const px = 14;
      const pw = w - 28;
      const ph = h - 64;
      c.save();
      c.beginPath();
      c.rect(px, px, pw, ph);
      c.clip();
      const g = c.createLinearGradient(0, px, 0, px + ph);
      g.addColorStop(0, who === "steve" ? "#8ec9e8" : "#a6d6a0");
      g.addColorStop(1, who === "steve" ? "#cfe9f5" : "#e2f2c8");
      c.fillStyle = g;
      c.fillRect(px, px, pw, ph);
      const cx = w / 2;
      c.lineWidth = 4;
      c.strokeStyle = INK;
      // shoulders / shirt
      c.fillStyle = who === "steve" ? "#e2b53a" : "#4d74b8";
      c.beginPath();
      c.ellipse(cx, px + ph + 30, 76, 70, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      if (who === "steve") {
        c.fillStyle = "#6b3a1e";
        c.fillRect(cx - 30, px + ph - 40, 60, 10);
      }
      // head
      const skin = who === "steve" ? "#f6d2b2" : "#e7b98f";
      c.fillStyle = skin;
      c.beginPath();
      c.ellipse(cx, px + 92, 44, 54, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // hair
      if (who === "steve") {
        c.fillStyle = "#7a4a26";
        c.beginPath();
        c.moveTo(cx - 48, px + 96);
        c.bezierCurveTo(cx - 58, px + 20, cx + 50, px + 14, cx + 50, px + 92);
        c.bezierCurveTo(cx + 30, px + 52, cx - 10, px + 46, cx - 48, px + 96);
        c.fill();
        c.stroke();
      } else {
        c.fillStyle = "#2a1d1a";
        for (let i = 0; i < 11; i++) {
          const a = Math.PI * (1.05 + (i / 10) * 0.9);
          c.beginPath();
          c.arc(cx + Math.cos(a) * 42, px + 84 + Math.sin(a) * 50, 16, 0, Math.PI * 2);
          c.fill();
        }
        // big glasses
        c.strokeStyle = "#5a3a22";
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(cx - 18, px + 96, 16, 14, 0, 0, Math.PI * 2);
        c.ellipse(cx + 18, px + 96, 16, 14, 0, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = INK;
        c.lineWidth = 4;
      }
      // eyes + smirk
      c.fillStyle = INK;
      c.beginPath();
      c.arc(cx - 16, px + 98, 4.5, 0, Math.PI * 2);
      c.arc(cx + 16, px + 98, 4.5, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      if (who === "steve") {
        c.moveTo(cx - 16, px + 122);
        c.quadraticCurveTo(cx + 2, px + 132, cx + 18, px + 116);
      } else {
        c.moveTo(cx - 12, px + 124);
        c.lineTo(cx + 14, px + 124);
      }
      c.stroke();
      c.restore();
      // caption
      c.fillStyle = "#3a2a6a";
      c.font = `bold 26px ${SANS}`;
      c.textAlign = "center";
      c.fillText(who === "steve" ? "STEVE" : "MIKE", w / 2, h - 18);
      speckle(c, w, h, 300, who.length * 5, 0.06);
    },
    false,
  );

const LETTER_LINES = [
  "Dear Sirs,",
  "",
  "A few friendly tips for",
  "your psychic tests:",
  "",
  "HOW NOT TO GET FOOLED",
  "1. One object at a time.",
  "2. Mark every object.",
  "3. Watch their hands!",
  "4. Let a magician watch.",
  "",
  "Kind regards,",
];

/** Typed letter (front) and its see-through back (mirrored, faint). 256x320 for a 0.216 x 0.27 m sheet. */
export const letterTex = (back = false) =>
  canvasTex(
    back ? "b2_letter_back" : "b2_letter",
    256,
    320,
    (c, w, h) => {
      c.fillStyle = "#fffdf6";
      c.fillRect(0, 0, w, h);
      c.save();
      if (back) {
        c.translate(w, 0);
        c.scale(-1, 1);
        c.globalAlpha = 0.18;
      }
      c.fillStyle = "#1d1a2a";
      c.font = `13px ${MONO}`;
      LETTER_LINES.forEach((l, i) => {
        if (l.startsWith("HOW")) {
          c.font = `bold 15px ${MONO}`;
          c.fillText(l, 22, 34 + i * 20);
          c.fillRect(22, 37 + i * 20, c.measureText(l).width, 1.5);
          c.font = `13px ${MONO}`;
        } else c.fillText(l, 22, 34 + i * 20);
      });
      // signature scribble
      c.strokeStyle = "#2a3a8a";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(26, 292);
      for (let x = 0; x < 90; x += 6) c.lineTo(26 + x, 292 + Math.sin(x * 0.4) * 7 - x * 0.05);
      c.stroke();
      c.restore();
    },
    false,
  );

/** Tufted leather (diamond buttons). 1 tile = 0.25 m. Tint with the material colour. */
export const tuftTex = () =>
  canvasTex("b2_tuft", 128, 128, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const pts: [number, number][] = [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
      [w / 2, h / 2],
    ];
    for (const [x, y] of pts) {
      const g = c.createRadialGradient(x, y, 2, x, y, 44);
      g.addColorStop(0, "rgba(60,20,10,0.55)");
      g.addColorStop(0.35, "rgba(60,20,10,0.15)");
      g.addColorStop(1, "rgba(60,20,10,0)");
      c.fillStyle = g;
      c.fillRect(x - 50, y - 50, 100, 100);
    }
    c.strokeStyle = "rgba(60,20,10,0.35)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, h);
    c.moveTo(w, 0);
    c.lineTo(0, h);
    c.stroke();
    for (const [x, y] of pts) {
      c.fillStyle = "rgba(40,12,6,0.9)";
      c.beginPath();
      c.arc(x, y, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255,220,180,0.5)";
      c.beginPath();
      c.arc(x - 1, y - 1, 1.5, 0, Math.PI * 2);
      c.fill();
    }
    // sheen
    const s = c.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, "rgba(255,240,220,0.0)");
    s.addColorStop(0.5, "rgba(255,240,220,0.12)");
    s.addColorStop(1, "rgba(255,240,220,0.0)");
    c.fillStyle = s;
    c.fillRect(0, 0, w, h);
  });

/** Dark walnut wood grain (tint with colour). 1 tile = 1 m. */
export const walnutTex = (key = "b2_walnut") =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(key.length * 11);
    for (let i = 0; i < 46; i++) {
      const y0 = r() * h;
      c.strokeStyle = `rgba(70,35,15,${0.08 + r() * 0.18})`;
      c.lineWidth = 1 + r() * 3;
      c.beginPath();
      c.moveTo(0, y0);
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 4 + Math.sin(x * 0.11 + i * 2) * 1.5);
      c.stroke();
    }
    speckle(c, w, h, 500, 17, 0.06);
  });

/** Tall pane: night sky with a big moon and twinkles (window backdrop). */
export const nightWindowTex = () =>
  canvasTex(
    "b2_nightwin",
    256,
    384,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0b1440");
      g.addColorStop(0.7, "#24357a");
      g.addColorStop(1, "#3b4a8e");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const r = mulberry32(88);
      for (let i = 0; i < 70; i++) {
        c.fillStyle = `rgba(255,250,230,${0.4 + r() * 0.6})`;
        c.fillRect(r() * w, r() * h * 0.8, 1.5 + r() * 1.5, 1.5 + r() * 1.5);
      }
      const mg = c.createRadialGradient(w * 0.64, h * 0.26, 10, w * 0.64, h * 0.26, 110);
      mg.addColorStop(0, "rgba(255,248,220,0.6)");
      mg.addColorStop(1, "rgba(255,248,220,0)");
      c.fillStyle = mg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff6d8";
      c.beginPath();
      c.arc(w * 0.64, h * 0.26, 42, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(200,190,160,0.5)";
      c.beginPath();
      c.arc(w * 0.6, h * 0.24, 8, 0, Math.PI * 2);
      c.arc(w * 0.68, h * 0.3, 6, 0, Math.PI * 2);
      c.fill();
      // rooftops silhouette
      c.fillStyle = "#070a1e";
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, h * 0.84);
      c.lineTo(w * 0.2, h * 0.8);
      c.lineTo(w * 0.3, h * 0.86);
      c.lineTo(w * 0.45, h * 0.78);
      c.lineTo(w * 0.62, h * 0.84);
      c.lineTo(w * 0.8, h * 0.76);
      c.lineTo(w, h * 0.82);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = "#ffd27a";
      for (const [x, y] of [
        [0.48, 0.83],
        [0.83, 0.8],
        [0.22, 0.86],
      ])
        c.fillRect(w * x, h * y, 6, 8);
    },
    false,
  );

/** Crystal ball inner swirl (additive, transparent bg). */
export const swirlTex = () =>
  canvasTex(
    "b2_swirl",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      for (let k = 0; k < 3; k++) {
        c.strokeStyle = k === 1 ? "rgba(120,240,255,0.9)" : "rgba(220,140,255,0.85)";
        c.lineWidth = 10 - k * 2;
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = 18;
        c.beginPath();
        for (let t = 0; t < 1; t += 0.01) {
          const a = t * Math.PI * 3 + (k * Math.PI * 2) / 3;
          const r = 10 + t * 95;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.85;
          if (t === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 120);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.25, "rgba(200,160,255,0.35)");
      g.addColorStop(1, "rgba(120,80,255,0)");
      c.fillStyle = g;
      c.fillRect(-w / 2, -h / 2, w, h);
    },
    false,
  );

/** Little brass plate under the poster frame / desk items. */
export const playingCardsTex = () =>
  canvasTex(
    "b2_cards",
    128,
    176,
    (c, w, h) => {
      c.fillStyle = "#b3263a";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#fff3e0";
      c.lineWidth = 6;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.lineWidth = 2;
      for (let i = -h; i < w + h; i += 12) {
        c.beginPath();
        c.moveTo(i, 14);
        c.lineTo(i + h, h - 14);
        c.stroke();
      }
    },
    false,
  );

// ------------------------------------------------------------------ press room
/** "PRESS CONFERENCE" banner: cream with navy text and red stripes. 1024x200 for 2.9 x 0.56 m. */
export const bannerTex = () =>
  canvasTex(
    "b2_banner",
    1024,
    200,
    (c, w, h) => {
      c.fillStyle = "#fbf3dc";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c8323c";
      c.fillRect(0, 10, w, 14);
      c.fillRect(0, h - 24, w, 14);
      c.fillStyle = "#1f3c8a";
      c.fillRect(0, 0, w, 8);
      c.fillRect(0, h - 8, w, 8);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#1a2c6a";
      fitText(c, "PRESS CONFERENCE", w - 170, 108, SANS);
      c.fillText("PRESS CONFERENCE", w / 2, h / 2 + 4);
      c.fillStyle = "#c8323c";
      star(c, 48, h / 2, 26);
      c.fill();
      star(c, w - 48, h / 2, 26);
      c.fill();
      // grommets
      c.fillStyle = "#b9b2a0";
      for (const x of [14, w - 14]) {
        c.beginPath();
        c.arc(x, 16, 6, 0, Math.PI * 2);
        c.arc(x, h - 16, 6, 0, Math.PI * 2);
        c.fill();
      }
    },
    false,
  );

/** 80s hotel carpet: burgundy with teal + mustard diamonds. 1 tile = 0.8 m. */
export const carpetTex = () =>
  canvasTex("b2_carpet", 256, 256, (c, w, h) => {
    c.fillStyle = "#6e2434";
    c.fillRect(0, 0, w, h);
    const d = (x: number, y: number, s: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x, y - s);
      c.lineTo(x + s, y);
      c.lineTo(x, y + s);
      c.lineTo(x - s, y);
      c.closePath();
      c.fill();
    };
    for (const [x, y] of [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
      [w / 2, h / 2],
    ]) {
      d(x, y, 54, "#2d6a70");
      d(x, y, 38, "#6e2434");
      d(x, y, 20, "#d9a83a");
    }
    for (const [x, y] of [
      [w / 2, 0],
      [0, h / 2],
      [w, h / 2],
      [w / 2, h],
    ]) {
      d(x, y, 12, "#d9a83a");
    }
    speckle(c, w, h, 3000, 5, 0.18);
    speckle(c, w, h, 800, 6, 0.08, true);
  });

/** Drop-ceiling tiles grid (2x2 tiles per texture, 1 tile = 0.6 m -> repeat 1/1.2). */
export const ceilingTileTex = () =>
  canvasTex("b2_ceiltile", 256, 256, (c, w, h) => {
    c.fillStyle = "#efeadc";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 2200, 12, 0.14);
    c.fillStyle = "#c9c2b0";
    c.fillRect(0, 0, w, 5);
    c.fillRect(0, h / 2 - 2, w, 5);
    c.fillRect(0, 0, 5, h);
    c.fillRect(w / 2 - 2, 0, 5, h);
  });

/** Tent name card face: white card, bold name. */
export const nameCardTex = (name: string) =>
  canvasTex(
    `b2_name_${name}`,
    256,
    96,
    (c, w, h) => {
      c.fillStyle = "#fffdf4";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#1f3c8a";
      c.lineWidth = 4;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = "#16224f";
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, name, w - 40, 64, SANS);
      c.fillText(name, w / 2, h / 2 + 3);
    },
    false,
  );

/** Mic flag cube face (generic station label). */
export const micFlagTex = (label: string, bg: string, fg = "#ffffff") =>
  canvasTex(
    `b2_flag_${label}_${bg}`,
    128,
    96,
    (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      fitText(c, label, w - 16, 52, SANS);
      c.fillText(label, w / 2, h / 2 + 2);
    },
    false,
  );

/** Podium front plate: a gold star emblem on navy. */
export const podiumPlateTex = () =>
  canvasTex(
    "b2_podiumplate",
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#1a2c6a";
      c.beginPath();
      c.arc(w / 2, h / 2, 120, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#e8c15a";
      c.lineWidth = 10;
      c.beginPath();
      c.arc(w / 2, h / 2, 104, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#e8c15a";
      star(c, w / 2, h / 2, 70);
      c.fill();
    },
    false,
  );

/** Generic wall clock-free plaque / framed print for the hotel wall. */
export const hotelArtTex = (i: number) =>
  canvasTex(
    `b2_hotelart${i}`,
    192,
    144,
    (c, w, h) => {
      const sets = [
        ["#f2c27a", "#e07a4a", "#4a7aa0"],
        ["#bfe0d8", "#5a9a8a", "#e8b04a"],
      ][i % 2];
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, sets[0]);
      g.addColorStop(1, sets[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff3c8";
      c.beginPath();
      c.arc(w * 0.68, h * 0.38, 22, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = sets[2];
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, h * 0.7);
      c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.72);
      c.quadraticCurveTo(w * 0.8, h * 0.6, w, h * 0.68);
      c.lineTo(w, h);
      c.fill();
    },
    false,
  );

// ------------------------------------------------------------------ stage / shared fx
/** Soft cloudy haze (additive; transparent bg). */
export const hazeTex = () =>
  canvasTex(
    "b2_haze",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const r = mulberry32(303);
      for (let i = 0; i < 60; i++) {
        const x = w * (0.15 + r() * 0.7);
        const y = h * (0.15 + r() * 0.7);
        const rr = 20 + r() * 60;
        const g = c.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(255,255,255,${0.08 + r() * 0.1})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      // fade the square edges
      c.globalCompositeOperation = "destination-in";
      const e = c.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.5);
      e.addColorStop(0, "rgba(255,255,255,1)");
      e.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = e;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
    },
    false,
  );

/** Velvet: vertical soft streaks for curtains (tint with colour). 1 tile = 1 m wide. */
export const velvetTex = () =>
  canvasTex("b2_velvet", 128, 256, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(64);
    for (let i = 0; i < 40; i++) {
      const x = r() * w;
      c.fillStyle = `rgba(60,0,10,${0.04 + r() * 0.08})`;
      c.fillRect(x, 0, 1 + r() * 4, h);
    }
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(40,0,10,0.18)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

/** Gold ornament strip for the proscenium (tint-free). 1 tile = 0.5 m. */
export const goldTrimTex = () =>
  canvasTex("b2_goldtrim", 128, 128, (c, w, h) => {
    c.fillStyle = "#d9a83a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#f6d77a";
    c.fillRect(0, 10, w, 6);
    c.fillRect(0, h - 16, w, 6);
    c.strokeStyle = "#8a5a1a";
    c.lineWidth = 4;
    for (let x = 0; x < w; x += 64) {
      c.beginPath();
      c.arc(x + 32, h / 2, 22, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x + 10, h / 2);
      c.quadraticCurveTo(x + 32, h / 2 - 34, x + 54, h / 2);
      c.stroke();
    }
    c.fillStyle = "#fff0b0";
    for (let x = 0; x < w; x += 64) {
      c.beginPath();
      c.arc(x + 32, h / 2, 6, 0, Math.PI * 2);
      c.fill();
    }
  });

/** Radial pool with a crisp edge (hard spotlight on the floor). */
export const hardPoolTex = () =>
  canvasTex(
    "b2_hardpool",
    256,
    256,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.72, "rgba(255,255,255,0.85)");
      g.addColorStop(0.86, "rgba(255,255,255,0.3)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Star-burst flare (4 long rays + core) for camera flashes. */
export const flareTex = () =>
  canvasTex(
    "b2_flare",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.12, "rgba(255,255,255,0.8)");
      g.addColorStop(0.35, "rgba(255,255,255,0.15)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
        const long = a === 0 || a === Math.PI / 2;
        c.save();
        c.translate(cx, cy);
        c.rotate(a);
        const lg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
        lg.addColorStop(0, "rgba(255,255,255,0)");
        lg.addColorStop(0.5, `rgba(255,255,255,${long ? 0.9 : 0.45})`);
        lg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = lg;
        c.fillRect(-w / 2, long ? -3 : -2, w, long ? 6 : 4);
        c.restore();
      }
    },
    false,
  );

/** Simple "EXIT" sign face. */
export const exitTex = () =>
  canvasTex(
    "b2_exit",
    128,
    64,
    (c, w, h) => {
      c.fillStyle = "#0a2a12";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#5dff8a";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold 40px ${SANS}`;
      c.fillText("EXIT", w / 2, h / 2 + 2);
    },
    false,
  );

/** Helper: THREE colour as linear floats * k (for instanced HDR colours). */
export const hdr = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k);
