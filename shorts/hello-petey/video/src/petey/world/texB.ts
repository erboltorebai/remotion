// World B procedural textures (Canvas2D -> CanvasTexture, cached through paint.canvasTex).
// Backstage (velvet, stage floor, road-case stencils, prayer cards, transmitter panel)
// and the TV studio (night skyline + window-phase mask, Memphis patterns, bottle label, signs).
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';
const COND = '"DejaVu Sans Condensed", "DejaVu Sans", sans-serif';

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, rgb: string, a: number) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${rgb},${a * r()})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
  }
}

// ================================================================== BACKSTAGE
/** Velvet nap: vertical streaks + soft crease bands (white-ish, tint with the material colour). U repeats across the folds. */
export const velvetTex = () =>
  canvasTex("bb_velvet", 256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    // one fold per tile: dark crease at the edges, lit ridge in the middle
    g.addColorStop(0, "#6e6e6e");
    g.addColorStop(0.18, "#c8c8c8");
    g.addColorStop(0.45, "#ffffff");
    g.addColorStop(0.62, "#e0e0e0");
    g.addColorStop(0.86, "#9a9a9a");
    g.addColorStop(1, "#6e6e6e");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const r = mulberry32(77);
    for (let i = 0; i < 520; i++) {
      const x = r() * w;
      const y = r() * h;
      c.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.05 + r() * 0.08})`;
      c.fillRect(x, y, 1 + r() * 1.5, 20 + r() * 90);
    }
    // dust at the hem
    const hem = c.createLinearGradient(0, h * 0.86, 0, h);
    hem.addColorStop(0, "rgba(120,100,80,0)");
    hem.addColorStop(1, "rgba(120,100,80,0.35)");
    c.fillStyle = hem;
    c.fillRect(0, h * 0.86, w, h * 0.14);
  });

/** Black-painted stage planks with scuffs, paint drips and coloured spike-tape marks. 1 tile = 2 m. */
export const stageFloorTex = () =>
  canvasTex("bb_stagefloor", 512, 512, (c, w, h) => {
    c.fillStyle = "#2a2420";
    c.fillRect(0, 0, w, h);
    const n = 9;
    const bw = w / n;
    const r = mulberry32(31);
    for (let i = 0; i < n; i++) {
      const v = 34 + Math.floor(r() * 12);
      c.fillStyle = `rgb(${v + 4},${v},${v - 4})`;
      c.fillRect(i * bw + 1, 0, bw - 2, h);
      // butt joints
      const j = r() * h;
      c.fillStyle = "rgba(0,0,0,0.6)";
      c.fillRect(i * bw, j, bw, 2);
      c.fillStyle = "rgba(0,0,0,0.55)";
      c.fillRect(i * bw, 0, 2, h);
      // nail heads
      for (let k = 0; k < 6; k++) {
        c.fillStyle = "rgba(150,140,130,0.4)";
        c.fillRect(i * bw + 5, ((k + r() * 0.2) * h) / 6, 2, 2);
        c.fillRect(i * bw + bw - 7, ((k + r() * 0.2) * h) / 6, 2, 2);
      }
    }
    // worn paths (lighter scuffs)
    for (let i = 0; i < 140; i++) {
      c.strokeStyle = `rgba(170,150,130,${0.04 + r() * 0.08})`;
      c.lineWidth = 1 + r() * 3;
      const x = r() * w;
      const y = r() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 18);
      c.stroke();
    }
    speckle(c, w, h, 1600, 5, "200,190,170", 0.12);
    // spike tape (glow / coloured tape marks)
    const tapes = ["#f2d23a", "#e2468e", "#3ac6d8", "#f2f2f2"];
    for (let i = 0; i < 7; i++) {
      const x = r() * w;
      const y = r() * h;
      c.save();
      c.translate(x, y);
      c.rotate((Math.floor(r() * 4) * Math.PI) / 2 + (r() - 0.5) * 0.1);
      c.fillStyle = tapes[i % tapes.length];
      c.globalAlpha = 0.85;
      c.fillRect(0, 0, 22, 5);
      c.fillRect(0, 0, 5, 22);
      c.restore();
    }
  });

/** Black plywood road-case face with an aluminium frame, corner caps and a white "CRUSADE AUDIO" stencil. */
export const roadCaseTex = (variant: 0 | 1 | 2) =>
  canvasTex(
    `bb_roadcase${variant}`,
    512,
    320,
    (c, w, h) => {
      c.fillStyle = "#1c1b1e";
      c.fillRect(0, 0, w, h);
      speckle(c, w, h, 2200, 41 + variant, "120,120,130", 0.18);
      // scuff marks
      const r = mulberry32(90 + variant);
      for (let i = 0; i < 40; i++) {
        c.strokeStyle = `rgba(200,200,210,${0.05 + r() * 0.1})`;
        c.lineWidth = 1 + r() * 2;
        c.beginPath();
        const x = r() * w;
        const y = r() * h;
        c.moveTo(x, y);
        c.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 12);
        c.stroke();
      }
      // stencil text
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((r() - 0.5) * 0.04);
      c.fillStyle = "rgba(240,236,224,0.92)";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold 66px ${COND}`;
      const lines = variant === 2 ? ["CRUSADE", "AUDIO"] : variant === 1 ? ["CRUSADE AUDIO"] : ["CRUSADE AUDIO"];
      if (variant === 1) c.font = `bold 52px ${COND}`;
      lines.forEach((l, i) => c.fillText(l, 0, (i - (lines.length - 1) / 2) * 70 - (variant === 2 ? 0 : 14)));
      c.font = `bold 26px ${COND}`;
      if (variant !== 2) c.fillText(variant === 0 ? "AMP RACK  #3   ·   FRAGILE" : "MIC / RF   ·   THIS SIDE UP", 0, 44);
      c.restore();
      // stencil bridges (paint gaps)
      c.fillStyle = "#1c1b1e";
      for (let i = 0; i < 30; i++) c.fillRect(r() * w, h * 0.3 + r() * h * 0.4, 3, 2 + r() * 6);
      // aluminium extrusion frame
      c.strokeStyle = "#a9adb2";
      c.lineWidth = 18;
      c.strokeRect(9, 9, w - 18, h - 18);
      c.strokeStyle = "#6c7075";
      c.lineWidth = 3;
      c.strokeRect(19, 19, w - 38, h - 38);
      // corner caps
      for (const [x, y] of [
        [0, 0],
        [w - 46, 0],
        [0, h - 46],
        [w - 46, h - 46],
      ]) {
        c.fillStyle = "#c8ccd0";
        c.fillRect(x, y, 46, 46);
        c.fillStyle = "#7b8085";
        c.beginPath();
        c.arc(x + 23, y + 23, 5, 0, 7);
        c.fill();
      }
    },
    false,
  );

