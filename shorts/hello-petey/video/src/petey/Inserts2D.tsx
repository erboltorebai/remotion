import { loadFont } from "@remotion/fonts";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, spring, staticFile } from "remotion";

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

// A per-frame Canvas2D layer (sized in design px, drawn at 2x).
const FrameCanvas: React.FC<{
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

// ------------------------------------------------------------------ CCTV
// Wrap a 3D shot: desaturated green-grey, noise, scanlines, REC, timestamp.
export const CctvOverlay: React.FC<{ frame: number; absFrame: number; cam: string; children: React.ReactNode }> = ({
  frame,
  absFrame,
  cam,
  children,
}) => {
  const sec = 47 * 60 + 12 + Math.floor(absFrame / 30);
  const mm = String(Math.floor(sec / 60) % 60).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  const recOn = Math.floor(frame / 15) % 2 === 0;
  const jitter = hash(frame) < 0.08 ? (hash(frame + 3) - 0.5) * 14 : 0;
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          filter: "grayscale(0.85) sepia(0.25) hue-rotate(40deg) contrast(1.25) brightness(1.05) blur(0.6px)",
          translate: `${jitter}px 0px`,
          scale: "1.04",
        }}
      >
        {children}
      </AbsoluteFill>
      {/* noise */}
      <FrameCanvas
        w={270}
        h={480}
        frame={frame}
        style={{ position: "absolute", inset: 0, width: 1080, height: 1920, imageRendering: "pixelated", opacity: 0.22, mixBlendMode: "screen" }}
        draw={(ctx, w, h, f) => {
          const img = ctx.createImageData(w * 2, h * 2);
          let seed = f * 9973 + 1;
          for (let i = 0; i < img.data.length; i += 4) {
            seed = (seed * 16807) % 2147483647;
            const v = (seed % 255) | 0;
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 255;
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.putImageData(img, 0, 0);
        }}
      />
      {/* scanlines + rolling bar */}
      <AbsoluteFill
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 2px, transparent 2px, transparent 6px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          height: 260,
          top: ((frame * 23) % 2400) - 300,
          background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.07), transparent)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)" }} />
      {/* HUD */}
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", justifyContent: "space-between", fontFamily: "monospace", fontWeight: 700, fontSize: 46, color: "#e8f2e8", textShadow: "0 0 8px rgba(200,255,200,0.6)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ width: 34, height: 34, borderRadius: 17, background: "#ff2a2a", opacity: recOn ? 1 : 0.15, boxShadow: "0 0 18px #ff2a2a" }} />
          REC
        </span>
        <span>{cam}</span>
      </div>
      <div style={{ position: "absolute", bottom: 150, left: 70, fontFamily: "monospace", fontWeight: 700, fontSize: 44, color: "#e8f2e8", textShadow: "0 0 8px rgba(200,255,200,0.6)" }}>
        04-19-1995&nbsp;&nbsp;10:{mm}:{ss} AM
      </div>
      {/* corner brackets */}
      {[
        { top: 230, left: 60, b: "borderTop borderLeft" },
        { top: 230, right: 60, b: "borderTop borderRight" },
        { bottom: 230, left: 60, b: "borderBottom borderLeft" },
        { bottom: 230, right: 60, b: "borderBottom borderRight" },
      ].map((c, i) => {
        const st: React.CSSProperties = { position: "absolute", width: 90, height: 90 };
        if (c.top !== undefined) st.top = c.top;
        if (c.bottom !== undefined) st.bottom = c.bottom;
        if (c.left !== undefined) st.left = c.left;
        if (c.right !== undefined) st.right = c.right;
        for (const k of c.b.split(" ")) {
          (st as Record<string, string>)[k] = "6px solid rgba(230,255,230,0.8)";
        }
        return <div key={i} style={st} />;
      })}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Invisible ink
