import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { drawPhotoDanny } from "./chars/inserts";
import { EndCard } from "./EndCard";
import { Insert } from "./Insert";
import { PhoneScreen, THREADS } from "./PhoneScreen";
import { Subtitles } from "./Subtitles";
import { EVENTS, FPS } from "./timing";

// 2D layers: phone screens and the photo insert (local frame f)
type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; noSubs?: boolean };
const LAYERS: Layer[] = [
  {
    from: 90,
    to: 155,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={65}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="11:58"
        items={THREADS.hook(EVENTS.dotsAppear - 90)}
        zoom={[1.0, 1.16]}
        focusY={260}
      />
    ),
  },
  {
    from: 155,
    to: 232,
    el: (f) => (
      <Insert frame={f} duration={77} draw={(ctx, w, h) => drawPhotoDanny(ctx, w, h)} drawKey="danny" cw={560} ch={700} background="#1d1620" fromScale={1.0} toScale={1.14} rotate={-2.5} drift={[0, -30]} vignette={0.7} />
    ),
  },
  {
    from: 330,
    to: 412,
    noSubs: true,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={82}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="11:42"
        items={THREADS.first(EVENTS.send1 - 330, EVENTS.send2 - 330)}
        typing={[
          { text: "Happy birthday, sweetheart.", from: 5, to: 36, sendAt: EVENTS.send1 - 330 },
          { text: "I miss you. ❤️", from: 42, to: 66, sendAt: EVENTS.send2 - 330 },
        ]}
        zoom={[1.04, 1.1]}
        focusY={40}
      />
    ),
  },
  {
    from: 463,
    to: 505,
    el: (f) => (
      <PhoneScreen frame={f} duration={42} fps={FPS} owner="martha" contact="Danny 💙" avatar="D" clock="11:51" items={THREADS.year2()} zoom={[1.02, 1.1]} focusY={140} />
    ),
  },
  {
    from: 692,
    to: 745,
    noSubs: true,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={53}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="12:03"
        items={THREADS.reply(EVENTS.thanksPop - 692)}
        zoom={[1.06, 1.3]}
        focusY={330}
        shake={interpolate(f, [EVENTS.thanksPop - 692 + 4, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        lightUp={EVENTS.thanksPop - 692}
      />
    ),
  },
  {
    from: 901,
    to: 945,
    el: (f) => (
      <PhoneScreen frame={f} duration={44} fps={FPS} owner="leo" contact="(555) 014-2283" avatar="?" clock="12:07" items={THREADS.leo()} scroll={[2, 40, 0, 300]} zoom={[1.04, 1.1]} />
    ),
  },
];

export const WrongVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const flashes = [EVENTS.flash1, EVENTS.flashWarm];
  const noSubs = LAYERS.some((l) => l.noSubs && frame >= l.from && frame < l.to);
  const onPhone = LAYERS.some((l) => l.from !== 155 && frame >= l.from && frame < l.to);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {LAYERS.map((l) => (
        <Sequence key={l.from} from={l.from} durationInFrames={l.to - l.from}>
          <LayerHost render={l.el} />
        </Sequence>
      ))}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 55%, rgba(8,4,16,0.42) 100%)",
          pointerEvents: "none",
        }}
      />
      {flashes.map((fl) => {
        const o = interpolate(frame, [fl - 2, fl, fl + 9], [0, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return o > 0 ? <AbsoluteFill key={fl} style={{ backgroundColor: "#fff8ea", opacity: o }} /> : null;
      })}
      {noSubs ? null : <Subtitles hideAfter={44.4} top={onPhone ? 96 : 1230} />}
      <Sequence from={1335}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/voice.mp3")} />
    </AbsoluteFill>
  );
};

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