/** Prayer/index card: white with a red header rule, blue lines, printed field labels and pen scribbles. */
export const prayerCardTex = (variant: number) =>
  canvasTex(
    `bb_card${variant}`,
    384,
    256,
    (c, w, h) => {
      const r = mulberry32(300 + variant * 17);
      c.fillStyle = variant % 3 === 2 ? "#fbf6e8" : "#fdfcf6";
      c.fillRect(0, 0, w, h);
      // printed header
      c.fillStyle = "#2f4f9a";
      c.font = `bold 22px ${SERIF}`;
      c.textBaseline = "middle";
      c.fillText("PRAYER CARD", 16, 22);
      c.font = `13px ${FONT}`;
      c.fillText("Miracle Crusade · 1986", w - 168, 22);
      c.fillStyle = "#d63a3a";
      c.fillRect(0, 40, w, 2.5);
      // blue rules
      c.fillStyle = "#86a8de";
      for (let i = 0; i < 6; i++) c.fillRect(0, 70 + i * 32, w, 1.6);
      // field labels
      c.fillStyle = "#2f4f9a";
      c.font = `11px ${FONT}`;
      ["NAME", "ADDRESS", "", "PRAYER NEED", "", "DOCTOR"].forEach((l, i) => {
        if (l) c.fillText(l, 6, 62 + i * 32);
      });
      // handwriting scribbles (blue / black ballpoint)
      const ink = variant % 2 === 0 ? "#1b2a6b" : "#1a1a22";
      c.strokeStyle = ink;
      c.lineCap = "round";
      c.lineJoin = "round";
      for (let i = 0; i < 6; i++) {
        if (r() < 0.12) continue;
        const y = 64 + i * 32;
        let x = (i === 0 || i === 3 || i === 5 ? 70 : 12) + r() * 10;
        const end = w - 20 - r() * 140;
        c.lineWidth = 1.6 + r() * 0.6;
        c.beginPath();
        c.moveTo(x, y);
        while (x < end) {
          // a "word": a run of loops
          const letters = 3 + Math.floor(r() * 6);
          for (let k = 0; k < letters && x < end; k++) {
            const lw = 6 + r() * 5;
            const up = r() < 0.25 ? 14 + r() * 6 : 6 + r() * 4;
            c.bezierCurveTo(x + lw * 0.2, y - up, x + lw * 0.9, y - up, x + lw * 0.6, y);
            c.bezierCurveTo(x + lw * 0.4, y + 3, x + lw * 0.9, y + 2, x + lw, y);
            x += lw;
          }
          x += 8 + r() * 6;
          c.moveTo(x, y);
        }
        c.stroke();
      }
      // a circled word / underline on some cards
      if (variant % 2 === 1) {
        c.strokeStyle = "#c22a2a";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(170, 160, 60, 14, -0.05, 0, 7);
        c.stroke();
      }
      // paper grain + soft edge shade
      speckle(c, w, h, 600, 9 + variant, "120,110,90", 0.08);
      const e = c.createLinearGradient(0, 0, 0, h);
      e.addColorStop(0, "rgba(0,0,0,0)");
      e.addColorStop(0.9, "rgba(0,0,0,0)");
      e.addColorStop(1, "rgba(80,60,30,0.15)");
      c.fillStyle = e;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Card stack side: thin white layers with faint lines. */
export const cardEdgeTex = () =>
  canvasTex("bb_cardedge", 64, 128, (c, w, h) => {
    c.fillStyle = "#f2eee2";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(12);
    for (let y = 0; y < h; y += 3 + Math.floor(r() * 2)) {
      c.fillStyle = `rgba(90,80,60,${0.15 + r() * 0.25})`;
      c.fillRect(0, y, w, 1);
    }
  });

/** Dark walnut wood grain (fine streaks). */
export const walnutTex = (key = "walnut", base = "#5b3a24") =>
  canvasTex(`bb_${key}`, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const r = mulberry32(key.length * 13 + 7);
    for (let i = 0; i < 90; i++) {
      const y0 = r() * h;
      c.strokeStyle = `rgba(${r() < 0.6 ? "20,10,4" : "170,110,60"},${0.12 + r() * 0.22})`;
      c.lineWidth = 0.6 + r() * 2.2;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * 0.02 + i) * 4 + Math.sin(x * 0.07 + i * 3) * 1.5;
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    // a couple of cathedral knots
    for (let k = 0; k < 2; k++) {
      const cx = r() * w;
      const cy = r() * h;
      for (let i = 1; i < 7; i++) {
        c.strokeStyle = `rgba(25,12,5,${0.25 - i * 0.025})`;
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(cx, cy, i * 9, i * 3, 0, 0, 7);
        c.stroke();
      }
    }
  });

/** Transmitter front panel: brushed black, labels, the "ON AIR" caption, frequency window bezel. 0.34 x 0.15 m. */
export const txPanelTex = () =>
  canvasTex(
    "bb_txpanel",
    680,
    300,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#2b2b30");
      g.addColorStop(1, "#151518");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // brushed lines
      const r = mulberry32(55);
      for (let y = 0; y < h; y += 2) {
        c.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`;
        c.fillRect(0, y, w, 1);
      }
      // chrome trim strip at the top
      const t = c.createLinearGradient(0, 0, 0, 18);
      t.addColorStop(0, "#f4f4f4");
      t.addColorStop(0.5, "#8d9096");
      t.addColorStop(1, "#d8dadd");
      c.fillStyle = t;
      c.fillRect(0, 0, w, 14);
      c.fillRect(0, h - 10, w, 10);
      // model plate
      c.fillStyle = "#e9e4d6";
      c.font = `bold 26px ${FONT}`;
      c.textBaseline = "middle";
      c.fillText("VOX-TX 40", 24, 40);
      c.font = `12px ${FONT}`;
      c.fillStyle = "#b9b3a4";
      c.fillText("FM WIRELESS · 40 MHz BAND", 26, 62);
      // meter window bezel (meter face is a separate mesh) at x 24..244, y 80..270
      c.fillStyle = "#08080a";
      c.fillRect(20, 80, 228, 186);
      c.strokeStyle = "#9da1a6";
      c.lineWidth = 4;
      c.strokeRect(20, 80, 228, 186);
      // frequency window bezel (LED digits are a separate glowing mesh) at x 280..470, y 30..100
      c.fillStyle = "#0b0605";
      c.fillRect(280, 28, 200, 74);
      c.strokeStyle = "#7d8085";
      c.lineWidth = 3;
      c.strokeRect(280, 28, 200, 74);
      c.fillStyle = "#b9b3a4";
      c.font = `bold 13px ${FONT}`;
      c.fillText("FREQ  MHz", 284, 116);
      // knob labels (knobs are 3D) at x 320 and 430, y 190
      c.textAlign = "center";
      c.font = `bold 15px ${FONT}`;
      c.fillStyle = "#e9e4d6";
      c.fillText("GAIN", 320, 262);
      c.fillText("TUNE", 430, 262);
      // knob scale ticks
      for (const kx of [320, 430]) {
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI * (0.75 + (i / 10) * 1.5);
          c.strokeStyle = "#cfc9b8";
          c.lineWidth = i % 5 === 0 ? 3 : 1.5;
          c.beginPath();
          c.moveTo(kx + Math.cos(a) * 44, 190 + Math.sin(a) * 44);
          c.lineTo(kx + Math.cos(a) * (i % 5 === 0 ? 54 : 50), 190 + Math.sin(a) * (i % 5 === 0 ? 54 : 50));
          c.stroke();
        }
      }
      // ON AIR lamp label (lamp is a 3D dome at x 590, y 110)
      c.fillStyle = "#1a0606";
      c.beginPath();
      c.arc(590, 110, 48, 0, 7);
      c.fill();
      c.strokeStyle = "#a0a3a8";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(590, 110, 48, 0, 7);
      c.stroke();
      c.fillStyle = "#ff5a48";
      c.font = `bold 30px ${COND}`;
      c.fillText("ON AIR", 590, 192);
      c.fillStyle = "#b9b3a4";
      c.font = `bold 13px ${FONT}`;
      c.fillText("TX", 590, 220);
      // toggle label + screws
      c.fillText("POWER", 590, 270);
      for (const [x, y] of [
        [10, 26],
        [w - 10, 26],
        [10, h - 22],
        [w - 10, h - 22],
      ]) {
        c.fillStyle = "#9da1a6";
        c.beginPath();
        c.arc(x, y, 5, 0, 7);
        c.fill();
        c.strokeStyle = "#333";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x - 4, y);
        c.lineTo(x + 4, y);
        c.stroke();
      }
    },
    false,
  );

/** VU meter face: warm cream, arc scale, red zone, "VU" caption. Drawn so the needle pivot sits at (0.5, -0.08) (below the face). */
export const vuFaceTex = () =>
  canvasTex(
    "bb_vuface",
    256,
    208,
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h * 0.9, 10, w / 2, h * 0.6, w * 0.7);
      g.addColorStop(0, "#fff7d8");
      g.addColorStop(1, "#e9d9a6");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const px = w / 2;
      const py = h * 1.08;
      const R = h * 0.82;
      const a0 = -Math.PI / 2 - 0.78;
      const a1 = -Math.PI / 2 + 0.78;
      const red = -Math.PI / 2 + 0.36;
      c.lineWidth = 3;
      c.strokeStyle = "#1a1612";
      c.beginPath();
      c.arc(px, py, R, a0, red);
      c.stroke();
      c.lineWidth = 7;
      c.strokeStyle = "#d42a20";
      c.beginPath();
      c.arc(px, py, R + 2, red, a1);
      c.stroke();
      const labels = ["20", "10", "7", "5", "3", "1", "0", "+1", "+2", "+3"];
      labels.forEach((l, i) => {
        const a = a0 + ((a1 - a0) * i) / (labels.length - 1);
        c.strokeStyle = a > red ? "#d42a20" : "#1a1612";
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(px + Math.cos(a) * R, py + Math.sin(a) * R);
        c.lineTo(px + Math.cos(a) * (R + 12), py + Math.sin(a) * (R + 12));
        c.stroke();
        c.fillStyle = a > red ? "#d42a20" : "#1a1612";
        c.font = `bold 15px ${FONT}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(l, px + Math.cos(a) * (R + 26), py + Math.sin(a) * (R + 26));
      });
      c.fillStyle = "#1a1612";
      c.font = `bold 34px ${SERIF}`;
      c.fillText("VU", px, h * 0.72);
      // glass reflection
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w * 0.45, 0);
      c.lineTo(w * 0.15, h);
      c.lineTo(0, h);
      c.fill();
    },
    false,
  );

