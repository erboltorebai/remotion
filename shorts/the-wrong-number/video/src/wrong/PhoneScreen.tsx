import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";

// Full-screen phone insert: a toon smartphone held in two cartoon hands over a
// soft bokeh background. Everything is a pure function of the local frame.

export type Item =
  | { kind: "date"; text: string; at?: number }
  | { kind: "msg"; side: "out" | "in"; text: string; at?: number; delivered?: [number, number] }
  | { kind: "dots"; at: number };

const INK = "#241726";
const BLUE = "#2f86ff";
const GREY = "#3a3a40";

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

const Bubble: React.FC<{ side: "out" | "in"; children: React.ReactNode; pop: number; glow?: number }> = ({
  side,
  children,
  pop,
  glow = 0,
}) => {
  const out = side === "out";
  return (
    <div
      style={{
        alignSelf: out ? "flex-end" : "flex-start",
        maxWidth: "76%",
        background: out ? BLUE : GREY,
        color: "white",
        fontFamily: "Nunito",
        fontWeight: 700,
        fontSize: 46,
        lineHeight: 1.22,
        padding: "20px 32px 22px",
        borderRadius: 44,
        borderBottomRightRadius: out ? 12 : 44,
        borderBottomLeftRadius: out ? 44 : 12,
        transformOrigin: out ? "100% 100%" : "0% 100%",
        scale: String(0.55 + 0.45 * pop),
        opacity: Math.min(1, pop * 2.2),
        boxShadow: glow > 0 ? `0 0 ${90 * glow}px rgba(170,210,255,${0.8 * glow})` : "none",
      }}
    >
      {children}
    </div>
  );
};

