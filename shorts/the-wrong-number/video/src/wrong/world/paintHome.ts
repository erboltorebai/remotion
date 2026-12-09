// Canvas2D textures for MarthaHome and LeoRoom (no downloads, all cached via canvasTex).
import { canvasTex } from "./paint";
import { mulberry32 } from "./toon";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SCRIPT =
  'italic bold 1px "FreeSerif", "DejaVu Serif", "Liberation Serif", serif';
const font = (px: number, f = FONT, weight = "") =>
  f === SCRIPT
    ? SCRIPT.replace("1px", `${px}px`)
    : `${weight} ${px}px ${f}`.trim();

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

const rr = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

// ================================================================ MARTHA
/** Martha's wallpaper: soft sage-blue with rose sprigs and tiny white dots. 1 tile = 0.5 m. */
export const homeWallpaperTex = () =>
  canvasTex("homeWallpaper", 256, 256, (c, w, h) => {
    c.fillStyle = "#c9d9cf";
    c.fillRect(0, 0, w, h);
    // faint trellis
    c.strokeStyle = "rgba(255,255,255,0.28)";
    c.lineWidth = 2;
    for (let k = -2; k < 4; k++) {
      c.beginPath();
      c.moveTo(k * 128, 0);
      c.lineTo(k * 128 + 256, h);
      c.moveTo(k * 128 + 256, 0);
      c.lineTo(k * 128, h);
      c.stroke();
    }
    const sprig = (x: number, y: number, rot: number) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.strokeStyle = "#6f8f6a";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 14);
      c.quadraticCurveTo(-4, 26, 2, 36);
      c.stroke();
      c.fillStyle = "#7d9c72";
      c.beginPath();
      c.ellipse(-7, 26, 7, 3.5, -0.6, 0, Math.PI * 2);
      c.ellipse(7, 22, 7, 3.5, 0.6, 0, Math.PI * 2);
      c.fill();
      // rose: layered petals
      c.fillStyle = "#d9868a";
      c.beginPath();
      c.arc(0, 4, 11, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#e9a7a4";
      c.beginPath();
      c.arc(-2, 2, 7, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#b8606a";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 3, 4, 0.3, Math.PI * 1.6);
      c.stroke();
      c.restore();
    };
    sprig(64, 52, 0.2);
    sprig(192, 180, -0.3);
    sprig(192, 40, 2.9);
    sprig(64, 190, 3.3);
    c.fillStyle = "rgba(255,255,255,0.75)";
    for (const [x, y] of [
      [128, 20],
      [20, 120],
      [128, 128],
      [236, 110],
      [128, 236],
      [30, 240],
      [230, 250],
    ]) {
      c.beginPath();
      c.arc(x, y, 3, 0, Math.PI * 2);
      c.fill();
    }
    noise(c, w, h, 500, 201, 0.05);
  });

/** Cream beadboard (vertical tongue-and-groove), 1 tile = 1 m. */
export const beadboardTex = () =>
  canvasTex("beadboard", 256, 128, (c, w, h) => {
    c.fillStyle = "#f2e9d6";
    c.fillRect(0, 0, w, h);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const x = (i * w) / n;
      c.fillStyle = "rgba(120,90,60,0.35)";
      c.fillRect(x, 0, 2, h);
      c.fillStyle = "rgba(255,255,255,0.5)";
      c.fillRect(x + 3, 0, 2, h);
    }
    noise(c, w, h, 300, 202, 0.05);
  });

/** Braided oval rag rug: concentric rings. */
export const braidedRugTex = () =>
  canvasTex(
    "braidedRug",
    512,
    512,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cols = [
        "#b65a3c",
        "#e2b25a",
        "#4f7f86",
        "#efe2c4",
        "#9c3f3a",
        "#d98a5a",
        "#3e6670",
        "#e8cf8f",
      ];
      const rings = 15;
      for (let i = rings; i > 0; i--) {
        const r = (i / rings) * (w / 2 - 4);
        c.fillStyle = cols[i % cols.length];
        c.beginPath();
        c.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        c.fill();
        // braid ticks
        c.strokeStyle = "rgba(40,20,10,0.25)";
        c.lineWidth = 2;
        const n = Math.round(r * 0.35);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          const r0 = r - (w / 2 / rings) * 0.9;
          c.beginPath();
          c.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0);
          c.lineTo(
            w / 2 + Math.cos(a + 0.06) * r,
            h / 2 + Math.sin(a + 0.06) * r,
          );
          c.stroke();
        }
      }
      noise(c, w, h, 2500, 203, 0.12);
    },
    false,
  );