/** 7-segment style LED digits (amber, black background). Brightness via the glow material. */
export const ledDigitsTex = (text: string) =>
  canvasTex(
    `bb_led_${text}`,
    320,
    112,
    (c, w, h) => {
      c.fillStyle = "#000000";
      c.fillRect(0, 0, w, h);
      const segs: Record<string, number[]> = {
        // a b c d e f g
        "0": [1, 1, 1, 1, 1, 1, 0],
        "1": [0, 1, 1, 0, 0, 0, 0],
        "2": [1, 1, 0, 1, 1, 0, 1],
        "3": [1, 1, 1, 1, 0, 0, 1],
        "4": [0, 1, 1, 0, 0, 1, 1],
        "5": [1, 0, 1, 1, 0, 1, 1],
        "6": [1, 0, 1, 1, 1, 1, 1],
        "7": [1, 1, 1, 0, 0, 0, 0],
        "8": [1, 1, 1, 1, 1, 1, 1],
        "9": [1, 1, 1, 1, 0, 1, 1],
      };
      const dw = 52;
      const dh = 80;
      const t = 9;
      let x = 22;
      const y = (h - dh) / 2;
      const draw = (on: number[], ox: number, alpha: number) => {
        c.fillStyle = `rgba(255,140,40,${alpha})`;
        const S = (i: number, rx: number, ry: number, rw: number, rh: number) => {
          if (on[i]) c.fillRect(ox + rx, y + ry, rw, rh);
        };
        S(0, t, 0, dw - 2 * t, t);
        S(1, dw - t, t, t, dh / 2 - t);
        S(2, dw - t, dh / 2, t, dh / 2 - t);
        S(3, t, dh - t, dw - 2 * t, t);
        S(4, 0, dh / 2, t, dh / 2 - t);
        S(5, 0, t, t, dh / 2 - t);
        S(6, t, dh / 2 - t / 2, dw - 2 * t, t);
      };
      for (const ch of text) {
        if (ch === ".") {
          c.fillStyle = "rgba(255,140,40,1)";
          c.fillRect(x - 6, y + dh - t, t, t);
          x += 10;
          continue;
        }
        draw([1, 1, 1, 1, 1, 1, 1], x, 0.08); // ghost segments
        draw(segs[ch] ?? [0, 0, 0, 0, 0, 0, 1], x, 1);
        x += dw + 12;
      }
    },
    false,
  );