export const PhoneScreen: React.FC<{
  frame: number; // local frame
  duration: number;
  fps: number;
  contact: string;
  avatar: string; // letter in the avatar circle
  items: Item[];
  typing?: { text: string; from: number; to: number; sendAt: number }[]; // text typed in the input field
  scroll?: [number, number, number, number]; // [fromFrame, toFrame, fromPx, toPx] content offset (px down)
  owner: "martha" | "leo";
  zoom?: [number, number]; // phone scale over the shot
  focusY?: number; // px the phone drifts up over the shot (to follow new bubbles)
  shake?: number; // 0..1 trembling hands
  clock: string;
  lightUp?: number; // frame when the screen flares (incoming message)
}> = ({
  frame,
  duration,
  fps,
  contact,
  avatar,
  items,
  typing = [],
  scroll,
  owner,
  zoom = [1, 1.06],
  focusY = 0,
  shake = 0,
  clock,
  lightUp,
}) => {
  const p = smooth(frame / duration);
  const s = zoom[0] + (zoom[1] - zoom[0]) * p;
  // deterministic tremble
  const tr = shake * (Math.sin(frame * 2.7) * 5 + Math.sin(frame * 4.3 + 1) * 3);
  const trR = shake * Math.sin(frame * 3.1 + 2) * 0.5;

  const bgA = owner === "martha" ? "rgba(255,170,90,0.55)" : "rgba(90,140,255,0.45)";
  const bgB = owner === "martha" ? "rgba(70,90,170,0.5)" : "rgba(255,120,170,0.25)";
  const base = owner === "martha" ? "#120d18" : "#080b18";

  // typing state
  let fieldText = "";
  let typingActive = false;
  for (const t of typing) {
    if (frame >= t.from && frame < t.sendAt) {
      const k = interpolate(frame, [t.from, t.to], [0, t.text.length], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      fieldText = t.text.slice(0, Math.floor(k));
      typingActive = frame < t.to;
    }
  }
  const showKeyboard = typing.length > 0;

  const scrollPx = scroll
    ? interpolate(frame, [scroll[0], scroll[1]], [scroll[2], scroll[3]], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: (x) => smooth(x),
      })
    : 0;

  const flare = lightUp !== undefined && frame >= lightUp ? Math.exp(-(frame - lightUp) / 9) : 0;

  // bokeh
  const bokeh = Array.from({ length: 14 }, (_, i) => {
    const r = (i * 97) % 100;
    const x = (i * 263) % 1080;
    const y = (i * 419) % 1920;
    return { x: x + Math.sin(frame / 40 + i) * 18, y: y + Math.cos(frame / 50 + i) * 14, r: 60 + r * 1.6, warm: i % 3 !== 0 };
  });

  const PHONE_W = 780;
  const PHONE_H = 1540;
  const KEYB_H = showKeyboard ? 520 : 0;

  return (
    <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
      {bokeh.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x - b.r,
            top: b.y - b.r,
            width: b.r * 2,
            height: b.r * 2,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${b.warm ? bgA : bgB} 0%, rgba(0,0,0,0) 70%)`,
            filter: "blur(6px)",
          }}
        />
      ))}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          scale: String(s),
          translate: `${tr}px ${110 - focusY * p + tr * 0.6}px`,
          perspective: 2400,
          rotate: `${-2 + trR}deg`,
        }}
      >
        {/* screen light spilling on the face/background */}
        <div
          style={{
            position: "absolute",
            width: 1400,
            height: 2000,
            background: `radial-gradient(ellipse at 50% 45%, rgba(120,170,255,${0.16 + flare * 0.25}) 0%, rgba(0,0,0,0) 60%)`,
          }}
        />
        <div
          style={{
            position: "relative",
            width: PHONE_W,
            height: PHONE_H,
            borderRadius: 120,
            background: "#1b1820",
            border: `14px solid ${INK}`,
            boxShadow: "0 40px 120px rgba(0,0,0,0.7)",
            padding: 22,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              borderRadius: 96,
              overflow: "hidden",
              background: "#000",
              filter: `brightness(${1 + flare * 0.35})`,
            }}
          >
            {/* status bar */}
            <div
              style={{
                position: "absolute",
                top: 34,
                left: 70,
                right: 70,
                display: "flex",
                justifyContent: "space-between",
                color: "white",
                fontFamily: "Nunito",
                fontWeight: 800,
                fontSize: 34,
                zIndex: 3,
              }}
            >
              <span>{clock}</span>
              <span style={{ letterSpacing: 4 }}>▮▮▮ ◔</span>
            </div>
            {/* island */}
            <div
              style={{
                position: "absolute",
                top: 28,
                left: "50%",
                width: 200,
                height: 56,
                marginLeft: -100,
                borderRadius: 28,
                background: "#000",
                border: "3px solid #222",
                zIndex: 4,
              }}
            />
            {/* header */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 270,
                background: "rgba(28,28,32,0.96)",
                borderBottom: "2px solid #2c2c30",
                zIndex: 2,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                paddingBottom: 18,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 34,
                  bottom: 92,
                  color: BLUE,
                  fontFamily: "Nunito",
                  fontWeight: 900,
                  fontSize: 64,
                }}
              >
                ‹
              </div>
              <div
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  background:
                    owner === "martha"
                      ? "linear-gradient(160deg,#9fb4c8,#6c8099)"
                      : "linear-gradient(160deg,#a7a7ad,#77777f)",
                  color: "white",
                  fontFamily: "Nunito",
                  fontWeight: 900,
                  fontSize: 54,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {avatar}
              </div>
              <div
                style={{
                  marginTop: 10,
                  color: "white",
                  fontFamily: "Nunito",
                  fontWeight: 800,
                  fontSize: 34,
                }}
              >
                {contact} ›
              </div>
            </div>
            {/* messages */}
            <div
              style={{
                position: "absolute",
                top: 270,
                left: 0,
                right: 0,
                bottom: 140 + KEYB_H,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 30,
                  right: 30,
                  bottom: 24,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  translate: `0px ${scrollPx}px`,
                }}
              >
                {items.map((it, i) => {
                  const at = "at" in it && it.at !== undefined ? it.at : -999;
                  if (frame < at) {
                    return null;
                  }
                  const pop = spring({ frame: frame - at, fps, config: { damping: 13, stiffness: 190, mass: 0.6 } });
                  if (it.kind === "date") {
                    return (
                      <div
                        key={i}
                        style={{
                          alignSelf: "center",
                          color: "#8e8e96",
                          fontFamily: "Nunito",
                          fontWeight: 800,
                          fontSize: 30,
                          margin: "22px 0 6px",
                          opacity: Math.min(1, pop),
                        }}
                      >
                        {it.text}
                      </div>
                    );
                  }
                  if (it.kind === "dots") {
                    return (
                      <Bubble key={i} side="in" pop={pop}>
                        <div style={{ display: "flex", gap: 14, padding: "10px 4px" }}>
                          {[0, 1, 2].map((d) => {
                            const ph = (Math.sin((frame - at) / 3.2 - d * 0.9) + 1) / 2;
                            return (
                              <div
                                key={d}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 11,
                                  background: `rgba(255,255,255,${0.35 + 0.6 * ph})`,
                                  translate: `0px ${-6 * ph}px`,
                                }}
                              />
                            );
                          })}
                        </div>
                      </Bubble>
                    );
                  }
                  const glow = it.side === "in" && at > 0 ? 0.35 + 0.65 * Math.exp(-(frame - at) / 14) : 0;
                  const delivered =
                    it.delivered && frame >= it.delivered[0] && frame < it.delivered[1];
                  return (
                    <React.Fragment key={i}>
                      <Bubble side={it.side} pop={pop} glow={glow}>
                        {it.text}
                      </Bubble>
                      {delivered ? (
                        <div
                          style={{
                            alignSelf: "flex-end",
                            color: "#8e8e96",
                            fontFamily: "Nunito",
                            fontWeight: 800,
                            fontSize: 26,
                            marginTop: -6,
                            marginRight: 12,
                          }}
                        >
                          Delivered
                        </div>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
            {/* input bar */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: KEYB_H,
                height: 140,
                background: "#111114",
                display: "flex",
                alignItems: "center",
                padding: "0 28px",
                gap: 20,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  background: "#2a2a2e",
                  color: "#9a9aa2",
                  fontSize: 50,
                  fontFamily: "Nunito",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                +
              </div>
              <div
                style={{
                  flex: 1,
                  height: 80,
                  borderRadius: 40,
                  border: "3px solid #3a3a40",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 28px",
                  color: fieldText ? "white" : "#6e6e76",
                  fontFamily: "Nunito",
                  fontWeight: 700,
                  fontSize: 36,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                {fieldText || "Message"}
                {typingActive && Math.floor(frame / 8) % 2 === 0 ? (
                  <span style={{ color: BLUE, marginLeft: 2 }}>|</span>
                ) : null}
                {fieldText ? (
                  <div
                    style={{
                      marginLeft: "auto",
                      width: 58,
                      height: 58,
                      borderRadius: 29,
                      background: BLUE,
                      color: "white",
                      fontSize: 38,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    ↑
                  </div>
                ) : null}
              </div>
            </div>
            {/* keyboard */}
            {showKeyboard ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: KEYB_H,
                  background: "#2b2b30",
                  padding: "26px 12px",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                }}
              >
                {["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((row, r) => (
                  <div key={r} style={{ display: "flex", justifyContent: "center", gap: 10 }}>
                    {row.split("").map((ch, c) => {
                      // which key is "pressed" this frame (deterministic)
                      const pressed = typingActive && ((frame * 7 + r * 3) % 26) === (r * 10 + c) % 26;
                      return (
                        <div
                          key={c}
                          style={{
                            width: 62,
                            height: 88,
                            borderRadius: 12,
                            background: pressed ? "#8a8a92" : "#5a5a60",
                            color: "white",
                            fontFamily: "Nunito",
                            fontWeight: 700,
                            fontSize: 38,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            scale: pressed ? "1.15" : "1",
                          }}
                        >
                          {ch}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <div style={{ width: 420, height: 88, borderRadius: 12, background: "#5a5a60" }} />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

// ---- Message threads used by the shots
const YEAR = (y: number, deliveredUntil = 0): Item[] => [
  { kind: "date", text: `Mar 14, ${y}` },
  { kind: "msg", side: "out", text: "Happy birthday, sweetheart." },
  { kind: "msg", side: "out", text: "I miss you. ❤️", delivered: [0, deliveredUntil] },
];

export const OLD_DANNY: Item[] = [
  { kind: "date", text: "Jun 2, 2020" },
  { kind: "msg", side: "in", text: "Mom I got the job!! 🎉" },
  { kind: "msg", side: "out", text: "I'm so proud of you!! ❤️" },
  { kind: "msg", side: "in", text: "love you. see you sunday 😄" },
];

export const THREADS = {
  // s02: four years of messages, then typing dots appear
  hook: (dotsAt: number): Item[] => [
    ...YEAR(2021),
    ...YEAR(2022),
    ...YEAR(2023),
    ...YEAR(2024, dotsAt),
    { kind: "dots", at: dotsAt },
  ],
  // s05: the first year: old chat with Danny, then she types
  first: (send1: number, send2: number): Item[] => [
    ...OLD_DANNY,
    { kind: "date", text: "Mar 14, 2021", at: send1 - 2 },
    { kind: "msg", side: "out", text: "Happy birthday, sweetheart.", at: send1 },
    { kind: "msg", side: "out", text: "I miss you. ❤️", at: send2, delivered: [send2 + 6, 9999] },
  ],
  // s07: year two, nothing back
  year2: (): Item[] => [...OLD_DANNY.slice(2), ...YEAR(2021), ...YEAR(2022, 9999)],
  // s10: four years, then the reply
  reply: (popAt: number): Item[] => [
    ...YEAR(2022),
    ...YEAR(2023),
    ...YEAR(2024, popAt),
    { kind: "msg", side: "in", text: "Thank you, Mom.", at: popAt },
  ],
  // s13: Leo's phone: her messages arrive as incoming, his reply at the bottom
  leo: (): Item[] => [
    { kind: "date", text: "Mar 14, 2022" },
    { kind: "msg", side: "in", text: "Happy birthday, sweetheart." },
    { kind: "msg", side: "in", text: "I miss you. ❤️" },
    { kind: "date", text: "Mar 14, 2023" },
    { kind: "msg", side: "in", text: "Happy birthday, sweetheart." },
    { kind: "msg", side: "in", text: "I miss you. ❤️" },
    { kind: "date", text: "Mar 14, 2024" },
    { kind: "msg", side: "in", text: "Happy birthday, sweetheart." },
    { kind: "msg", side: "in", text: "I miss you. ❤️" },
    { kind: "msg", side: "out", text: "Thank you, Mom.", delivered: [0, 9999] },
  ],
};