/** Round tablecloth top: cream linen, embroidered flower border, lace scallop rim. */
export const clothTopTex = () =>
  canvasTex(
    "clothTop",
    512,
    512,
    (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      c.fillStyle = "#f6eedc";
      c.fillRect(0, 0, w, h);
      // linen weave
      c.globalAlpha = 0.06;
      c.fillStyle = "#8a6a40";
      for (let i = 0; i < w; i += 4) {
        c.fillRect(i, 0, 1, h);
        c.fillRect(0, i, w, 1);
      }
      c.globalAlpha = 1;
      // embroidered band
      const R = w * 0.4;
      c.strokeStyle = "#c9787a";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, R + 16, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, R - 16, 0, Math.PI * 2);
      c.stroke();
      const n = 22;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const x = cx + Math.cos(a) * R;
        const y = cy + Math.sin(a) * R;
        c.fillStyle = k % 2 ? "#d9868a" : "#7fa7b0";
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + a;
          c.beginPath();
          c.arc(x + Math.cos(pa) * 5, y + Math.sin(pa) * 5, 4, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#f2c04f";
        c.beginPath();
        c.arc(x, y, 3, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#7d9c72";
        const la = a + Math.PI / n;
        c.beginPath();
        c.ellipse(
          cx + Math.cos(la) * R,
          cy + Math.sin(la) * R,
          7,
          3,
          la + Math.PI / 2,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      // centre doily
      c.strokeStyle = "rgba(201,120,122,0.4)";
      c.lineWidth = 2;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        c.beginPath();
        c.arc(
          cx + Math.cos(a) * 48,
          cy + Math.sin(a) * 48,
          18,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
      // lace scallops at the rim
      c.fillStyle = "#fffaf0";
      const rim = w / 2 - 6;
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        c.beginPath();
        c.arc(cx + Math.cos(a) * rim, cy + Math.sin(a) * rim, 9, 0, Math.PI * 2);
        c.fill();
      }
      noise(c, w, h, 1500, 204, 0.04);
    },
    false,
  );

/** Tablecloth skirt (wraps around a cylinder; repeat 10x): flower band + lace hem. */
export const clothSkirtTex = () =>
  canvasTex("clothSkirt", 128, 128, (c, w, h) => {
    c.fillStyle = "#f6eedc";
    c.fillRect(0, 0, w, h);
    // soft folds
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(120,90,60,0.16)");
    g.addColorStop(0.5, "rgba(255,255,255,0.0)");
    g.addColorStop(1, "rgba(120,90,60,0.16)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // embroidered band near the hem
    c.fillStyle = "#c9787a";
    c.fillRect(0, h * 0.62, w, 3);
    c.fillRect(0, h * 0.78, w, 3);
    c.fillStyle = "#d9868a";
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      c.beginPath();
      c.arc(w / 2 + Math.cos(pa) * 6, h * 0.7 + Math.sin(pa) * 6, 4, 0, 7);
      c.fill();
    }
    c.fillStyle = "#f2c04f";
    c.beginPath();
    c.arc(w / 2, h * 0.7, 3, 0, 7);
    c.fill();
    c.fillStyle = "#7d9c72";
    c.beginPath();
    c.ellipse(w * 0.12, h * 0.7, 8, 3, 0, 0, 7);
    c.ellipse(w * 0.88, h * 0.7, 8, 3, 0, 0, 7);
    c.fill();
    // lace hem: holes
    c.fillStyle = "#fffaf0";
    c.fillRect(0, h * 0.86, w, h * 0.14);
    c.fillStyle = "rgba(160,120,90,0.45)";
    for (let x = 6; x < w; x += 16) {
      c.beginPath();
      c.arc(x, h * 0.93, 3, 0, 7);
      c.fill();
    }
  });

/** Backsplash tiles: white 10 cm squares with tiny blue flowers. 1 tile = 0.4 m. */
export const tileTex = () =>
  canvasTex("homeTile", 256, 256, (c, w, h) => {
    c.fillStyle = "#9aa6a8";
    c.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        c.fillStyle = "#f5f3ec";
        c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
        c.fillStyle = "rgba(255,255,255,0.9)";
        c.fillRect(i * s + 6, j * s + 6, s * 0.3, 4);
        if ((i + j) % 2 === 0) {
          c.fillStyle = "#5c84a8";
          for (let p = 0; p < 4; p++) {
            const a = (p / 4) * Math.PI * 2 + 0.78;
            c.beginPath();
            c.arc(
              i * s + s / 2 + Math.cos(a) * 7,
              j * s + s / 2 + Math.sin(a) * 7,
              5,
              0,
              7,
            );
            c.fill();
          }
          c.fillStyle = "#f2c04f";
          c.beginPath();
          c.arc(i * s + s / 2, j * s + s / 2, 3, 0, 7);
          c.fill();
        }
      }
  });

/** Cabinet door: shaker panel, tint with material colour. */
export const cabinetDoorTex = () =>
  canvasTex(
    "cabinetDoor",
    128,
    160,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(0,0,0,0.18)";
      c.fillRect(16, 16, w - 32, h - 32);
      c.fillStyle = "rgba(255,255,255,1)";
      c.fillRect(20, 20, w - 36, h - 36);
      c.fillStyle = "rgba(0,0,0,0.06)";
      c.fillRect(20, 20, w - 36, h - 36);
      c.fillStyle = "rgba(0,0,0,0.3)";
      c.fillRect(0, 0, w, 3);
      c.fillRect(0, h - 3, w, 3);
      c.fillRect(0, 0, 3, h);
      c.fillRect(w - 3, 0, 3, h);
    },
    false,
  );

