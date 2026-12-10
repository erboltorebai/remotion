import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { EndCard } from "./EndCard";
import { DKGraph, InkPaper, NewsTV, PolaroidInsert } from "./Inserts2D";
import { Subtitles } from "./Subtitles";
import { EVENTS, FPS } from "./timing";

type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; subsTop?: number };
const LAYERS: Layer[] = [
  { from: 340, to: 414, el: (f) => <InkPaper frame={f} revealAt={EVENTS.inkReveal - 340} />, subsTop: 1110 },
  { from: 618, to: 695, el: (f) => <PolaroidInsert frame={f} developFrom={EVENTS.photoDevelop - 618} fps={FPS} />, subsTop: 1400 },
  { from: 1022, to: 1110, el: (f) => <NewsTV frame={f} screen={<AbsoluteFill style={{ background: "#567" }} />} />, subsTop: 1400 },
  { from: 1415, to: 1565, el: (f) => <DKGraph frame={f} drawFrom={EVENTS.graphDraw - 1415} peakAt={EVENTS.graphPeak - 1415} fps={FPS} />, subsTop: 1420 },
];

export const RobberVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const active = LAYERS.find((l) => frame >= l.from && frame < l.to);
  const flash = interpolate(frame, [EVENTS.flash - 1, EVENTS.flash, EVENTS.flash + 7], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {LAYERS.map((l) => (
        <Sequence key={l.from} from={l.from} durationInFrames={l.to - l.from}>
          <LayerHost render={l.el} />
        </Sequence>
      ))}
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: "#fffdf4", opacity: flash }} /> : null}
      <Subtitles hideAfter={56.4} top={active?.subsTop ?? 1230} />
      <Sequence from={EVENTS.endCard}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
    </AbsoluteFill>
  );
};

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