/** Wire-mesh grille for the mic ball (white lines on dark grey, tile). */
export const grilleTex = () =>
  canvasTex("bb_grille", 128, 128, (c, w, h) => {
    c.fillStyle = "#3a3c40";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#e8eaee";
    c.lineWidth = 2.4;
    for (let i = -8; i < 16; i++) {
      c.beginPath();
      c.moveTo(i * 12, 0);
      c.lineTo(i * 12 + h, h);
      c.stroke();
      c.beginPath();
      c.moveTo(i * 12, 0);
      c.lineTo(i * 12 - h, h);
      c.stroke();
    }
  });

/** Flexible gooseneck ribs (repeat along U = along a TubeGeometry). */
export const ribTex = () =>
  canvasTex("bb_rib", 32, 32, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#bdbdbd");
    g.addColorStop(1, "#5a5a5a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

/** Stage glow seen through the curtain gap: hot magenta/gold haze with PAR-can blooms and beams. */
export const stageGlowTex = () =>
  canvasTex(
    "bb_stageglow",
    256,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#3a0a3a");
      g.addColorStop(0.25, "#c2187a");
      g.addColorStop(0.55, "#ff5fa0");
      g.addColorStop(0.75, "#ffc04a");
      g.addColorStop(1, "#ffe08a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // light beams (diagonal shafts)
      c.globalCompositeOperation = "lighter";
      const r = mulberry32(4);
      for (let i = 0; i < 7; i++) {
        const x = r() * w;
        c.fillStyle = `rgba(255,${200 + r() * 55},${180 + r() * 60},${0.08 + r() * 0.1})`;
        c.beginPath();
        c.moveTo(x - 6, 0);
        c.lineTo(x + 6, 0);
        c.lineTo(x + 40 + (r() - 0.5) * 120, h);
        c.lineTo(x - 40 + (r() - 0.5) * 120, h);
        c.fill();
      }
      // PAR cans near the top
      for (let i = 0; i < 5; i++) {
        const x = 20 + r() * (w - 40);
        const y = 30 + r() * 90;
        const rg = c.createRadialGradient(x, y, 0, x, y, 26);
        rg.addColorStop(0, "rgba(255,255,240,1)");
        rg.addColorStop(0.3, "rgba(255,200,230,0.6)");
        rg.addColorStop(1, "rgba(255,120,200,0)");
        c.fillStyle = rg;
        c.fillRect(x - 30, y - 30, 60, 60);
      }
      c.globalCompositeOperation = "source-over";
    },
    false,
  );

/** Soft vertical fan (bright at v=0 near the source, fading with distance and toward the edges). */
export const fanTex = () =>
  canvasTex(
    "bb_fan",
    128,
    256,
    (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / (h - 1); // 0 = source
        const along = Math.pow(1 - v, 1.4);
        const halfW = 0.12 + 0.88 * v;
        for (let x = 0; x < w; x++) {
          const u = (x / (w - 1)) * 2 - 1;
          const across = Math.exp(-Math.pow(u / halfW, 2) * 3.5);
          const a = along * across;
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

/** Soft vertical line of light (gaussian across U, flat along V, tapering at both ends). */
export const edgeGlowTex = () =>
  canvasTex(
    "bb_edgeglow",
    64,
    256,
    (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / (h - 1);
        const along = Math.min(1, v / 0.08) * Math.min(1, (1 - v) / 0.25);
        for (let x = 0; x < w; x++) {
          const u = (x / (w - 1)) * 2 - 1;
          const a = Math.exp(-u * u * 9) * along;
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

/** Canvas sandbag cloth (tint with material colour). */
export const canvasClothTex = () =>
  canvasTex("bb_canvas", 128, 128, (c, w, h) => {
    c.fillStyle = "#e6dcc4";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 3) {
      c.fillStyle = "rgba(120,100,70,0.12)";
      c.fillRect(i, 0, 1, h);
      c.fillRect(0, i, w, 1);
    }
    speckle(c, w, h, 300, 8, "80,60,40", 0.2);
    c.fillStyle = "rgba(60,40,20,0.5)";
    c.font = `bold 22px ${COND}`;
    c.textAlign = "center";
    c.fillText("25 LB", w / 2, h * 0.6);
  });

/** Hemp rope twist (repeat along V). */
export const ropeTex = () =>
  canvasTex("bb_rope", 32, 64, (c, w, h) => {
    c.fillStyle = "#c9a874";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(90,60,30,0.6)";
    c.lineWidth = 3;
    for (let y = -h; y < h * 2; y += 12) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y + 16);
      c.stroke();
    }
  });

// ================================================================== STUDIO (talk)
// The skyline is shared between the base painting and the lit-window mask so they line up.
type Bld = { x: number; w: number; top: number; kind: number; seed: number };
const SKY_W = 2048;
const SKY_H = 768;
const skyline = (() => {
  const r = mulberry32(1986);
  const out: Bld[] = [];
  // back row (tall, far) then front row (lower)
  let x = -20;
  while (x < SKY_W) {
    const w = 60 + r() * 120;
    out.push({ x, w, top: SKY_H * (0.18 + r() * 0.3), kind: Math.floor(r() * 4), seed: Math.floor(r() * 1e6) });
    x += w * (0.7 + r() * 0.4);
  }
  x = -40;
  while (x < SKY_W) {
    const w = 90 + r() * 140;
    out.push({ x, w, top: SKY_H * (0.45 + r() * 0.25), kind: 4 + Math.floor(r() * 2), seed: Math.floor(r() * 1e6) });
    x += w * (0.8 + r() * 0.35);
  }
  return out;
})();

const windowsOf = (b: Bld, front: boolean) => {
  const r = mulberry32(b.seed);
  const cols = Math.max(2, Math.floor(b.w / (front ? 20 : 16)));
  const rows = Math.floor((SKY_H * 0.92 - b.top) / (front ? 26 : 22));
  const out: { x: number; y: number; w: number; h: number; lit: boolean; phase: number }[] = [];
  const cw = b.w / cols;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const lit = r() < 0.42;
      const phase = r();
      out.push({ x: b.x + i * cw + cw * 0.25, y: b.top + 14 + j * (front ? 26 : 22), w: cw * 0.5, h: front ? 12 : 10, lit, phase });
    }
  return out;
};

/** Painted night skyline: deep blue sky to a warm magenta horizon, moon, stars, buildings with dim windows. */
export const skylineTex = () =>
  canvasTex(
    "bs_skyline",
    SKY_W,
    SKY_H,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0a0f33");
      g.addColorStop(0.45, "#232a6e");
      g.addColorStop(0.72, "#7a3a86");
      g.addColorStop(0.9, "#e0708a");
      g.addColorStop(1, "#ffb27a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const r = mulberry32(7);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`;
        const s = r() < 0.08 ? 3 : 1.6;
        c.fillRect(r() * w, r() * h * 0.5, s, s);
      }
      // moon
      const mx = w * 0.78;
      const my = h * 0.16;
      const mg = c.createRadialGradient(mx, my, 10, mx, my, 120);
      mg.addColorStop(0, "rgba(255,250,220,0.45)");
      mg.addColorStop(1, "rgba(255,250,220,0)");
      c.fillStyle = mg;
      c.fillRect(mx - 130, my - 130, 260, 260);
      c.fillStyle = "#fff6d8";
      c.beginPath();
      c.arc(mx, my, 46, 0, 7);
      c.fill();
      c.fillStyle = "rgba(200,190,160,0.5)";
      c.beginPath();
      c.arc(mx - 12, my + 8, 9, 0, 7);
      c.arc(mx + 14, my - 10, 6, 0, 7);
      c.fill();
      // buildings
      skyline.forEach((b, idx) => {
        const front = b.kind >= 4;
        c.fillStyle = front ? "#151436" : "#262659";
        c.fillRect(b.x, b.top, b.w, h - b.top);
        // rooftop shapes
        if (b.kind === 1) {
          c.beginPath();
          c.moveTo(b.x, b.top);
          c.lineTo(b.x + b.w / 2, b.top - 50);
          c.lineTo(b.x + b.w, b.top);
          c.fill();
        } else if (b.kind === 2) {
          c.fillRect(b.x + b.w * 0.45, b.top - 70, 4, 70); // antenna
          c.fillRect(b.x + b.w * 0.25, b.top - 18, b.w * 0.5, 18);
        } else if (b.kind === 3) {
          c.fillRect(b.x + b.w * 0.2, b.top - 26, b.w * 0.6, 26);
          c.fillRect(b.x + b.w * 0.35, b.top - 46, b.w * 0.3, 20);
        } else if (b.kind === 5) {
          // water tower
          c.fillRect(b.x + b.w * 0.3, b.top - 34, b.w * 0.26, 24);
          c.beginPath();
          c.moveTo(b.x + b.w * 0.28, b.top - 34);
          c.lineTo(b.x + b.w * 0.43, b.top - 50);
          c.lineTo(b.x + b.w * 0.58, b.top - 34);
          c.fill();
          c.fillRect(b.x + b.w * 0.32, b.top - 10, 3, 10);
          c.fillRect(b.x + b.w * 0.52, b.top - 10, 3, 10);
        }
        // edge highlight from the horizon glow
        c.fillStyle = front ? "rgba(255,140,160,0.12)" : "rgba(255,150,190,0.18)";
        c.fillRect(b.x + b.w - 4, b.top, 4, h - b.top);
        // dim (unlit) windows
        windowsOf(b, front).forEach((wd) => {
          c.fillStyle = front ? "rgba(70,70,120,0.55)" : "rgba(90,90,150,0.5)";
          c.fillRect(wd.x, wd.y, wd.w, wd.h);
        });
        void idx;
      });
      // haze at the horizon
      const hz = c.createLinearGradient(0, h * 0.78, 0, h);
      hz.addColorStop(0, "rgba(255,150,140,0)");
      hz.addColorStop(1, "rgba(255,170,130,0.45)");
      c.fillStyle = hz;
      c.fillRect(0, h * 0.78, w, h * 0.22);
    },
    false,
  );

/** Lit-window mask aligned with skylineTex: R = lit (window colour warmth), G = twinkle phase, B = 255 where a window exists. */
export const skylineMaskTex = () => {
  const t = canvasTex(
    "bs_skymask",
    SKY_W,
    SKY_H,
    (c, w, h) => {
      c.fillStyle = "#000000";
      c.fillRect(0, 0, w, h);
      skyline.forEach((b) => {
        const front = b.kind >= 4;
        windowsOf(b, front).forEach((wd) => {
          if (!wd.lit) return;
          const warm = Math.floor(80 + 175 * ((wd.phase * 7.13) % 1));
          c.fillStyle = `rgb(${warm},${Math.floor(wd.phase * 255)},255)`;
          c.fillRect(wd.x, wd.y, wd.w, wd.h);
        });
      });
      // aircraft-warning lamps on the antennas: B=128 marks a blinker
      skyline.forEach((b) => {
        if (b.kind !== 2) return;
        c.fillStyle = `rgb(255,${Math.floor((b.seed % 97) * 2.6)},128)`;
        c.fillRect(b.x + b.w * 0.45 - 4, b.top - 76, 12, 10);
      });
      void w;
      void h;
    },
    false,
  );
  return t;
};

/** Wood desk front: vertical teak slats with a brass inlay band. */
export const deskFrontTex = () =>
  canvasTex(
    "bs_deskfront",
    512,
    256,
    (c, w, h) => {
      const r = mulberry32(21);
      const n = 12;
      for (let i = 0; i < n; i++) {
        const v = r();
        c.fillStyle = `rgb(${150 + v * 30},${92 + v * 18},${50 + v * 10})`;
        c.fillRect((i * w) / n, 0, w / n, h);
        for (let k = 0; k < 10; k++) {
          c.strokeStyle = `rgba(60,30,10,${0.1 + r() * 0.2})`;
          c.lineWidth = 0.8 + r() * 1.5;
          const x = (i * w) / n + r() * (w / n);
          c.beginPath();
          c.moveTo(x, 0);
          c.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h);
          c.stroke();
        }
        c.fillStyle = "rgba(30,15,5,0.55)";
        c.fillRect(((i + 1) * w) / n - 2, 0, 3, h);
      }
      // brass inlay band
      const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.28);
      g.addColorStop(0, "#f8e3a0");
      g.addColorStop(0.5, "#c2913a");
      g.addColorStop(1, "#8a6320");
      c.fillStyle = g;
      c.fillRect(0, h * 0.2, w, h * 0.06);
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(0, h * 0.85, w, h * 0.15);
    },
    false,
  );

/** Herringbone parquet (studio floor). 1 tile = 1 m. */
export const parquetTex = () =>
  canvasTex("bs_parquet", 512, 512, (c, w, h) => {
    c.fillStyle = "#6a4024";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(64);
    const L = 64;
    const T = 16;
    for (let y = -L; y < h + L; y += T) {
      for (let x = -L; x < w + L; x += L * 2) {
        for (const dir of [0, 1]) {
          const v = r();
          c.save();
          c.translate(x + dir * L, y + (dir ? 0 : 0));
          c.rotate(dir ? -Math.PI / 4 : Math.PI / 4);
          c.fillStyle = `rgb(${120 + v * 50},${72 + v * 30},${38 + v * 18})`;
          c.fillRect(0, 0, L, T);
          c.strokeStyle = "rgba(30,15,5,0.6)";
          c.lineWidth = 1.5;
          c.strokeRect(0, 0, L, T);
          c.restore();
        }
      }
    }
    speckle(c, w, h, 800, 3, "255,230,200", 0.06);
  });

/** Dark blue studio carpet with a little gold diamond pattern. */
export const studioCarpetTex = () =>
  canvasTex("bs_carpet", 256, 256, (c, w, h) => {
    c.fillStyle = "#1f2a5e";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 3000, 17, "10,10,30", 0.35);
    speckle(c, w, h, 1500, 18, "120,140,220", 0.12);
    c.fillStyle = "rgba(230,180,80,0.55)";
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const cx = x * 64 + 32;
        const cy = y * 64 + 32;
        c.beginPath();
        c.moveTo(cx, cy - 8);
        c.lineTo(cx + 8, cy);
        c.lineTo(cx, cy + 8);
        c.lineTo(cx - 8, cy);
        c.fill();
      }
  });

