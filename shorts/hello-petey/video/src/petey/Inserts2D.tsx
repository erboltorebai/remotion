import { loadFont } from "@remotion/fonts";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, spring, staticFile } from "remotion";
import { FPS } from "./timing";

loadFont({ family: "Caveat", url: staticFile("fonts/Caveat.woff2"), weight: "400 700" });
loadFont({ family: "Nunito", url: staticFile("fonts/Nunito.woff2"), weight: "200 1000" });

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const MONO = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";
const INK = "#14101a";

// A per-frame Canvas2D layer (sized in design px, drawn at 2x). Waits for fonts once.
export const FrameCanvas: React.FC<{
  w: number;
  h: number;
  frame: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, frame: number) => void;
  style?: React.CSSProperties;
}> = ({ w, h, frame, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) {
      return;
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h, frame);
  };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  const [handle] = useState(() => delayRender("canvas fonts"));
  useEffect(() => {
    document.fonts.ready.then(() => {
      paintRef.current();
      continueRender(handle);
    });
  }, [handle]);
  useLayoutEffect(() => {
    paint();
  });
  return <canvas ref={ref} width={w * 2} height={h * 2} style={{ width: w, height: h, ...style }} />;
};

const popIn = (frame: number, damping = 12) => spring({ frame, fps: FPS, config: { damping, stiffness: 190 } });

// ------------------------------------------------------------------ name plate
export const NamePlate: React.FC<{ frame: number; name: string; role: string; top?: number }> = ({ frame, name, role, top = 300 }) => {
  const a = popIn(frame, 15);
  const b = popIn(frame - 6, 15);
  if (frame < 0) {
    return null;
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: 70, translate: `${(1 - a) * -900}px 0px` }}>
        <div
          style={{
            display: "inline-block",
            background: "linear-gradient(180deg,#ffe58a,#f0b429 60%,#c98a12)",
            border: `8px solid ${INK}`,
            borderRadius: 18,
            padding: "6px 34px 10px",
            fontFamily: "Nunito",
            fontWeight: 1000,
            fontSize: 92,
            color: INK,
            letterSpacing: 2,
            boxShadow: "0 12px 0 rgba(10,6,14,0.55)",
            rotate: "-2deg",
          }}
        >
          {name}
        </div>
        <div
          style={{
            marginTop: 14,
            marginLeft: 40,
            display: "inline-block",
            background: "#2a1440",
            border: `6px solid ${INK}`,
            borderRadius: 12,
            padding: "4px 24px 8px",
            fontFamily: "Nunito",
            fontWeight: 900,
            fontSize: 50,
            color: "white",
            translate: `${(1 - b) * -900}px 0px`,
            rotate: "-2deg",
          }}
        >
          {role}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ stamp