// Paper held over a candle: hidden lemon-juice writing browns into view.
export const InkPaper: React.FC<{ frame: number; revealAt: number }> = ({ frame, revealAt }) => {
  const reveal = smooth((frame - revealAt) / 26);
  const p = smooth(frame / 74);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 70%, #5a3418 0%, #1c0f08 70%)", overflow: "hidden" }}>
      <FrameCanvas
        w={1080}
        h={1920}
        frame={frame}
        style={{ position: "absolute", inset: 0, scale: String(1 + 0.08 * p) }}
        draw={(ctx, W, H, f) => {
          // candle
          const cx = W / 2;
          const baseY = H * 0.93;
          ctx.fillStyle = "#f4ead2";
          ctx.strokeStyle = "#241726";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.roundRect(cx - 70, baseY - 240, 140, 330, 18);
          ctx.fill();
          ctx.stroke();
          const fl = Math.sin(f * 0.9) * 6 + Math.sin(f * 2.3) * 3;
          const g = ctx.createRadialGradient(cx, baseY - 330, 10, cx, baseY - 330, 420);
          g.addColorStop(0, "rgba(255,200,90,0.75)");
          g.addColorStop(1, "rgba(255,140,40,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#ffcf4a";
          ctx.beginPath();
          ctx.moveTo(cx + fl * 0.4, baseY - 420);
          ctx.quadraticCurveTo(cx + 48, baseY - 300, cx, baseY - 250);
          ctx.quadraticCurveTo(cx - 48, baseY - 300, cx + fl * 0.4, baseY - 420);
          ctx.fill();
          ctx.fillStyle = "#fff4c0";
          ctx.beginPath();
          ctx.ellipse(cx, baseY - 290, 16, 34, 0, 0, Math.PI * 2);
          ctx.fill();
          // paper
          ctx.save();
          ctx.translate(W / 2, H * 0.38 + Math.sin(f / 12) * 6);
          ctx.rotate(-0.04 + Math.sin(f / 20) * 0.01);
          const pw = 860;
          const ph = 700;
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 40;
          ctx.fillStyle = "#f7f0dc";
          ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
          ctx.shadowBlur = 0;
          // heat glow from below
          const hg = ctx.createLinearGradient(0, ph / 2, 0, -ph / 2);
          hg.addColorStop(0, `rgba(255,170,60,${0.35 + 0.25 * reveal})`);
          hg.addColorStop(0.6, "rgba(255,170,60,0)");
          ctx.fillStyle = hg;
          ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
          ctx.strokeStyle = "#241726";
          ctx.lineWidth = 10;
          ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
          // ruled lines
          ctx.strokeStyle = "rgba(90,140,200,0.35)";
          ctx.lineWidth = 3;
          for (let y = -ph / 2 + 110; y < ph / 2; y += 80) {
            ctx.beginPath();
            ctx.moveTo(-pw / 2 + 30, y);
            ctx.lineTo(pw / 2 - 30, y);
            ctx.stroke();
          }
          // hidden writing: appears bottom-up (closest to flame first)
          ctx.font = "italic 900 118px Nunito";
          ctx.textAlign = "center";
          const lines = ["SECRET", "MESSAGE!"];
          lines.forEach((t, i) => {
            const y = -60 + i * 170;
            const local = clamp01(reveal * 1.6 - (1 - i) * 0.45);
            ctx.fillStyle = `rgba(120,64,20,${local * 0.92})`;
            ctx.fillText(t, 0, y);
          });
          ctx.restore();
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.6) 100%)" }} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Polaroid
const drawCeilingPhoto = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  // a plain ceiling with a dome lamp, slightly blurred and overexposed: no face anywhere
  const g = ctx.createRadialGradient(w * 0.55, h * 0.42, 10, w * 0.55, h * 0.42, w);
  g.addColorStop(0, "#fffbe8");
  g.addColorStop(0.25, "#f1e6c6");
  g.addColorStop(1, "#b9ab8a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // popcorn ceiling dots
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(140,120,90,${0.08 + hash(i) * 0.12})`;
    ctx.beginPath();
    ctx.arc(hash(i + 1) * w, hash(i + 2) * h, 2 + hash(i + 3) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // ceiling corner line
  ctx.strokeStyle = "rgba(120,100,70,0.5)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.9);
  ctx.lineTo(w * 0.25, h * 0.78);
  ctx.lineTo(w, h * 0.86);
  ctx.stroke();
  // lamp
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(255,240,200,1)";
  ctx.shadowBlur = 60;
  ctx.beginPath();
  ctx.ellipse(w * 0.55, h * 0.42, w * 0.2, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(160,130,80,0.7)";
  ctx.lineWidth = 5;
  ctx.stroke();
  // blurry thumb in the corner
  const t = ctx.createRadialGradient(w * 0.05, h * 0.95, 10, w * 0.05, h * 0.95, w * 0.35);
  t.addColorStop(0, "rgba(110,70,50,0.85)");
  t.addColorStop(1, "rgba(110,70,50,0)");
  ctx.fillStyle = t;
  ctx.fillRect(0, 0, w, h);
};

export const PolaroidInsert: React.FC<{ frame: number; developFrom: number; fps: number }> = ({ frame, developFrom, fps }) => {
  const dev = smooth((frame - developFrom) / 40);
  const inS = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const shake = frame < developFrom + 30 ? Math.sin(frame * 1.7) * 10 * (1 - dev) : 0;
  const p = smooth(frame / 77);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #6a4a2a 0%, #24160c 75%)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <div
        style={{
          width: 760,
          height: 900,
          background: "#fbfaf5",
          border: "10px solid #241726",
          borderRadius: 14,
          boxShadow: "0 40px 100px rgba(0,0,0,0.6)",
          padding: "52px 52px 0",
          boxSizing: "border-box",
          translate: `${shake}px ${-160 + (1 - inS) * 500}px`,
          rotate: `${-5 + shake * 0.2}deg`,
          scale: String(1 + 0.1 * p),
        }}
      >
        <div style={{ position: "relative", width: "100%", height: 640, overflow: "hidden", border: "6px solid #241726", background: "#1d2622" }}>
          <FrameCanvas
            w={644}
            h={628}
            frame={Math.round(dev * 20)}
            style={{ position: "absolute", inset: 0, opacity: dev, filter: `blur(${(1 - dev) * 8 + 1.2}px) saturate(${0.6 + 0.4 * dev})` }}
            draw={(ctx, w, h) => drawCeilingPhoto(ctx, w, h)}
          />
          <div style={{ position: "absolute", inset: 0, background: `rgba(30,50,45,${0.85 * (1 - dev)})` }} />
        </div>
        <div style={{ fontFamily: "Caveat", fontSize: 70, color: "#2a3a8a", textAlign: "center", marginTop: 40, opacity: dev, rotate: "-3deg" }}>
          invisible!! ✓
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ TV news
// A CRT TV in a dark living room; `screen` is rendered inside the tube.
export const NewsTV: React.FC<{ frame: number; screen: React.ReactNode }> = ({ frame, screen }) => {
  const p = smooth(frame / 88);
  const flick = 0.92 + 0.08 * hash(Math.floor(frame / 2));
  const lower = smooth((frame - 18) / 10);
  const SW = 900;
  const SH = 680;
  return (
    <AbsoluteFill style={{ background: "#07060d", overflow: "hidden" }}>
      {/* room glow */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, rgba(120,150,255,${0.32 * flick}) 0%, rgba(0,0,0,0) 55%)` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", scale: String(1 + 0.12 * p) }}>
        {/* cabinet */}
        <div
          style={{
            position: "relative",
            width: SW + 150,
            height: SH + 230,
            background: "linear-gradient(180deg,#4b3a2c,#2e2219)",
            border: "12px solid #120c10",
            borderRadius: 60,
            boxShadow: "0 30px 90px rgba(0,0,0,0.8)",
            translate: "0px -120px",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 55,
              top: 50,
              width: SW,
              height: SH,
              borderRadius: 90,
              overflow: "hidden",
              background: "#000",
              border: "10px solid #120c10",
              boxShadow: "inset 0 0 80px rgba(0,0,0,0.9)",
            }}
          >
            {/* screen content scaled from a 1080x1920 render: show a 1080x816 crop around the face */}
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", scale: String(SW / 1080), translate: `0px ${-420 * (SW / 1080)}px` }}>
              {screen}
            </div>
            {/* lower third */}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, translate: `${(1 - lower) * -SW}px 0px` }}>
              <div style={{ display: "inline-block", background: "#d21f2a", color: "white", fontFamily: "Nunito", fontWeight: 1000, fontSize: 34, padding: "6px 22px", letterSpacing: 2 }}>BREAKING NEWS</div>
              <div style={{ background: "rgba(10,20,60,0.92)", color: "white", fontFamily: "Nunito", fontWeight: 900, fontSize: 44, padding: "10px 22px" }}>BANK ROBBER — NO MASK!</div>
            </div>
            <div style={{ position: "absolute", top: 34, right: 40, color: "white", fontFamily: "Nunito", fontWeight: 1000, fontSize: 40, textShadow: "0 2px 6px #000", opacity: 0.9 }}>11:00</div>
            {/* CRT lines, glare, flicker */}
            <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 2px, transparent 2px, transparent 5px)" }} />
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 40%)", opacity: flick }} />
            <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 120px rgba(0,0,0,0.85)" }} />
          </div>
          {/* knobs + speaker */}
          <div style={{ position: "absolute", left: 55, right: 55, bottom: 30, height: 110, display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ flex: 1, height: 70, borderRadius: 12, backgroundImage: "repeating-linear-gradient(90deg,#1a120e 0 8px,#3a2b20 8px 16px)" }} />
            {[0, 1].map((i) => (
              <div key={i} style={{ width: 74, height: 74, borderRadius: 37, background: "#c9b9a0", border: "8px solid #120c10" }} />
            ))}
          </div>
        </div>
      </AbsoluteFill>
      {/* couch silhouette foreground */}
      <div style={{ position: "absolute", left: -80, right: -80, bottom: -60, height: 380, background: "#0d0a12", borderRadius: "200px 200px 0 0", boxShadow: `0 -10px 60px rgba(120,150,255,${0.2 * flick})` }} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Dunning-Kruger graph