/** Lightbox lettering: bright text on transparent black (use with glow material). */
export const lightboxTex = (key: string, text: string, color: string, w = 512, h = 160, font = `bold 96px ${COND}`) =>
  canvasTex(
    `bs_lb_${key}`,
    w,
    h,
    (c) => {
      c.fillStyle = "#000000";
      c.fillRect(0, 0, w, h);
      c.fillStyle = color;
      c.font = font;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.shadowColor = color;
      c.shadowBlur = 18;
      c.fillText(text, w / 2, h / 2 + 4);
      c.shadowBlur = 0;
      c.fillText(text, w / 2, h / 2 + 4);
    },
    false,
  );

// ================================================================== STUDIO (infomercial)
/** Memphis wall: pastel pink with squiggles, triangles, dots and confetti. */
export const memphisWallTex = () =>
  canvasTex("bs_memphis", 1024, 1024, (c, w, h) => {
    c.fillStyle = "#ffc6dc";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(80);
    const cols = ["#2ec4b6", "#7b5cd6", "#ffd23f", "#ff5c8a", "#1b1b2f", "#6fd6ff"];
    for (let i = 0; i < 70; i++) {
      const x = r() * w;
      const y = r() * h;
      const col = cols[Math.floor(r() * cols.length)];
      const k = Math.floor(r() * 5);
      c.save();
      c.translate(x, y);
      c.rotate(r() * Math.PI * 2);
      c.fillStyle = col;
      c.strokeStyle = col;
      c.lineCap = "round";
      if (k === 0) {
        // squiggle
        c.lineWidth = 7;
        c.beginPath();
        for (let t = 0; t <= 60; t += 4) c.lineTo(t, Math.sin(t * 0.25) * 8);
        c.stroke();
      } else if (k === 1) {
        c.beginPath();
        c.moveTo(0, -16);
        c.lineTo(15, 12);
        c.lineTo(-15, 12);
        c.closePath();
        c.fill();
      } else if (k === 2) {
        c.lineWidth = 5;
        c.beginPath();
        c.arc(0, 0, 13, 0, 7);
        c.stroke();
      } else if (k === 3) {
        c.fillRect(-18, -4, 36, 8);
      } else {
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-20, 0);
        c.lineTo(-10, -10);
        c.lineTo(0, 0);
        c.lineTo(10, -10);
        c.lineTo(20, 0);
        c.stroke();
      }
      c.restore();
    }
    // confetti dots
    for (let i = 0; i < 220; i++) {
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      c.globalAlpha = 0.6;
      c.beginPath();
      c.arc(r() * w, r() * h, 2 + r() * 2.5, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  });

/** Black/white grid with a pink zigzag band: the infomercial counter front. */
export const memphisFrontTex = () =>
  canvasTex(
    "bs_memfront",
    1024,
    320,
    (c, w, h) => {
      c.fillStyle = "#e9e0ff";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(27,27,47,0.55)";
      c.lineWidth = 2.5;
      for (let x = 0; x < w; x += 32) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y < h; y += 32) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      c.fillStyle = "#2ec4b6";
      c.fillRect(0, h * 0.62, w, h * 0.38);
      c.strokeStyle = "#ff5c8a";
      c.lineWidth = 26;
      c.lineJoin = "miter";
      c.beginPath();
      for (let x = -40; x <= w + 40; x += 80) c.lineTo(x, h * 0.62 + ((x / 80) % 2 === 0 ? -30 : 30));
      c.stroke();
      c.fillStyle = "#ffd23f";
      for (let x = 40; x < w; x += 160) {
        c.beginPath();
        c.arc(x, h * 0.86, 14, 0, 7);
        c.fill();
      }
      c.fillStyle = "#7b5cd6";
      c.fillRect(0, 0, w, 16);
    },
    false,
  );

