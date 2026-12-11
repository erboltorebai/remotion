import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "./timing";
import wordsJson from "./words.json";

loadFont({
  family: "Nunito",
  url: staticFile("fonts/Nunito.woff2"),
  weight: "200 1000",
});

type Word = { w: string; s: number; e: number };
const WORDS = wordsJson as Word[];

// Group words into captions of 2-4 words, breaking after punctuation and
// on long silences.
type Caption = { words: Word[]; start: number; end: number };
const CAPTIONS: Caption[] = (() => {
  const out: Caption[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) {
      out.push({ words: cur, start: cur[0].s, end: cur[cur.length - 1].e });
    }
    cur = [];
  };
  WORDS.forEach((w, i) => {
    const next = WORDS[i + 1];
    cur.push(w);
    const punct = /[.,!?…]$/.test(w.w);
    const gap = next ? next.s - w.e : 99;
    // Avoid a one-word orphan: let a 4-word caption take the phrase's last word.
    const nextEndsPhrase = next && /[.,!?…]$/.test(next.w) && next.s - w.e < 0.35;
    if (
      (cur.length >= 4 && !(cur.length === 4 && nextEndsPhrase && !punct)) ||
      cur.length >= 5 ||
      (punct && cur.length >= 2) ||
      (punct && gap > 0.35) ||
      gap > 0.5
    ) {
      flush();
    }
  });
  flush();
  // Merge orphan single-word captions into the previous one when close.
  return out;
})();

// Words spoken over the radio (Elizabeth's lines, seconds) get a cyan "radio" look.
const RADIO: [number, number][] = [
  [33.4, 37.3],
  [59.4, 60.4],
];
const isRadio = (w: Word) => RADIO.some(([a, b]) => w.s >= a && w.s < b);

export const Subtitles: React.FC<{ hideAfter: number; top: number }> = ({ hideAfter, top }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t >= hideAfter) {
    return null;
  }
  const idx = CAPTIONS.findIndex((c, i) => {
    const next = CAPTIONS[i + 1];
    const until = next ? Math.min(next.start, c.end + 0.6) : c.end + 0.6;
    return t >= c.start - 0.03 && t < until;
  });
  if (idx === -1) {
    return null;
  }
  const cap = CAPTIONS[idx];
  const popIn = Math.min(1, (t - (cap.start - 0.03)) / 0.12);
  const scale = 0.86 + 0.14 * (1 - Math.pow(1 - popIn, 3));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top,
          left: 70,
          right: 70,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 26px",
          scale: String(scale),
        }}
      >
        {cap.words.map((w, i) => {
          // The current word is the last one that has started.
          const next = cap.words[i + 1];
          const active = t >= w.s - 0.03 && (!next || t < next.s - 0.03);
          const radio = isRadio(w);
          const jit = radio ? Math.sin(frame * 2.3 + i) * 2 : 0;
          return (
            <span
              key={i}
              style={{
                fontFamily: "Nunito",
                fontWeight: 1000,
                fontSize: 104,
                lineHeight: 1.15,
                color: radio ? (active ? "#7FF3FF" : "#E4FCFF") : active ? "#FFD84A" : "white",
                fontStyle: radio ? "italic" : "normal",
                translate: `${jit}px ${-jit}px`,
                WebkitTextStroke: "22px #14101a",
                paintOrder: "stroke fill",
                textShadow: "0 8px 0 rgba(10,6,14,0.55)",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              {w.w.replace(/[.,]+$/, "").replace(/\.\.\.$/, "")}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