/** Danny's crayon drawing from when he was little, stuck on the fridge. */
export const kidDrawingTex = () =>
  canvasTex(
    "kidDrawing",
    256,
    320,
    (c, w, h) => {
      c.fillStyle = "#fbf6e8";
      c.fillRect(0, 0, w, h);
      c.lineCap = "round";
      c.lineJoin = "round";
      const r = mulberry32(205);
      const wob = (pts: [number, number][], col: string, lw: number) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        pts.forEach(([x, y], i) => {
          const jx = x + (r() - 0.5) * 3;
          const jy = y + (r() - 0.5) * 3;
          if (i === 0) c.moveTo(jx, jy);
          else c.lineTo(jx, jy);
        });
        c.stroke();
      };
      // sun
      c.fillStyle = "#ffd23a";
      c.beginPath();
      c.arc(205, 50, 26, 0, 7);
      c.fill();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        wob(
          [
            [205 + Math.cos(a) * 32, 50 + Math.sin(a) * 32],
            [205 + Math.cos(a) * 46, 50 + Math.sin(a) * 46],
          ],
          "#f2a020",
          5,
        );
      }
      // grass
      c.fillStyle = "#5fbf4a";
      c.fillRect(0, h - 70, w, 70);
      // house
      c.fillStyle = "#e85a4a";
      c.fillRect(30, 130, 100, 90);
      wob(
        [
          [22, 132],
          [80, 82],
          [138, 132],
          [22, 132],
        ],
        "#7a3a2a",
        6,
      );
      c.fillStyle = "#3a8ad8";
      c.fillRect(48, 150, 26, 26);
      c.fillStyle = "#8a5030";
      c.fillRect(90, 170, 24, 50);
      // two stick figures holding hands: big (Mom) + small (me)
      const fig = (x: number, y: number, s: number, col: string) => {
        c.fillStyle = "#f6c79a";
        c.beginPath();
        c.arc(x, y, 12 * s, 0, 7);
        c.fill();
        c.strokeStyle = "#3a2a2a";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x, y, 12 * s, 0, 7);
        c.stroke();
        c.beginPath();
        c.arc(x, y + 3 * s, 6 * s, 0.2, Math.PI - 0.2);
        c.stroke();
        wob(
          [
            [x, y + 12 * s],
            [x, y + 50 * s],
          ],
          col,
          6,
        );
        wob(
          [
            [x - 20 * s, y + 28 * s],
            [x + 20 * s, y + 28 * s],
          ],
          col,
          5,
        );
        wob(
          [
            [x - 14 * s, y + 80 * s],
            [x, y + 50 * s],
            [x + 14 * s, y + 80 * s],
          ],
          col,
          5,
        );
      };
      fig(170, 160, 1.15, "#c0408a");
      fig(215, 190, 0.8, "#2a7ad8");
      // heart between
      c.fillStyle = "#e8304a";
      c.beginPath();
      c.moveTo(196, 150);
      c.bezierCurveTo(186, 136, 172, 146, 196, 166);
      c.bezierCurveTo(220, 146, 206, 136, 196, 150);
      c.fill();
      // writing
      c.fillStyle = "#2a5ad8";
      c.font = font(30, FONT, "bold");
      c.fillText("I LUV U", 22, 288);
      c.fillStyle = "#e8304a";
      c.fillText("MOM", 160, 288);
      c.fillStyle = "#555";
      c.font = font(16, FONT, "bold");
      c.fillText("DANNY 6", 26, 34);
      noise(c, w, h, 800, 206, 0.05);
    },
    false,
  );

/** Wall calendar with one date circled in red and a little heart. */
export const calendarTex = () =>
  canvasTex(
    "calendar",
    256,
    360,
    (c, w, h) => {
      c.fillStyle = "#fbf7ee";
      c.fillRect(0, 0, w, h);
      // picture (flowers) on top half
      const g = c.createLinearGradient(0, 0, 0, 150);
      g.addColorStop(0, "#9ccbe0");
      g.addColorStop(1, "#d8ecd0");
      c.fillStyle = g;
      c.fillRect(10, 10, w - 20, 140);
      const rnd = mulberry32(207);
      for (let k = 0; k < 18; k++) {
        c.fillStyle = ["#e86a8a", "#f2c04f", "#ffffff", "#c06ad8"][k % 4];
        c.beginPath();
        c.arc(20 + rnd() * (w - 40), 90 + rnd() * 55, 8 + rnd() * 6, 0, 7);
        c.fill();
      }
      c.fillStyle = "#c9463b";
      c.fillRect(10, 156, w - 20, 30);
      c.fillStyle = "#ffffff";
      c.font = font(20, FONT, "bold");
      c.textAlign = "center";
      c.fillText("MARCH", w / 2, 178);
      c.textAlign = "left";
      // grid
      c.strokeStyle = "rgba(60,50,40,0.35)";
      c.lineWidth = 1;
      const gx = 14;
      const gy = 192;
      const cw = (w - 28) / 7;
      const ch = 30;
      c.font = font(13, FONT);
      c.fillStyle = "#4a4038";
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < 7; col++) {
          c.strokeRect(gx + col * cw, gy + row * ch, cw, ch);
          const d = row * 7 + col - 2;
          if (d >= 1 && d <= 31) c.fillText(String(d), gx + col * cw + 3, gy + row * ch + 14);
        }
      // circled date (row 2, col 4)
      const cx = gx + 4.5 * cw;
      const cy = gy + 2.5 * ch;
      c.strokeStyle = "#d8283a";
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(cx, cy, cw * 0.62, ch * 0.6, -0.2, 0, Math.PI * 2.1);
      c.stroke();
      c.fillStyle = "#d8283a";
      c.beginPath();
      c.moveTo(cx + 20, cy - 16);
      c.bezierCurveTo(cx + 14, cy - 26, cx + 4, cy - 18, cx + 20, cy - 6);
      c.bezierCurveTo(cx + 36, cy - 18, cx + 26, cy - 26, cx + 20, cy - 16);
      c.fill();
    },
    false,
  );