/** Wrap-around bottle label: "MIRACLE SPRING WATER" (wraps the full 360° of the cylinder; the front is at u=0.25..0.75). */
export const bottleLabelTex = () =>
  canvasTex(
    "bs_label",
    1024,
    256,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1b5fc2");
      g.addColorStop(1, "#0f3a86");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // white wave band
      c.fillStyle = "#e9f6ff";
      c.beginPath();
      c.moveTo(0, h * 0.78);
      for (let x = 0; x <= w; x += 16) c.lineTo(x, h * 0.78 + Math.sin(x * 0.03) * 8);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fill();
      // gold rules
      c.fillStyle = "#ffd25a";
      c.fillRect(0, 8, w, 8);
      c.fillRect(0, h - 16, w, 8);
      // front panel centred at u=0.5
      const cx = w * 0.5;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#ffd25a";
      c.font = `italic bold 58px ${SERIF}`;
      c.fillText("MIRACLE", cx, h * 0.27);
      c.fillStyle = "#ffffff";
      c.font = `bold 44px ${COND}`;
      c.fillText("SPRING WATER", cx, h * 0.53);
      // water drop + sparkle icons
      for (const s of [-1, 1]) {
        const x = cx + s * 190;
        c.fillStyle = "#8fd8ff";
        c.beginPath();
        c.moveTo(x, h * 0.2);
        c.bezierCurveTo(x + 26, h * 0.45, x + 22, h * 0.62, x, h * 0.62);
        c.bezierCurveTo(x - 22, h * 0.62, x - 26, h * 0.45, x, h * 0.2);
        c.fill();
      }
      c.fillStyle = "#1b5fc2";
      c.font = `bold 20px ${FONT}`;
      c.fillText("100% BLESSED  ·  1 PINT", cx, h * 0.86);
      // back of the label: small print
      c.fillStyle = "rgba(255,255,255,0.7)";
      c.font = `14px ${FONT}`;
      for (let i = 0; i < 6; i++) {
        c.fillText("·  ·  ·  ·  ·  ·  ·", w * 0.06, h * (0.3 + i * 0.08));
        c.fillText("·  ·  ·  ·  ·  ·  ·", w * 0.94, h * (0.3 + i * 0.08));
      }
    },
    false,
  );