export const Stamp: React.FC<{
  frame: number;
  text: string;
  sub?: string;
  color: string;
  top: number;
  rotate?: number;
  size?: number;
}> = ({ frame, text, sub, color, top, rotate = -8, size = 190 }) => {
  if (frame < 0) {
    return null;
  }
  const s = spring({ frame, fps: FPS, config: { damping: 9, stiffness: 260 } });
  const scale = 2.4 - 1.4 * s;
  const shake = frame < 6 ? (frame % 2 === 0 ? 1 : -1) * (6 - frame) * 3 : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top,
          scale: String(scale),
          rotate: `${rotate}deg`,
          translate: `${shake}px ${shake * 0.5}px`,
          opacity: clamp01(frame / 2),
          border: `14px solid ${color}`,
          borderRadius: 26,
          padding: "0px 40px 10px",
          textAlign: "center",
          background: "rgba(20,10,20,0.25)",
          boxShadow: `0 0 0 8px ${INK}, inset 0 0 0 8px ${INK}`,
        }}
      >
        <div
          style={{
            fontFamily: "Nunito",
            fontWeight: 1000,
            fontSize: size,
            lineHeight: 1.05,
            color,
            letterSpacing: 6,
            WebkitTextStroke: `14px ${INK}`,
            paintOrder: "stroke fill",
          }}
        >
          {text}
        </div>
        {sub ? (
          <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: size * 0.34, color: "white", WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill", marginTop: -6 }}>{sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ binoculars
// Black mask with two overlapping lenses over a 3D shot, slight hand wobble, and a red marker
// circle that draws itself around (cx, cy) from `circleAt`.
export const Binoculars: React.FC<{ frame: number; circleAt: number; cx: number; cy: number; children: React.ReactNode }> = ({
  frame,
  circleAt,
  cx,
  cy,
  children,
}) => {
  const wob = [Math.sin(frame * 0.21) * 6 + Math.sin(frame * 0.53) * 3, Math.cos(frame * 0.17) * 5];
  const draw = clamp01((frame - circleAt) / 10);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ translate: `${wob[0]}px ${wob[1]}px`, scale: "1.04" }}>{children}</AbsoluteFill>
      <FrameCanvas
        w={1080}
        h={1920}
        frame={frame}
        style={{ position: "absolute", inset: 0 }}
        draw={(ctx, w, h, f) => {
          const ox = Math.sin(f * 0.11) * 4;
          // mask: fill everything, then punch two soft-edged lens holes
          ctx.fillStyle = "#050307";
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = "destination-out";
          for (const sx of [-230, 230]) {
            const g = ctx.createRadialGradient(w / 2 + sx + ox, h / 2 - 40, 330, w / 2 + sx + ox, h / 2 - 40, 400);
            g.addColorStop(0, "rgba(0,0,0,1)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(w / 2 + sx + ox, h / 2 - 40, 400, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalCompositeOperation = "source-over";
          // lens glint
          ctx.strokeStyle = "rgba(160,200,255,0.12)";
          ctx.lineWidth = 18;
          for (const sx of [-230, 230]) {
            ctx.beginPath();
            ctx.arc(w / 2 + sx + ox, h / 2 - 40, 370, Math.PI * 1.1, Math.PI * 1.45);
            ctx.stroke();
          }
          // red marker circle
          if (draw > 0) {
            ctx.strokeStyle = "#ff2b3a";
            ctx.lineWidth = 16;
            ctx.lineCap = "round";
            ctx.shadowColor = "rgba(255,40,60,0.7)";
            ctx.shadowBlur = 18;
            ctx.beginPath();
            const end = -0.6 + draw * Math.PI * 2.15;
            for (let a = -0.6; a <= end; a += 0.05) {
              const r = 120 + Math.sin(a * 3) * 8;
              const x = cx + Math.cos(a) * r * 1.15;
              const y = cy + Math.sin(a) * r;
              if (a === -0.6) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }}
      />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ radio rings
// Expanding radio-wave arcs from a screen point (overlay).
export const RadioRings: React.FC<{ frame: number; x: number; y: number; from?: number; color?: string; strength?: number }> = ({
  frame,
  x,
  y,
  from = 0,
  color = "120,240,255",
  strength = 1,
}) => {
  if (frame < from) {
    return null;
  }
  return (
    <FrameCanvas
      w={1080}
      h={1920}
      frame={frame}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen" }}
      draw={(ctx, _w, _h, f) => {
        const t = f - from;
        for (let i = 0; i < 4; i++) {
          const ph = ((t + i * 9) % 36) / 36;
          const r = 60 + ph * 520;
          const a = (1 - ph) * 0.85 * strength * clamp01(t / 6);
          ctx.strokeStyle = `rgba(${color},${a})`;
          ctx.lineWidth = 12 * (1 - ph) + 3;
          ctx.shadowColor = `rgba(${color},${a})`;
          ctx.shadowBlur = 20;
          for (const side of [0, Math.PI]) {
            ctx.beginPath();
            ctx.arc(x, y, r, side - 0.7, side + 0.7);
            ctx.stroke();
          }
        }
        ctx.shadowBlur = 0;
      }}
    />
  );
};

// ------------------------------------------------------------------ scanner
// Full-screen insert: an 80s radio scanner; digits scan, knob turns, then the signal locks.
export const ScannerInsert: React.FC<{ frame: number; knobFrom: number; lockAt: number }> = ({ frame, knobFrom, lockAt }) => {
  const locked = frame >= lockAt;
  const push = smooth(frame / 68);
  const lockPop = locked ? popIn(frame - lockAt, 10) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #2a1838 0%, #0b0610 70%)", overflow: "hidden" }}>
      {/* bokeh of the hall behind */}
      <FrameCanvas
        w={1080}
        h={1920}
        frame={frame}
        style={{ position: "absolute", inset: 0, filter: "blur(10px)" }}
        draw={(ctx, w, h, f) => {
          for (let i = 0; i < 40; i++) {
            const x = hash(i) * w;
            const y = hash(i + 50) * h * 0.55;
            const r = 20 + hash(i + 9) * 60;
            const cols = ["255,60,200", "255,200,60", "80,220,255"];
            ctx.fillStyle = `rgba(${cols[i % 3]},${0.16 + 0.1 * Math.sin(f * 0.1 + i)})`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }}
      />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", scale: String(1 + 0.1 * push), translate: "0px -300px" }}>
        <FrameCanvas
          w={1000}
          h={1100}
          frame={frame}
          draw={(ctx, w, _h, f) => {
            const ink = INK;
            // antenna
            ctx.strokeStyle = ink;
            ctx.lineWidth = 26;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(760, 330);
            ctx.lineTo(860, 20);
            ctx.stroke();
            ctx.strokeStyle = "#c9ccd6";
            ctx.lineWidth = 12;
            ctx.stroke();
            ctx.fillStyle = "#c9ccd6";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(860, 20, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // body
            const bx = 60;
            const by = 300;
            const bw = w - 120;
            const bh = 740;
            ctx.fillStyle = "#2b2733";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 50);
            ctx.fill();
            ctx.stroke();
            // wood-grain top strip
            const wg = ctx.createLinearGradient(0, by, 0, by + 90);
            wg.addColorStop(0, "#8a5a32");
            wg.addColorStop(1, "#5e3a1e");
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.roundRect(bx + 7, by + 7, bw - 14, 90, [44, 44, 0, 0]);
            ctx.fill();
            ctx.strokeStyle = "rgba(40,20,8,0.5)";
            ctx.lineWidth = 3;
            for (let i = 0; i < 9; i++) {
              ctx.beginPath();
              ctx.moveTo(bx + 20, by + 20 + i * 8);
              ctx.bezierCurveTo(bx + 300, by + 12 + i * 8 + Math.sin(i) * 6, bx + 600, by + 26 + i * 8, bx + bw - 20, by + 18 + i * 8);
              ctx.stroke();
            }
            ctx.fillStyle = "#f2e6c8";
            ctx.font = "900 40px Nunito";
            ctx.fillText("PRO-SCAN 80", bx + 40, by + 66);
            // LCD
            const lx = bx + 50;
            const ly = by + 140;
            const lw = bw - 100;
            const lh = 300;
            ctx.fillStyle = locked ? "#9cff6a" : "#7fd860";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.roundRect(lx, ly, lw, lh, 22);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            ctx.fillRect(lx + 14, ly + 14, lw - 28, 30);
            ctx.fillStyle = "#0f2a0a";
            ctx.font = `800 120px ${MONO}`;
            let digits: string;
            if (locked) {
              digits = "LOCKED";
            } else {
              const n = Math.floor(f / 2);
              const a = 100 + Math.floor(hash(n) * 400);
              const b = Math.floor(hash(n + 77) * 1000);
              digits = `${a}.${String(b).padStart(3, "0")}`;
            }
            ctx.textAlign = "center";
            ctx.fillText(digits, lx + lw / 2, ly + 165);
            ctx.font = `800 40px ${MONO}`;
            ctx.fillText(locked ? "SIGNAL FOUND" : f % 16 < 10 ? "SCANNING..." : "", lx + lw / 2, ly + 240);
            ctx.textAlign = "left";
            // signal bars
            const bars = locked ? 6 : Math.floor(hash(Math.floor(f / 3)) * 3);
            for (let i = 0; i < 6; i++) {
              ctx.fillStyle = i < bars ? "#0f2a0a" : "rgba(15,42,10,0.15)";
              ctx.fillRect(lx + lw - 200 + i * 28, ly + 120 - i * 14, 18, 30 + i * 14);
            }
            // knob
            const kx = bx + bw - 190;
            const ky = by + 600;
            const turn = clamp01((f - knobFrom) / Math.max(1, lockAt - knobFrom));
            const ang = turn * Math.PI * 3.2 + Math.sin(f * 0.9) * 0.04 * (locked ? 0 : 1);
            ctx.fillStyle = "#b8bcc8";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.arc(kx, ky, 105, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            for (let i = 0; i < 24; i++) {
              const a = ang + (i / 24) * Math.PI * 2;
              ctx.strokeStyle = "rgba(20,16,26,0.45)";
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(kx + Math.cos(a) * 82, ky + Math.sin(a) * 82);
              ctx.lineTo(kx + Math.cos(a) * 102, ky + Math.sin(a) * 102);
              ctx.stroke();
            }
            ctx.strokeStyle = "#ff3a3a";
            ctx.lineWidth = 12;
            ctx.beginPath();
            ctx.moveTo(kx, ky);
            ctx.lineTo(kx + Math.cos(ang - Math.PI / 2) * 70, ky + Math.sin(ang - Math.PI / 2) * 70);
            ctx.stroke();
            ctx.fillStyle = "#f2e6c8";
            ctx.font = "900 30px Nunito";
            ctx.fillText("TUNE", kx - 40, ky + 150);
            // speaker grille
            ctx.fillStyle = "#1a1720";
            ctx.beginPath();
            ctx.roundRect(lx, by + 490, 520, 210, 20);
            ctx.fill();
            for (let r = 0; r < 6; r++) {
              for (let c = 0; c < 15; c++) {
                ctx.fillStyle = "#3b3644";
                ctx.beginPath();
                ctx.arc(lx + 30 + c * 33, by + 520 + r * 32, 9, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            // LED
            const led = locked ? 1 : f % 8 < 4 ? 0.8 : 0.2;
            ctx.fillStyle = `rgba(255,60,60,${led})`;
            ctx.shadowColor = "#ff3a3a";
            ctx.shadowBlur = 30 * led;
            ctx.beginPath();
            ctx.arc(bx + bw - 80, by + 60, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }}
        />
      </AbsoluteFill>
      {/* waveform strip */}
      <FrameCanvas
        w={1080}
        h={300}
        frame={frame}
        style={{ position: "absolute", left: 0, top: 1150, opacity: 0.95 }}
        draw={(ctx, w, h, f) => {
          ctx.strokeStyle = locked ? "rgba(140,255,120,0.95)" : "rgba(180,200,220,0.6)";
          ctx.lineWidth = 8;
          ctx.shadowColor = locked ? "#8cff78" : "#9ab";
          ctx.shadowBlur = 18;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 6) {
            const n = locked
              ? Math.sin(x * 0.05 + f * 0.9) * 0.6 * Math.sin(x * 0.011 + f * 0.2) + Math.sin(x * 0.13 + f * 1.7) * 0.2
              : (hash(x * 0.37 + f * 13.1) - 0.5) * 1.6;
            const y = h / 2 + n * (h * 0.35) * (locked ? 0.6 + 0.4 * lockPop : 1);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }}
      />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ prayer card
export const PrayerCard: React.FC<{ frame: number; marks: number[] }> = ({ frame, marks }) => {
  const p = smooth(frame / 85);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, #6b4424 0%, #2a170c 55%, #0d0705 100%)", overflow: "hidden" }}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 260 }}>
        <div style={{ scale: String(0.96 + 0.1 * p), rotate: `${-6 + 3 * p}deg`, translate: `0px ${20 * p}px` }}>
          <FrameCanvas
            w={940}
            h={640}
            frame={frame}
            style={{ boxShadow: "0 40px 90px rgba(0,0,0,0.7)" }}
            draw={(ctx, w, h, f) => {
              ctx.fillStyle = "#fbf7ea";
              ctx.fillRect(0, 0, w, h);
              ctx.strokeStyle = INK;
              ctx.lineWidth = 10;
              ctx.strokeRect(5, 5, w - 10, h - 10);
              // header band
              ctx.fillStyle = "#3a5fb8";
              ctx.fillRect(10, 10, w - 20, 92);
              ctx.fillStyle = "white";
              ctx.font = "1000 54px Nunito";
              ctx.textAlign = "center";
              ctx.fillText("PRAYER REQUEST", w / 2, 74);
              ctx.textAlign = "left";
              // ruled lines + fields
              const rows: [string, string][] = [
                ["NAME", "Mary Jo Walters"],
                ["ADDRESS", "1412 Elm Street"],
                ["MY NEED", "my bad knee"],
              ];
              rows.forEach(([label, val], i) => {
                const y = 210 + i * 150;
                // highlight sweep
                const m = clamp01((f - marks[i]) / 7);
                if (m > 0) {
                  ctx.fillStyle = "rgba(255,236,40,0.85)";
                  ctx.beginPath();
                  ctx.roundRect(200, y - 72, (w - 250) * m, 92, 14);
                  ctx.fill();
                }
                ctx.strokeStyle = "#9fb3e0";
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(30, y + 18);
                ctx.lineTo(w - 30, y + 18);
                ctx.stroke();
                ctx.fillStyle = "#3a5fb8";
                ctx.font = "900 34px Nunito";
                ctx.fillText(label + ":", 36, y);
                ctx.fillStyle = "#1d2a6e";
                ctx.font = "700 84px Caveat";
                ctx.fillText(val, 230, y + 4);
              });
              // little heart doodle
              ctx.strokeStyle = "#c8344a";
              ctx.lineWidth = 6;
              ctx.beginPath();
              const hx = w - 120;
              const hy = h - 70;
              ctx.moveTo(hx, hy + 20);
              ctx.bezierCurveTo(hx - 50, hy - 10, hx - 20, hy - 45, hx, hy - 18);
              ctx.bezierCurveTo(hx + 20, hy - 45, hx + 50, hy - 10, hx, hy + 20);
              ctx.stroke();
            }}
          />
        </div>
      </AbsoluteFill>
      {/* stack of more cards peeking below */}
      <div style={{ position: "absolute", left: 120, top: 1000, width: 840, height: 220, background: "#efe7d2", border: `8px solid ${INK}`, rotate: "4deg", boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }} />
      <div style={{ position: "absolute", left: 160, top: 1040, width: 800, height: 220, background: "#f7f0dc", border: `8px solid ${INK}`, rotate: "-3deg", boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,200,120,0.18) 0%, rgba(0,0,0,0) 50%)" }} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ TV grid ("Millions heard it")
const drawStudioPicture = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, f: number, seed: number) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  // night skyline backdrop
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#1b2a6b");
  g.addColorStop(1, "#5a2a7a");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#121a40";
  for (let i = 0; i < 9; i++) {
    const bw = w / 9;
    const bh = h * (0.25 + hash(i + 3) * 0.35);
    ctx.fillRect(x + i * bw, y + h * 0.7 - bh, bw * 0.9, bh);
  }
  ctx.fillStyle = "rgba(255,230,140,0.9)";
  for (let i = 0; i < 30; i++) {
    if (hash(i + seed + Math.floor(f / 10)) > 0.4) {
      ctx.fillRect(x + hash(i) * w, y + h * (0.25 + hash(i + 7) * 0.4), Math.max(1, w * 0.012), Math.max(1, h * 0.02));
    }
  }
  // desk + two figures
  ctx.fillStyle = "#6b3f1f";
  ctx.fillRect(x + w * 0.52, y + h * 0.66, w * 0.42, h * 0.34);
  ctx.fillStyle = "#2b2b38";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.72, y + h * 0.5, w * 0.07, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + w * 0.64, y + h * 0.58, w * 0.16, h * 0.12);
  ctx.fillStyle = "#e9e3d8";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.3, y + h * 0.52, w * 0.075, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1e2440";
  ctx.fillRect(x + w * 0.2, y + h * 0.62, w * 0.2, h * 0.38);
  // raised VHS
  ctx.fillStyle = "#111";
  ctx.fillRect(x + w * 0.36, y + h * 0.2 + Math.sin(f * 0.3 + seed) * h * 0.02, w * 0.14, h * 0.1);
  ctx.restore();
};

export const TVGrid: React.FC<{ frame: number; steps: number[] }> = ({ frame, steps }) => {
  const level = steps.filter((s) => frame >= s).length; // 0..3
  const n = [1, 2, 4, 8][level];
  const lastStep = level > 0 ? steps[level - 1] : 0;
  const pop = level > 0 ? popIn(frame - lastStep, 11) : 1;
  return (
    <AbsoluteFill style={{ background: "#07060d", overflow: "hidden" }}>
      <FrameCanvas
        w={1080}
        h={1920}
        frame={frame}
        style={{ position: "absolute", inset: 0 }}
        draw={(ctx, w, h, f) => {
          const pad = 40;
          const gw = w - pad * 2;
          const cell = gw / n;
          const rows = Math.ceil((h - 520) / cell) + 1;
          const visRows = n === 1 ? 1 : Math.min(rows, Math.round(n * 1.6));
          const startY = n === 1 ? 560 : (h - visRows * cell) / 2 - 80;
          for (let r = 0; r < visRows; r++) {
            for (let c = 0; c < n; c++) {
              const idx = r * n + c;
              const sc = idx === 0 ? 1 : 0.6 + 0.4 * pop;
              const cx = pad + c * cell + cell / 2;
              const cy = startY + r * cell * 0.85 + cell * 0.42;
              const tw = cell * 0.92 * sc;
              const th = tw * 0.78;
              const x = cx - tw / 2;
              const y = cy - th / 2;
              // cabinet
              ctx.fillStyle = hash(idx + 5) > 0.5 ? "#4b3a2c" : "#3a3540";
              ctx.strokeStyle = INK;
              ctx.lineWidth = Math.max(2, tw * 0.025);
              ctx.beginPath();
              ctx.roundRect(x, y, tw, th, tw * 0.08);
              ctx.fill();
              ctx.stroke();
              const sx = x + tw * 0.07;
              const sy = y + th * 0.08;
              const sw = tw * 0.68;
              const sh = th * 0.8;
              drawStudioPicture(ctx, sx, sy, sw, sh, f, idx);
              // CRT glow + scanlines
              ctx.fillStyle = "rgba(170,200,255,0.12)";
              ctx.fillRect(sx, sy, sw, sh);
              ctx.strokeStyle = INK;
              ctx.strokeRect(sx, sy, sw, sh);
              // knobs
              ctx.fillStyle = "#c9b9a0";
              for (let k = 0; k < 2; k++) {
                ctx.beginPath();
                ctx.arc(x + tw * 0.87, y + th * (0.3 + k * 0.3), tw * 0.045, 0, Math.PI * 2);
                ctx.fill();
              }
              // room glow
              const gl = ctx.createRadialGradient(cx, cy, tw * 0.2, cx, cy, tw * 0.9);
              gl.addColorStop(0, "rgba(120,150,255,0.10)");
              gl.addColorStop(1, "rgba(120,150,255,0)");
              ctx.fillStyle = gl;
              ctx.fillRect(cx - tw, cy - tw, tw * 2, tw * 2);
            }
          }
          // scanlines over everything
          ctx.fillStyle = "rgba(0,0,0,0.18)";
          for (let yy = 0; yy < h; yy += 6) {
            ctx.fillRect(0, yy, w, 2);
          }
        }}
      />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ infomercial banner
export const CallNow: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < 0) {
    return null;
  }
  const a = popIn(frame, 10);
  const blink = Math.floor(frame / 8) % 2 === 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 250,
          scale: String(a),
          rotate: "-4deg",
          background: blink ? "linear-gradient(180deg,#ff4fa3,#d81b7a)" : "linear-gradient(180deg,#ffe14f,#f5a300)",
          border: `10px solid ${INK}`,
          borderRadius: 28,
          padding: "8px 46px 16px",
          textAlign: "center",
          boxShadow: "0 14px 0 rgba(10,6,14,0.55)",
        }}
      >
        <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 116, color: "white", WebkitTextStroke: `14px ${INK}`, paintOrder: "stroke fill", lineHeight: 1.05 }}>CALL NOW!</div>
        <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 40, color: INK, letterSpacing: 2 }}>OPERATORS ARE STANDING BY</div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ CRT overlay for the studio shot (tape playing)
export const TapeOverlay: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.10) 0px, rgba(0,0,0,0.10) 2px, transparent 2px, transparent 6px)" }} />
    <div style={{ position: "absolute", top: 230, left: 70, fontFamily: MONO, fontWeight: 800, fontSize: 52, color: "white", textShadow: "0 0 10px rgba(255,255,255,0.7), 0 3px 0 #000", opacity: Math.floor(frame / 15) % 2 === 0 ? 1 : 0.35 }}>
      ▶ PLAY
    </div>
  </AbsoluteFill>
);