/** Phone lock screen with a message notification (HDR when used with glow()). */
export const lockScreenTex = () =>
  canvasTex(
    "lockScreen",
    256,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w * 0.3, h);
      g.addColorStop(0, "#3b4fa8");
      g.addColorStop(0.55, "#7a5ab8");
      g.addColorStop(1, "#e88a8a");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // soft hills on the wallpaper
      c.fillStyle = "rgba(255,210,170,0.35)";
      c.beginPath();
      c.moveTo(0, h * 0.82);
      c.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.8);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fill();
      c.fillStyle = "#ffffff";
      c.textAlign = "center";
      c.font = font(70, FONT, "bold");
      c.fillText("11:52", w / 2, 128);
      c.font = font(18, FONT);
      c.fillText("Sunday, March 18", w / 2, 60);
      // notification card
      c.fillStyle = "rgba(255,255,255,0.92)";
      rr(c, 14, 190, w - 28, 92, 16);
      c.fill();
      c.fillStyle = "#3cc85a";
      rr(c, 26, 204, 36, 36, 9);
      c.fill();
      c.fillStyle = "#ffffff";
      rr(c, 34, 213, 20, 15, 6);
      c.fill();
      c.textAlign = "left";
      c.fillStyle = "#1a1a22";
      c.font = font(19, FONT, "bold");
      c.fillText("Danny", 72, 222);
      c.fillStyle = "#8a8a96";
      c.font = font(13, FONT);
      c.fillText("now", w - 52, 222);
      c.fillStyle = "#30303a";
      c.font = font(18, FONT);
      c.fillText("Thank you, Mom.", 72, 252);
      // home bar
      c.fillStyle = "rgba(255,255,255,0.85)";
      rr(c, w / 2 - 40, h - 18, 80, 6, 3);
      c.fill();
    },
    false,
  );