/** Marquee sign face: "CALL NOW!" in fat letters on red with a yellow outline. */
export const callNowTex = () =>
  canvasTex(
    "bs_callnow",
    640,
    256,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#ff3d6e");
      g.addColorStop(1, "#c8124a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `italic bold 120px ${COND}`;
      c.lineJoin = "round";
      c.strokeStyle = "#1b1b2f";
      c.lineWidth = 22;
      c.strokeText("CALL NOW!", w / 2, h * 0.47);
      c.strokeStyle = "#ffd23f";
      c.lineWidth = 10;
      c.strokeText("CALL NOW!", w / 2, h * 0.47);
      c.fillStyle = "#ffffff";
      c.fillText("CALL NOW!", w / 2, h * 0.47);
      c.font = `bold 30px ${FONT}`;
      c.fillStyle = "#ffe9a8";
      c.fillText("OPERATORS ARE STANDING BY", w / 2, h * 0.86);
    },
    false,
  );

/** Four-point twinkle star (white, alpha). */
export const starTex = () =>
  canvasTex(
    "bs_star",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.1, "rgba(255,255,255,0.55)");
      g.addColorStop(0.35, "rgba(255,255,255,0.06)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      for (const [sx, sy] of [
        [1, 0.05],
        [0.05, 1],
      ]) {
        c.beginPath();
        c.ellipse(cx, cy, (w / 2) * sx, (h / 2) * sy, 0, 0, 7);
        c.fill();
      }
    },
    false,
  );

/** Phone keypad face (3x4 buttons). */
export const keypadTex = () =>
  canvasTex(
    "bs_keypad",
    192,
    256,
    (c, w, h) => {
      c.fillStyle = "#f2e8ee";
      c.fillRect(0, 0, w, h);
      const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
      keys.forEach((k, i) => {
        const x = 20 + (i % 3) * 56;
        const y = 20 + Math.floor(i / 3) * 58;
        c.fillStyle = "#ffffff";
        c.fillRect(x, y, 44, 44);
        c.strokeStyle = "#a58a99";
        c.lineWidth = 3;
        c.strokeRect(x, y, 44, 44);
        c.fillStyle = "#3a2a33";
        c.font = `bold 26px ${FONT}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(k, x + 22, y + 23);
      });
    },
    false,
  );
