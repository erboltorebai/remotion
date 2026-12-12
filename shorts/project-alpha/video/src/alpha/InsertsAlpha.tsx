import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile } from "remotion";

loadFont({ family: "Caveat", url: staticFile("fonts/Caveat.woff2"), weight: "400 700" });
loadFont({ family: "Nunito", url: staticFile("fonts/Nunito.woff2"), weight: "200 1000" });

// 2D inserts for "The Fake Psychics". Every prop `frame` is the LOCAL frame of the shot.
const INK = "#241726";
const PAPER = "#f7f0dc";
const YELLOW = "#FFD84A";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const ramp = (f: number, a: number, b: number, ease = Easing.out(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], { easing: ease, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const slamScale = (f: number, at: number, from = 2.4) => {
  const t = f - at;
  if (t < 0) {
    return from;
  }
  if (t < 4) {
    return from + (1 - from) * (t / 4);
  }
  return 1 + Math.exp(-(t - 4) / 2.5) * Math.sin((t - 4) * 1.3) * 0.08;
};
// Camera shake after an impact.
const shake = (f: number, at: number, amp = 18) => {
  const t = f - at;
  if (t < 0 || t > 10) {
    return [0, 0];
  }
  const k = amp * (1 - t / 10);
  return [(hash(t + at) - 0.5) * 2 * k, (hash(t + at + 7) - 0.5) * 2 * k];
};

const Vignette: React.FC<{ a?: number }> = ({ a = 0.6 }) => (
  <AbsoluteFill
    style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${a}) 100%)`, pointerEvents: "none" }}
  />
);

// Grey "text" lines for newspaper / report columns.
const TextLines: React.FC<{ n: number; seed: number; color?: string; h?: number; gap?: number }> = ({
  n,
  seed,
  color = "rgba(36,23,38,0.55)",
  h = 10,
  gap = 12,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap }}>
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} style={{ height: h, borderRadius: 3, background: color, width: `${i === n - 1 ? 40 + hash(seed + i) * 30 : 82 + hash(seed + i) * 18}%` }} />
    ))}
  </div>
);

// ------------------------------------------------------------------ s03 newspaper
export const NewspaperInsert: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const spin = ramp(frame, 0, 16, Easing.out(Easing.back(1.3)));
  const push = smooth(frame / duration);
  const rot = (1 - spin) * 540 - 4;
  const scale = (0.08 + spin * 0.92) * (1 + push * 0.14);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #8a5a34 0%, #4a2b17 70%, #2a160b 100%)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {/* desk grain */}
      <AbsoluteFill style={{ opacity: 0.25, backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.25) 0px, transparent 3px, transparent 38px)" }} />
      <div
        style={{
          width: 900,
          height: 1260,
          background: "#efe6cc",
          border: `8px solid ${INK}`,
          borderRadius: 6,
          boxShadow: "0 40px 90px rgba(0,0,0,0.6)",
          rotate: `${rot}deg`,
          scale: String(scale),
          translate: `0px ${-60 + push * -40}px`,
          padding: "40px 46px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontWeight: 700, fontSize: 70, color: INK, textAlign: "center", letterSpacing: 1, borderBottom: `6px double ${INK}`, paddingBottom: 10 }}>
          The Evening Star
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Nunito", fontWeight: 800, fontSize: 26, color: INK, borderBottom: `3px solid ${INK}`, paddingBottom: 6 }}>
          <span>ST. LOUIS</span>
          <span>1979</span>
          <span>25¢</span>
        </div>
        <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 118, lineHeight: 0.98, color: INK, textAlign: "center", textTransform: "uppercase", marginTop: 6 }}>
          $500,000 to hunt for <span style={{ color: "#b3261e" }}>psychics</span>
        </div>
        <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontStyle: "italic", fontSize: 38, color: INK, textAlign: "center" }}>
          Millionaire funds university "mind power" lab
        </div>
        <div style={{ display: "flex", gap: 26, marginTop: 8, flex: 1 }}>
          {/* illustration: crystal ball + bent spoon */}
          <div style={{ width: 380, height: 360, border: `5px solid ${INK}`, background: "#e2d6b4", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 70, top: 50, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #ffffff 0%, #c9b6ff 25%, #6c4ab8 75%, #3a2470 100%)", border: `5px solid ${INK}` }} />
            <div style={{ position: "absolute", left: 95, top: 280, width: 190, height: 50, background: "#7a4a22", border: `5px solid ${INK}`, borderRadius: 8 }} />
            {/* spoon */}
            <div style={{ position: "absolute", right: 22, top: 40, width: 16, height: 150, background: "#9aa3ad", border: `4px solid ${INK}`, borderRadius: 8, rotate: "18deg", transformOrigin: "bottom" }} />
            <div style={{ position: "absolute", right: 6, top: 170, width: 16, height: 120, background: "#9aa3ad", border: `4px solid ${INK}`, borderRadius: 8, rotate: "-40deg" }} />
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22 }}>
            <TextLines n={9} seed={3} />
            <TextLines n={6} seed={9} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 26 }}>
          <div style={{ flex: 1 }}>
            <TextLines n={6} seed={21} />
          </div>
          <div style={{ flex: 1 }}>
            <TextLines n={6} seed={31} />
          </div>
        </div>
      </div>
      <Vignette a={0.5} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ s12 ghost Polaroid
export const GhostPolaroid: React.FC<{ frame: number; duration: number; ghostAt: number }> = ({ frame, duration, ghostAt }) => {
  const dev = ramp(frame, 0, 18, Easing.inOut(Easing.quad));
  const ghost = ramp(frame, ghostAt, ghostAt + 10);
  const push = smooth(frame / duration);
  const wob = Math.sin(frame / 5) * 10;
  const [sx, sy] = shake(frame, ghostAt, 10);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #2c3b6b 0%, #141a33 65%, #090b17 100%)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <div
        style={{
          width: 760,
          height: 900,
          background: "#fbfaf4",
          border: `8px solid ${INK}`,
          borderRadius: 10,
          boxShadow: "0 40px 90px rgba(0,0,0,0.65)",
          rotate: `${-5 + push * 3}deg`,
          scale: String(1 + push * 0.12),
          translate: `${sx}px ${sy - 120}px`,
          padding: "46px 46px 0 46px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ width: 652, height: 652, border: `5px solid ${INK}`, position: "relative", overflow: "hidden", background: "#1a1410" }}>
          {/* developed photo: lab wall, table, a chair */}
          <div style={{ position: "absolute", inset: 0, opacity: dev }}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #9a6a3e 0%, #7d5230 62%, #5a3a22 62%, #4a2f1b 100%)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 400, backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, transparent 2px, transparent 60px)" }} />
            {/* oscilloscope */}
            <div style={{ position: "absolute", left: 40, top: 170, width: 150, height: 120, background: "#d9cfb3", border: `4px solid ${INK}`, borderRadius: 8 }}>
              <div style={{ margin: 14, height: 70, background: "#123a24", border: `3px solid ${INK}`, borderRadius: 6 }} />
            </div>
            {/* table */}
            <div style={{ position: "absolute", left: 230, top: 440, width: 380, height: 40, background: "#f1ede2", border: `4px solid ${INK}` }} />
            <div style={{ position: "absolute", left: 250, top: 480, width: 18, height: 170, background: "#cfc8b8", border: `3px solid ${INK}` }} />
            <div style={{ position: "absolute", left: 570, top: 480, width: 18, height: 170, background: "#cfc8b8", border: `3px solid ${INK}` }} />
            {/* sepia + flash falloff */}
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 45%, rgba(255,240,200,0.35) 0%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
          </div>
          {/* the ghost */}
          <div
            style={{
              position: "absolute",
              left: 210,
              top: 90,
              width: 260,
              height: 360,
              opacity: ghost * 0.85,
              translate: `${wob}px ${Math.sin(frame / 7) * 8}px`,
              scale: String(0.8 + ghost * 0.2),
              filter: "blur(2px)",
            }}
          >
            <div style={{ position: "absolute", inset: 0, borderRadius: "130px 130px 40px 40px", background: "radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.95) 0%, rgba(220,235,255,0.7) 55%, rgba(200,220,255,0) 100%)" }} />
            <div style={{ position: "absolute", left: 66, top: 110, width: 40, height: 60, borderRadius: "50%", background: "#1d1830" }} />
            <div style={{ position: "absolute", left: 154, top: 110, width: 40, height: 60, borderRadius: "50%", background: "#1d1830" }} />
            <div style={{ position: "absolute", left: 104, top: 200, width: 52, height: 64, borderRadius: "50%", background: "#1d1830" }} />
          </div>
          {/* undeveloped chemistry */}
          <div style={{ position: "absolute", inset: 0, background: "#3b3a33", opacity: 1 - dev }} />
        </div>
        <div style={{ fontFamily: "Caveat", fontWeight: 700, fontSize: 76, color: "#2a3a8a", textAlign: "center", marginTop: 34, rotate: "-3deg", opacity: ramp(frame, ghostAt + 6, ghostAt + 16) }}>
          Test #12... a GHOST?!
        </div>
      </div>
      <Vignette a={0.55} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ s14 lab report + years
const STAMP_ROWS = ["METAL BENDING", "FUSE TEST", "PSYCHIC PHOTO", "MIND READING"];
export const LabReport: React.FC<{ frame: number; duration: number; stampAt: number }> = ({ frame, duration, stampAt }) => {
  const push = smooth(frame / duration);
  const years = [1979, 1980, 1981, 1982];
  const yi = Math.min(3, Math.floor(clamp01(frame / (duration - 10)) * 4));
  const flip = (frame / ((duration - 10) / 4)) % 1;
  const stamps = STAMP_ROWS.map((_, i) => stampAt + i * 13);
  const lastStamp = [...stamps].reverse().find((s) => frame >= s) ?? -99;
  const [sx, sy] = shake(frame, lastStamp, 12);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #3f7a6e 0%, #1f4440 70%, #11261f 100%)", alignItems: "center", overflow: "hidden" }}>
      {/* tear-off calendar */}
      <div style={{ position: "absolute", top: 120, width: 520, height: 300, translate: `${sx * 0.4}px 0px` }}>
        <div style={{ position: "absolute", inset: 0, background: "#fff", border: `8px solid ${INK}`, borderRadius: 18, boxShadow: "0 20px 50px rgba(0,0,0,0.45)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 70, background: "#d23a2a", borderBottom: `6px solid ${INK}`, borderRadius: "12px 12px 0 0", color: "#fff", fontFamily: "Nunito", fontWeight: 1000, fontSize: 40, textAlign: "center", lineHeight: "70px", letterSpacing: 4 }}>
          YEAR
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Nunito", fontWeight: 1000, fontSize: 170, color: INK }}>
          {years[yi]}
        </div>
        {/* the page tearing away */}
        {yi < 3 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 70,
              bottom: 0,
              background: "#fff",
              border: `6px solid ${INK}`,
              transformOrigin: "50% 0%",
              rotate: `${flip > 0.7 ? (flip - 0.7) * 120 : 0}deg`,
              translate: `${flip > 0.7 ? (flip - 0.7) * 600 : 0}px ${flip > 0.7 ? (flip - 0.7) * 900 : 0}px`,
              opacity: flip > 0.7 ? 1 - (flip - 0.7) * 2 : 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Nunito",
              fontWeight: 1000,
              fontSize: 170,
              color: INK,
            }}
          >
            {years[yi]}
          </div>
        ) : null}
      </div>
      {/* clipboard */}
      <div
        style={{
          position: "absolute",
          top: 500,
          width: 860,
          height: 1150,
          background: "#9a6a3c",
          border: `8px solid ${INK}`,
          borderRadius: 30,
          boxShadow: "0 40px 90px rgba(0,0,0,0.55)",
          rotate: `${2 - push * 2}deg`,
          scale: String(0.96 + push * 0.08),
          translate: `${sx}px ${sy}px`,
        }}
      >
        <div style={{ position: "absolute", left: 300, top: -34, width: 260, height: 80, background: "#c9ccd2", border: `7px solid ${INK}`, borderRadius: 16 }} />
        <div style={{ position: "absolute", left: 40, right: 40, top: 70, bottom: 40, background: PAPER, border: `5px solid ${INK}`, padding: "36px 44px", boxSizing: "border-box" }}>
          <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 52, color: INK, letterSpacing: 2 }}>LAB REPORT</div>
          <div style={{ fontFamily: "Nunito", fontWeight: 800, fontSize: 32, color: "rgba(36,23,38,0.75)", marginBottom: 28 }}>SUBJECTS: S.S. (17) &amp; M.E. (18)</div>
          {STAMP_ROWS.map((r, i) => {
            const on = frame >= stamps[i];
            const sc = slamScale(frame, stamps[i]);
            return (
              <div key={r} style={{ display: "flex", alignItems: "flex-start", paddingTop: 18, boxSizing: "border-box", height: 170, borderTop: "3px dashed rgba(36,23,38,0.35)", position: "relative" }}>
                <div style={{ fontFamily: "Nunito", fontWeight: 900, fontSize: 46, color: INK }}>{r}</div>
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: 74,
                    padding: "6px 18px",
                    border: "8px solid #c0261d",
                    borderRadius: 12,
                    color: "#c0261d",
                    fontFamily: "Nunito",
                    fontWeight: 1000,
                    fontSize: 44,
                    rotate: `${-8 + hash(i) * 6}deg`,
                    scale: String(sc),
                    opacity: on ? 0.92 : 0,
                    letterSpacing: 2,
                  }}
                >
                  CONFIRMED ✓
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Vignette a={0.5} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ s19 Randi's letter
const TIPS = ["1. Test ONE spoon at a time.", "2. Mark every object.", "3. Never leave them alone.", "4. Watch their HANDS.", "5. Ask a magician!"];
export const LetterInsert: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const inA = ramp(frame, 0, 8);
  const push = smooth(frame / duration);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #8e2f2f 0%, #511a1d 70%, #2a0c0f 100%)", alignItems: "center", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: 140,
          width: 900,
          height: 1240,
          background: PAPER,
          border: `8px solid ${INK}`,
          boxShadow: "0 40px 90px rgba(0,0,0,0.6)",
          rotate: `${-3 + push * 2}deg`,
          scale: String(0.98 + push * 0.12),
          translate: `0px ${(1 - inA) * 900 + push * 30}px`,
          transformOrigin: "50% 30%",
          padding: "70px 64px",
          boxSizing: "border-box",
          fontFamily: "'Courier 10 Pitch', 'Liberation Mono', 'DejaVu Sans Mono', monospace",
          color: INK,
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 24 }}>Dear Lab,</div>
        <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.05, marginBottom: 40, textDecoration: "underline" }}>HOW NOT TO GET FOOLED:</div>
        {TIPS.map((t, i) => {
          const a = ramp(frame, 6 + i * 6, 10 + i * 6);
          return (
            <div key={t} style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.25, marginBottom: 26, opacity: a, translate: `${(1 - a) * 30}px 0px` }}>
              {t}
            </div>
          );
        })}
        <div style={{ fontFamily: "Caveat", fontWeight: 700, fontSize: 92, marginTop: 40, color: "#2a3a8a", rotate: "-4deg", opacity: ramp(frame, 36, 44) }}>
          — James Randi
        </div>
      </div>
      <Vignette a={0.55} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ s29 the diploma
export const DiplomaInsert: React.FC<{ frame: number; duration: number; stampAt: number; bubbleAt: number }> = ({ frame, duration, stampAt, bubbleAt }) => {
  const push = smooth(frame / duration);
  const sc = slamScale(frame, stampAt, 3);
  const stamped = frame >= stampAt;
  const [sx, sy] = shake(frame, stampAt, 22);
  const bub = ramp(frame, bubbleAt, bubbleAt + 8, Easing.out(Easing.back(2)));
  const crack = ramp(frame, bubbleAt + 22, bubbleAt + 30);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #5a3b8e 0%, #2e1d52 70%, #150c2a 100%)", alignItems: "center", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: 330,
          width: 940,
          height: 720,
          background: "#6b3f1d",
          border: `10px solid ${INK}`,
          borderRadius: 10,
          padding: 34,
          boxSizing: "border-box",
          boxShadow: "0 40px 90px rgba(0,0,0,0.6)",
          rotate: `${-2 + push * 1.5}deg`,
          scale: String(0.97 + push * 0.08),
          translate: `${sx}px ${sy}px`,
        }}
      >
        <div style={{ width: "100%", height: "100%", background: "#fbf3da", border: `6px solid ${INK}`, boxSizing: "border-box", padding: "40px 50px", textAlign: "center", position: "relative" }}>
          <div style={{ position: "absolute", inset: 14, border: "4px double #b48a2a" }} />
          <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontWeight: 700, fontSize: 44, color: INK, letterSpacing: 6 }}>UNIVERSITY</div>
          <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontStyle: "italic", fontSize: 34, color: INK, marginTop: 16 }}>hereby confers the degree of</div>
          <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontWeight: 700, fontSize: 76, color: INK, marginTop: 14, lineHeight: 1.05 }}>Doctor of Philosophy</div>
          <div style={{ fontFamily: "Caveat", fontWeight: 700, fontSize: 70, color: "#2a3a8a", marginTop: 26 }}>Very Smart Scientist</div>
          {/* gold seal */}
          <div style={{ position: "absolute", right: 60, bottom: 50, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%, #ffe9a0, #d4a020 60%, #94680c)", border: `5px solid ${INK}` }} />
          {/* fool-proof badge */}
          <div style={{ position: "absolute", left: 50, bottom: 46, padding: "10px 22px", background: "#2f7d4f", color: "#fff", border: `5px solid ${INK}`, borderRadius: 14, fontFamily: "Nunito", fontWeight: 1000, fontSize: 40, rotate: "-6deg" }}>
            100% FOOL-PROOF
          </div>
          {/* crack across the glass at the end */}
          <svg width="100%" height="100%" viewBox="0 0 800 560" style={{ position: "absolute", inset: 0, opacity: crack }}>
            <path d="M560 40 L520 160 L590 230 L470 330 L520 420 L430 540" stroke="#fff" strokeWidth={8} fill="none" />
            <path d="M520 160 L420 190 M590 230 L700 260 M470 330 L360 350" stroke="#fff" strokeWidth={5} fill="none" />
          </svg>
        </div>
        {/* FOOLED stamp */}
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 220,
            padding: "8px 34px",
            border: "14px solid #d4201b",
            borderRadius: 20,
            color: "#d4201b",
            fontFamily: "Nunito",
            fontWeight: 1000,
            fontSize: 140,
            letterSpacing: 6,
            rotate: "-14deg",
            scale: String(sc),
            opacity: stamped ? 0.94 : 0,
            mixBlendMode: "multiply",
          }}
        >
          FOOLED!
        </div>
      </div>
      {/* speech bubble from the proud scientist (off screen) */}
      <div
        style={{
          position: "absolute",
          top: 1150,
          left: 130,
          right: 130,
          padding: "34px 40px",
          background: "#fff",
          border: `8px solid ${INK}`,
          borderRadius: 60,
          fontFamily: "Nunito",
          fontWeight: 1000,
          fontSize: 76,
          color: INK,
          textAlign: "center",
          scale: String(bub),
          opacity: clamp01(bub * 2),
          transformOrigin: "20% 100%",
          boxShadow: "0 16px 0 rgba(0,0,0,0.35)",
        }}
      >
        "I can't be fooled."
        <div style={{ position: "absolute", left: 120, bottom: -60, width: 0, height: 0, borderLeft: "30px solid transparent", borderRight: "30px solid transparent", borderTop: `60px solid ${INK}` }} />
      </div>
      <Vignette a={0.5} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ overlays on 3D shots
// Freeze-frame name tag ("STEVE, 17"). `frame` is local to the tag start.
export const NameTag: React.FC<{ frame: number; name: string; age: string; color: string; side: "left" | "right" }> = ({ frame, name, age, color, side }) => {
  const flash = 1 - ramp(frame, 0, 6);
  const sc = slamScale(frame, 1, 2.2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.7 }} />
      <div
        style={{
          position: "absolute",
          top: 300,
          [side]: 70,
          padding: "18px 44px 24px",
          background: color,
          border: `10px solid ${INK}`,
          borderRadius: 26,
          rotate: side === "left" ? "-6deg" : "6deg",
          scale: String(sc),
          opacity: frame >= 1 ? 1 : 0,
          boxShadow: "0 14px 0 rgba(20,16,26,0.55)",
          textAlign: "center",
        }}
      >
        <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 120, lineHeight: 1, color: "#fff", WebkitTextStroke: `14px ${INK}`, paintOrder: "stroke fill" }}>{name}</div>
        <div style={{ fontFamily: "Nunito", fontWeight: 1000, fontSize: 64, lineHeight: 1.1, color: INK }}>AGE {age}</div>
      </div>
    </AbsoluteFill>
  );
};

// Big year title ("1979"). `frame` is local to the title start.
export const YearTitle: React.FC<{ frame: number; year: string; top: number; hideAt: number }> = ({ frame, year, top, hideAt }) => {
  const a = ramp(frame, 0, 8, Easing.out(Easing.back(2.2)));
  const out = ramp(frame, hideAt, hideAt + 6);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: "Nunito",
          fontWeight: 1000,
          fontSize: 230,
          letterSpacing: 6,
          color: YELLOW,
          WebkitTextStroke: `26px ${INK}`,
          paintOrder: "stroke fill",
          textShadow: "0 14px 0 rgba(20,16,26,0.55)",
          scale: String(Math.max(0, a) * (1 - out * 0.3)),
          opacity: (frame >= 0 ? 1 : 0) * (1 - out),
          rotate: "-4deg",
        }}
      >
        {year}
      </div>
    </AbsoluteFill>
  );
};

// White flash (camera flashes, fuse pop). `frame` local; peaks at 0.
export const Flash: React.FC<{ frame: number; strength?: number; len?: number; color?: string }> = ({ frame, strength = 0.85, len = 7, color = "#ffffff" }) => {
  if (frame < 0 || frame > len) {
    return null;
  }
  return <AbsoluteFill style={{ background: color, opacity: strength * (1 - frame / len), pointerEvents: "none", mixBlendMode: "screen" }} />;
};