export const DKGraph: React.FC<{ frame: number; drawFrom: number; peakAt: number; fps: number }> = ({ frame, drawFrom, peakAt, fps }) => {
  const draw = clamp01((frame - drawFrom) / 80);
  const pop = spring({ frame: frame - peakAt, fps, config: { damping: 11, stiffness: 170 } });
  const p = smooth(frame / 150);
  // curve in graph space (0..1)
  const curve = (x: number) => {
    // high early peak, valley, slow rise
    const peak = 0.92 * Math.exp(-Math.pow((x - 0.15) / 0.12, 2));
    const rise = 0.12 + 0.62 * smooth((x - 0.35) / 0.65);
    return Math.max(peak, rise * (x > 0.28 ? 1 : 0.4 + x * 2));
  };
  const GX = 140;
  const GY = 330;
  const GW = 820;
  const GH = 820;
  const toS = (x: number, y: number): [number, number] => [GX + x * GW, GY + GH - y * GH];
  return (
    <AbsoluteFill style={{ background: "#2f4a3c", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.08), rgba(0,0,0,0.45) 100%)" }} />
      <AbsoluteFill style={{ scale: String(1 + 0.05 * p) }}>
        <FrameCanvas
          w={1080}
          h={1920}
          frame={frame}
          style={{ position: "absolute", inset: 0 }}
          draw={(ctx) => {
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "rgba(245,245,235,0.92)";
            ctx.lineWidth = 12;
            // axes
            ctx.beginPath();
            ctx.moveTo(GX, GY - 40);
            ctx.lineTo(GX, GY + GH);
            ctx.lineTo(GX + GW + 30, GY + GH);
            ctx.stroke();
            ctx.fillStyle = "rgba(245,245,235,0.95)";
            ctx.font = "900 58px Nunito";
            ctx.textAlign = "center";
            ctx.fillText("HOW MUCH YOU KNOW →", GX + GW / 2, GY + GH + 90);
            ctx.save();
            ctx.translate(GX - 50, GY + GH / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.fillText("HOW SURE YOU ARE →", 0, 0);
            ctx.restore();
            // curve
            ctx.strokeStyle = "#ffd84a";
            ctx.lineWidth = 16;
            ctx.shadowColor = "rgba(255,216,74,0.6)";
            ctx.shadowBlur = 20;
            ctx.beginPath();
            const N = 140;
            for (let i = 0; i <= N * draw; i++) {
              const x = i / N;
              const [sx, sy] = toS(x, curve(x));
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
          }}
        />
        {/* lemon guy on the peak */}
        {(() => {
          const [px, py] = toS(0.15, curve(0.15));
          return (
            <div
              style={{
                position: "absolute",
                left: px - 95,
                top: py - 200,
                width: 190,
                height: 190,
                scale: String(Math.max(0, pop)),
                transformOrigin: "50% 100%",
              }}
            >
              <svg width={190} height={190} viewBox="0 0 190 190">
                <ellipse cx={95} cy={100} rx={80} ry={64} fill="#ffe14a" stroke="#241726" strokeWidth={8} />
                <ellipse cx={18} cy={100} rx={12} ry={9} fill="#ffe14a" stroke="#241726" strokeWidth={6} />
                <ellipse cx={172} cy={100} rx={12} ry={9} fill="#ffe14a" stroke="#241726" strokeWidth={6} />
                <rect x={45} y={72} width={44} height={26} rx={8} fill="#241726" />
                <rect x={101} y={72} width={44} height={26} rx={8} fill="#241726" />
                <line x1={89} y1={82} x2={101} y2={82} stroke="#241726" strokeWidth={6} />
                <path d="M65 118 Q95 145 125 118" stroke="#241726" strokeWidth={8} fill="none" strokeLinecap="round" />
                <path d="M95 36 q8 -20 26 -22" stroke="#3f8a3a" strokeWidth={8} fill="none" strokeLinecap="round" />
              </svg>
            </div>
          );
        })()}
        {/* "you are here" tag at peak */}
        {(() => {
          const [px, py] = toS(0.15, curve(0.15));
          const a = clamp01((frame - peakAt - 8) / 8);
          return (
            <div style={{ position: "absolute", left: px + 90, top: py - 210, opacity: a, fontFamily: "Caveat", fontWeight: 700, fontSize: 84, color: "#ffffff", rotate: "-6deg", whiteSpace: "nowrap" }}>
              ← 100% sure!
            </div>
          );
        })()}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