/** Dark glossy phone glass with a diagonal reflection. */
export const darkScreenTex = () =>
  canvasTex(
    "darkScreen",
    128,
    256,
    (c, w, h) => {
      c.fillStyle = "#0d0f17";
      c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(120,140,190,0)");
      g.addColorStop(0.35, "rgba(120,140,190,0)");
      g.addColorStop(0.42, "rgba(150,170,220,0.35)");
      g.addColorStop(0.5, "rgba(120,140,190,0)");
      g.addColorStop(0.62, "rgba(150,170,220,0.15)");
      g.addColorStop(0.66, "rgba(120,140,190,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

/** Cake top: frosting colour with the name piped in script. */
export const cakeTopTex = (name: string, base: string, pipe: string) =>
  canvasTex(
    `cakeTop_${name}`,
    256,
    256,
    (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,0.18)");
      g.addColorStop(1, "rgba(0,0,0,0.12)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(w / 2, h * 0.7);
      c.font = font(name.length > 4 ? 54 : 64, SCRIPT);
      c.textAlign = "center";
      c.lineJoin = "round";
      c.strokeStyle = "rgba(0,0,0,0.25)";
      c.lineWidth = 10;
      c.strokeText(name, 2, 3);
      c.strokeStyle = pipe;
      c.lineWidth = 7;
      c.strokeText(name, 0, 0);
      c.fillStyle = pipe;
      c.fillText(name, 0, 0);
      c.restore();
    },
    false,
  );

/** Pleated paper cupcake liner (wraps around a cylinder). */
export const linerTex = () =>
  canvasTex("liner", 256, 32, (c, w, h) => {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const g = c.createLinearGradient((i * w) / n, 0, ((i + 1) * w) / n, 0);
      g.addColorStop(0, "#e88aa0");
      g.addColorStop(0.5, "#fbd3dc");
      g.addColorStop(1, "#e88aa0");
      c.fillStyle = g;
      c.fillRect((i * w) / n, 0, w / n, h);
    }
    c.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.arc((i + 0.5) * (w / n), h * 0.5, 2.5, 0, 7);
      c.fill();
    }
  });

/** Spiral-striped candle (wraps around a cylinder). */
export const candleStripeTex = (a: string, b: string) =>
  canvasTex(`candle_${a}_${b}`, 64, 64, (c, w, h) => {
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b;
    for (let k = -2; k < 4; k++) {
      c.beginPath();
      c.moveTo(k * 32, h);
      c.lineTo(k * 32 + 14, h);
      c.lineTo(k * 32 + 14 + 64, 0);
      c.lineTo(k * 32 + 64, 0);
      c.fill();
    }
  });

/** Raindrops + runs on window glass (additive overlay). */
export const rainGlassTex = () =>
  canvasTex(
    "rainGlass",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const r = mulberry32(208);
      for (let i = 0; i < 70; i++) {
        const x = r() * w;
        const y = r() * h;
        const s = 1.5 + r() * 3.5;
        c.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`;
        c.beginPath();
        c.ellipse(x, y, s * 0.8, s, 0, 0, 7);
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.9)";
        c.beginPath();
        c.arc(x - s * 0.3, y - s * 0.3, s * 0.3, 0, 7);
        c.fill();
        if (r() < 0.25) {
          c.strokeStyle = "rgba(255,255,255,0.25)";
          c.lineWidth = s * 0.6;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + (r() - 0.5) * 6, y - 20 - r() * 50);
          c.stroke();
        }
      }
    },
    true,
  );

/** Frost creeping in from the glass corners (snow nights). */
export const frostTex = () =>
  canvasTex(
    "frost",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (const [x, y] of [
        [0, 0],
        [w, 0],
        [0, h],
        [w, h],
      ]) {
        const g = c.createRadialGradient(x, y, 0, x, y, w * 0.45);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(0.5, "rgba(255,255,255,0.35)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      const r = mulberry32(209);
      c.strokeStyle = "rgba(255,255,255,0.7)";
      c.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) {
        const cx = r() < 0.5 ? r() * 60 : w - r() * 60;
        const cy = r() < 0.5 ? r() * 60 : h - r() * 60;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          c.beginPath();
          c.moveTo(cx, cy);
          c.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7);
          c.stroke();
        }
      }
    },
    false,
  );

/** A wedding photo in faded sepia (Martha and her late husband). */
export const weddingPhotoTex = () =>
  canvasTex(
    "weddingPhoto",
    200,
    250,
    (c, w, h) => {
      c.fillStyle = "#e8d8b8";
      c.fillRect(0, 0, w, h);
      const g = c.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h / 2, w);
      g.addColorStop(0, "#d8c098");
      g.addColorStop(1, "#8a7050");
      c.fillStyle = g;
      c.fillRect(12, 12, w - 24, h - 24);
      // bride (white dress) + groom (dark suit)
      c.fillStyle = "#f6efe0";
      c.beginPath();
      c.moveTo(70, 120);
      c.lineTo(40, 238);
      c.lineTo(112, 238);
      c.lineTo(94, 120);
      c.fill();
      c.fillStyle = "#e8cfae";
      c.beginPath();
      c.arc(82, 98, 18, 0, 7);
      c.fill();
      c.fillStyle = "#5a4030";
      c.beginPath();
      c.arc(82, 90, 19, Math.PI, 0);
      c.fill();
      c.fillStyle = "#3a3028";
      c.fillRect(110, 112, 40, 126);
      c.fillStyle = "#e8cfae";
      c.beginPath();
      c.arc(130, 90, 18, 0, 7);
      c.fill();
      c.fillStyle = "#2a2018";
      c.beginPath();
      c.arc(130, 84, 18, Math.PI, 0);
      c.fill();
      c.fillStyle = "#f6efe0";
      c.beginPath();
      c.moveTo(124, 112);
      c.lineTo(136, 112);
      c.lineTo(130, 135);
      c.fill();
      // bouquet
      c.fillStyle = "#f0e0e0";
      c.beginPath();
      c.arc(96, 140, 10, 0, 7);
      c.fill();
      noise(c, w, h, 1200, 210, 0.15);
      c.strokeStyle = "#fbf6ea";
      c.lineWidth = 12;
      c.strokeRect(6, 6, w - 12, h - 12);
    },
    false,
  );

/** Cross-stitch sampler "Home" for the wall. */
export const samplerTex = () =>
  canvasTex(
    "sampler",
    200,
    160,
    (c, w, h) => {
      c.fillStyle = "#f4ecd8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(120,100,70,0.12)";
      for (let i = 0; i < w; i += 5) c.fillRect(i, 0, 1, h);
      for (let i = 0; i < h; i += 5) c.fillRect(0, i, w, 1);
      c.fillStyle = "#c9463b";
      c.font = font(46, SCRIPT);
      c.textAlign = "center";
      c.fillText("Home", w / 2, 92);
      c.fillStyle = "#7d9c72";
      for (let x = 20; x < w - 10; x += 16) {
        c.fillRect(x, 120, 8, 8);
        c.fillRect(x + 4, 22, 8, 8);
      }
      c.fillStyle = "#e86a8a";
      c.beginPath();
      c.moveTo(w / 2, 112);
      c.bezierCurveTo(w / 2 - 10, 100, w / 2 - 20, 108, w / 2, 124);
      c.bezierCurveTo(w / 2 + 20, 108, w / 2 + 10, 100, w / 2, 112);
      c.fill();
    },
    false,
  );

/** Martha's window: the world outside (time of day x season). */
export const homeOutsideTex = (
  time: "night" | "day",
  season: "rain" | "snow" | "golden" | "clear",
) =>
  canvasTex(
    `homeOut_${time}_${season}`,
    1024,
    768,
    (c, w, h) => {
      const hor = h * 0.6;
      const night = time === "night";
      const skies: Record<string, [string, string]> = {
        night_rain: ["#141a38", "#36416c"],
        night_snow: ["#18224a", "#4a5c94"],
        night_clear: ["#0c1234", "#3a4a86"],
        night_golden: ["#1a1a3a", "#4a3a5e"],
        day_rain: ["#7d8798", "#b9c0c8"],
        day_snow: ["#a9b9cf", "#e6ecf2"],
        day_clear: ["#6fb3ea", "#d4ecf6"],
        day_golden: ["#f08a5a", "#ffe0a0"],
      };
      const [top, bot] = skies[`${time}_${season}`];
      const sky = c.createLinearGradient(0, 0, 0, hor);
      sky.addColorStop(0, top);
      sky.addColorStop(1, bot);
      c.fillStyle = sky;
      c.fillRect(0, 0, w, hor + 10);
      const rnd = mulberry32(211 + season.length * 7 + (night ? 1 : 0));
      if (night && season !== "rain") {
        // stars
        for (let i = 0; i < 90; i++) {
          c.fillStyle = `rgba(255,248,220,${0.4 + rnd() * 0.6})`;
          const s = rnd() < 0.15 ? 2.5 : 1.4;
          c.fillRect(rnd() * w, rnd() * hor * 0.8, s, s);
        }
        // moon
        const mg = c.createRadialGradient(760, 140, 10, 760, 140, 150);
        mg.addColorStop(0, "rgba(230,236,255,0.55)");
        mg.addColorStop(1, "rgba(230,236,255,0)");
        c.fillStyle = mg;
        c.fillRect(560, 0, 400, 320);
        c.fillStyle = "#fbf3d8";
        c.beginPath();
        c.arc(760, 140, 42, 0, 7);
        c.fill();
        c.fillStyle = "rgba(200,190,160,0.5)";
        c.beginPath();
        c.arc(748, 130, 9, 0, 7);
        c.arc(774, 152, 6, 0, 7);
        c.fill();
      }
      if (night && season === "rain") {
        c.fillStyle = "rgba(30,36,70,0.7)";
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.ellipse(rnd() * w, rnd() * hor * 0.5, 160, 50, 0, 0, 7);
          c.fill();
        }
      }
      if (!night && season === "golden") {
        const g = c.createRadialGradient(260, hor - 60, 10, 260, hor - 60, 480);
        g.addColorStop(0, "rgba(255,252,220,1)");
        g.addColorStop(0.18, "rgba(255,224,150,0.85)");
        g.addColorStop(1, "rgba(255,160,100,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, hor + 10);
        c.fillStyle = "#fff8de";
        c.beginPath();
        c.arc(260, hor - 60, 60, 0, 7);
        c.fill();
        // pink clouds
        c.fillStyle = "rgba(255,170,150,0.7)";
        for (const [x, y, s] of [
          [600, 120, 1.2],
          [860, 220, 0.9],
          [150, 140, 0.8],
        ]) {
          for (let k = 0; k < 4; k++) {
            c.beginPath();
            c.ellipse(x + (k - 1.5) * 50 * s, y + (k % 2) * 8, 60 * s, 22 * s, 0, 0, 7);
            c.fill();
          }
        }
      }
      if (!night && season === "clear") {
        c.fillStyle = "rgba(255,255,255,0.9)";
        for (const [x, y, s] of [
          [220, 120, 1],
          [700, 90, 1.3],
        ]) {
          for (let k = 0; k < 5; k++) {
            c.beginPath();
            c.arc(x + (k - 2) * 40 * s, y + Math.abs(k - 2) * 10 * s, 45 * s, 0, 7);
            c.fill();
          }
        }
      }
      // far tree line
      const treeCol = night
        ? season === "snow"
          ? "#2e3e6c"
          : "#1c2446"
        : season === "golden"
          ? "#a85a5a"
          : season === "snow"
            ? "#8a9ab4"
            : "#5a8a5a";
      c.fillStyle = treeCol;
      for (let x = -20; x < w + 40; x += 34) {
        const r = 28 + rnd() * 34;
        c.beginPath();
        c.arc(x, hor - r * 0.35, r, 0, 7);
        c.fill();
      }
      // ground / snow
      c.fillStyle = night
        ? season === "snow"
          ? "#c9d4ee"
          : "#1e2442"
        : season === "snow"
          ? "#f2f5fa"
          : season === "golden"
            ? "#c9905a"
            : "#7ab05a";
      c.fillRect(0, hor, w, h - hor);
      // houses across the street, lit windows at night
      const houseCols = night
        ? season === "snow"
          ? ["#3a4a7a", "#46547e", "#334470"]
          : ["#2a3360", "#323a66", "#262e58"]
        : season === "golden"
          ? ["#d98a6a", "#e8a070", "#b87a8a"]
          : ["#e8c77d", "#d9907a", "#8fb0cf"];
      const roof = night
        ? season === "snow"
          ? "#eef2fa"
          : "#151a34"
        : season === "snow"
          ? "#ffffff"
          : "#7a4636";
      for (let i = 0; i < 4; i++) {
        const hx = 30 + i * 260 + (i % 2) * 20;
        const hw = 190;
        const hh = 140;
        const by = hor + 30;
        c.fillStyle = houseCols[i % 3];
        c.fillRect(hx, by - hh, hw, hh);
        c.fillStyle = roof;
        c.beginPath();
        c.moveTo(hx - 18, by - hh);
        c.lineTo(hx + hw / 2, by - hh - 86);
        c.lineTo(hx + hw + 18, by - hh);
        c.fill();
        // chimney + smoke at night snow
        c.fillStyle = night ? "#1a2040" : "#8a4a3a";
        c.fillRect(hx + hw * 0.7, by - hh - 70, 18, 40);
        const lit = night;
        c.fillStyle = lit ? "#ffc66e" : season === "golden" ? "#ffe2a0" : "#5b6e8a";
        c.fillRect(hx + 28, by - hh + 38, 44, 52);
        c.fillRect(hx + hw - 72, by - hh + 38, 44, 52);
        if (lit) {
          const lg = c.createRadialGradient(hx + 50, by - hh + 64, 4, hx + 50, by - hh + 64, 60);
          lg.addColorStop(0, "rgba(255,200,120,0.35)");
          lg.addColorStop(1, "rgba(255,200,120,0)");
          c.fillStyle = lg;
          c.fillRect(hx - 20, by - hh, 140, 140);
        }
        c.fillStyle = "rgba(30,20,30,0.55)";
        c.fillRect(hx + 82, by - 76, 32, 76);
        c.strokeStyle = "rgba(20,15,30,0.6)";
        c.lineWidth = 4;
        c.strokeRect(hx, by - hh, hw, hh);
      }
      if (night) {
        // street lamp
        const g = c.createRadialGradient(540, hor - 50, 4, 540, hor - 50, 130);
        g.addColorStop(0, "rgba(255,214,150,0.95)");
        g.addColorStop(1, "rgba(255,180,100,0)");
        c.fillStyle = g;
        c.fillRect(400, hor - 190, 280, 280);
        c.fillStyle = "#14182c";
        c.fillRect(536, hor - 50, 8, 220);
      }
      // garden: hedge + fence in the foreground
      c.fillStyle = night ? "#1a2a2e" : season === "golden" ? "#6a7a3a" : "#4a7a42";
      if (season === "snow") c.fillStyle = night ? "#2a3a5a" : "#7a90a0";
      for (let x = -10; x < w + 30; x += 46) {
        c.beginPath();
        c.arc(x, h * 0.86, 40 + rnd() * 14, 0, 7);
        c.fill();
      }
      if (season === "snow") {
        c.fillStyle = night ? "#dfe7f8" : "#ffffff";
        for (let x = -10; x < w + 30; x += 46) {
          c.beginPath();
          c.ellipse(x, h * 0.82, 34, 12, 0, 0, 7);
          c.fill();
        }
        c.fillRect(0, h * 0.92, w, h * 0.08);
      }
      if (season === "golden" && !night) {
        // warm rim on everything
        c.fillStyle = "rgba(255,190,110,0.18)";
        c.fillRect(0, 0, w, h);
      }
    },
    false,
  );

// ================================================================ LEO
/** Rainy city skyline at night: towers with lit windows (HDR when used with glow k>1). */
export const cityTex = () =>
  canvasTex(
    "cityNight",
    1024,
    768,
    (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0b1030");
      sky.addColorStop(0.55, "#2a2f62");
      sky.addColorStop(0.8, "#5a3a6a");
      sky.addColorStop(1, "#2a1e3a");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      const r = mulberry32(220);
      // city glow haze
      const hz = c.createRadialGradient(w * 0.5, h * 0.9, 20, w * 0.5, h * 0.9, w * 0.7);
      hz.addColorStop(0, "rgba(255,150,120,0.35)");
      hz.addColorStop(1, "rgba(255,150,120,0)");
      c.fillStyle = hz;
      c.fillRect(0, 0, w, h);
      const layer = (
        n: number,
        yBase: number,
        hMin: number,
        hMax: number,
        col: string,
        winA: number,
        ws: number,
      ) => {
        let x = -20;
        while (x < w) {
          const bw = 50 + r() * 90;
          const bh = hMin + r() * (hMax - hMin);
          c.fillStyle = col;
          c.fillRect(x, yBase - bh, bw, bh + 400);
          if (r() < 0.25) {
            c.fillRect(x + bw * 0.4, yBase - bh - 30, 4, 30); // antenna
            c.fillStyle = "#ff5a5a";
            c.fillRect(x + bw * 0.4 - 2, yBase - bh - 34, 8, 6);
          }
          // windows
          for (let yy = yBase - bh + 10; yy < h; yy += ws * 1.7) {
            for (let xx = x + 6; xx < x + bw - ws; xx += ws * 1.6) {
              if (r() < winA) {
                const warm = r();
                c.fillStyle =
                  warm < 0.6 ? "#ffd38a" : warm < 0.85 ? "#fff1c8" : "#9fd0ff";
                c.fillRect(xx, yy, ws, ws * 1.2);
              }
            }
          }
          x += bw + 4 + r() * 8;
        }
        void n;
      };
      layer(0, h * 0.62, 120, 320, "#1b1f44", 0.18, 6);
      layer(1, h * 0.72, 80, 260, "#141632", 0.28, 9);
      layer(2, h * 0.86, 60, 200, "#0d0e22", 0.36, 13);
      // rain haze streaks
      c.strokeStyle = "rgba(200,210,255,0.08)";
      c.lineWidth = 1;
      for (let i = 0; i < 300; i++) {
        const x = r() * w;
        const y = r() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 4, y + 30);
        c.stroke();
      }
    },
    false,
  );

export const leoWallTex = (key: string, base: string, seed: number) =>
  canvasTex(key, 256, 256, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    noise(c, w, h, 1400, seed, 0.06);
    noise(c, w, h, 600, seed + 1, 0.05, false);
  });

/** Posters for Leo's walls. */
export const posterTex = (idx: number) =>
  canvasTex(
    `poster${idx}`,
    200,
    280,
    (c, w, h) => {
      if (idx === 0) {
        // retro sunset with palm
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#2a1a5a");
        g.addColorStop(0.6, "#e85a7a");
        g.addColorStop(1, "#ffb05a");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffe08a";
        c.beginPath();
        c.arc(w / 2, h * 0.62, 56, Math.PI, 0);
        c.fill();
        c.fillStyle = "#2a1a3a";
        for (let i = 0; i < 5; i++) c.fillRect(0, h * 0.64 + i * 14, w, 5 + i);
        c.fillStyle = "#fff";
        c.font = font(26, FONT, "bold");
        c.textAlign = "center";
        c.fillText("SOMEDAY", w / 2, 48);
      } else if (idx === 1) {
        // mountain + stars
        c.fillStyle = "#16324a";
        c.fillRect(0, 0, w, h);
        const r = mulberry32(221);
        c.fillStyle = "#fff";
        for (let i = 0; i < 40; i++) c.fillRect(r() * w, r() * h * 0.5, 2, 2);
        c.fillStyle = "#4a7a8a";
        c.beginPath();
        c.moveTo(0, h);
        c.lineTo(w * 0.4, h * 0.4);
        c.lineTo(w * 0.6, h * 0.6);
        c.lineTo(w * 0.75, h * 0.45);
        c.lineTo(w, h);
        c.fill();
        c.fillStyle = "#f2f5fa";
        c.beginPath();
        c.moveTo(w * 0.4, h * 0.4);
        c.lineTo(w * 0.33, h * 0.5);
        c.lineTo(w * 0.47, h * 0.5);
        c.fill();
      } else {
        // basketball / band style
        c.fillStyle = "#f2c04f";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#e86a3a";
        c.beginPath();
        c.arc(w / 2, h * 0.45, 60, 0, 7);
        c.fill();
        c.strokeStyle = "#2a1a1a";
        c.lineWidth = 4;
        c.beginPath();
        c.arc(w / 2, h * 0.45, 60, 0, 7);
        c.moveTo(w / 2 - 60, h * 0.45);
        c.lineTo(w / 2 + 60, h * 0.45);
        c.moveTo(w / 2, h * 0.45 - 60);
        c.lineTo(w / 2, h * 0.45 + 60);
        c.stroke();
        c.fillStyle = "#2a1a1a";
        c.font = font(30, FONT, "bold");
        c.textAlign = "center";
        c.fillText("HOOPS", w / 2, h * 0.88);
      }
      c.strokeStyle = "rgba(255,255,255,0.9)";
      c.lineWidth = 8;
      c.strokeRect(4, 4, w - 8, h - 8);
    },
    false,
  );

/** Laptop screen: soft blue UI. */
export const laptopTex = () =>
  canvasTex(
    "laptop",
    256,
    160,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#5a8ad8");
      g.addColorStop(1, "#8ab4f0");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.85)";
      c.fillRect(20, 20, 140, 120);
      c.fillStyle = "#c8d8f0";
      for (let i = 0; i < 6; i++) c.fillRect(30, 32 + i * 17, 110 - (i % 3) * 20, 8);
      c.fillStyle = "rgba(255,255,255,0.6)";
      c.fillRect(176, 20, 60, 50);
      c.fillRect(176, 80, 60, 60);
      c.fillStyle = "#2a3a5a";
      c.fillRect(0, h - 10, w, 10);
    },
    false,
  );

/** Plaid blanket. 1 tile = 0.6 m. */
export const plaidTex = (a: string, b: string, line: string, key: string) =>
  canvasTex(key, 128, 128, (c, w, h) => {
    c.fillStyle = a;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b;
    c.globalAlpha = 0.55;
    c.fillRect(0, 40, w, 36);
    c.fillRect(40, 0, 36, h);
    c.globalAlpha = 1;
    c.fillStyle = line;
    c.fillRect(0, 56, w, 3);
    c.fillRect(56, 0, 3, h);
    c.fillRect(0, 108, w, 2);
    c.fillRect(108, 0, 2, h);
    noise(c, w, h, 600, 222, 0.08);
  });

/** Foster room window: flat gray overcast day, bare tree and a brick wall across. */
export const fosterOutsideTex = () =>
  canvasTex(
    "fosterOut",
    512,
    512,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#c7ccd2");
      g.addColorStop(1, "#e2e4e6");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // building across
      c.fillStyle = "#9a8f8a";
      c.fillRect(w * 0.55, h * 0.25, w * 0.45, h * 0.75);
      c.fillStyle = "#7f7672";
      for (let y = h * 0.3; y < h; y += 70)
        for (let x = w * 0.6; x < w; x += 70) c.fillRect(x, y, 34, 44);
      // bare tree
      c.strokeStyle = "#5a5652";
      c.lineCap = "round";
      const br = (x: number, y: number, a: number, len: number, d: number) => {
        if (d === 0) return;
        const x2 = x + Math.cos(a) * len;
        const y2 = y + Math.sin(a) * len;
        c.lineWidth = d * 2.2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x2, y2);
        c.stroke();
        br(x2, y2, a - 0.45, len * 0.72, d - 1);
        br(x2, y2, a + 0.38, len * 0.7, d - 1);
      };
      br(w * 0.3, h, -Math.PI / 2, 150, 6);
      c.fillStyle = "#b8bcbc";
      c.fillRect(0, h * 0.88, w, h * 0.12);
    },
    false,
  );
