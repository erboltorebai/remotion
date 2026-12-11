// Lead-only standalone entry: previews the 2D inserts and overlays without world/chars.
import React from "react";
import { AbsoluteFill, Composition, registerRoot, Sequence, useCurrentFrame } from "remotion";
import { Binoculars, CallNow, NamePlate, PrayerCard, RadioRings, ScannerInsert, Stamp, TapeOverlay, TVGrid } from "./Inserts2D";
import { EndCard } from "./EndCard";
import { Subtitles } from "./Subtitles";

const BG: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg,#6a2a8a,#e0508a 60%,#ffb347)" }} />;
const L: React.FC<{ r: (f: number) => React.ReactNode }> = ({ r }) => {
  const f = useCurrentFrame();
  return <>{r(f)}</>;
};
const Preview: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={60}><BG /><L r={(f) => <NamePlate frame={f} name="PETER POPOFF" role="TV faith healer · 1980s" />} /></Sequence>
    <Sequence from={60} durationInFrames={60}><L r={(f) => <Binoculars frame={f} circleAt={20} cx={560} cy={860}><BG /></Binoculars>} /></Sequence>
    <Sequence from={120} durationInFrames={60}><BG /><L r={(f) => <Stamp frame={f} text="1986" color="#FFD84A" top={300} />} /></Sequence>
    <Sequence from={180} durationInFrames={68}><L r={(f) => <ScannerInsert frame={f} knobFrom={10} lockAt={58} />} /></Sequence>
    <Sequence from={248} durationInFrames={85}><L r={(f) => <PrayerCard frame={f} marks={[20, 40, 60]} />} /></Sequence>
    <Sequence from={333} durationInFrames={60}><BG /><L r={(f) => <RadioRings frame={f} x={540} y={800} />} /></Sequence>
    <Sequence from={393} durationInFrames={54}><L r={(f) => <TVGrid frame={f} steps={[6, 20, 36]} />} /></Sequence>
    <Sequence from={447} durationInFrames={60}><BG /><L r={(f) => <Stamp frame={f} text="BANKRUPT" sub="1987" color="#ff3b3b" top={420} size={150} />} /></Sequence>
    <Sequence from={507} durationInFrames={60}><BG /><L r={(f) => <CallNow frame={f} />} /><L r={(f) => <TapeOverlay frame={f} />} /></Sequence>
    <Sequence from={567} durationInFrames={90}><BG /><EndCard /></Sequence>
    <Subtitles hideAfter={999} top={1230} />
  </AbsoluteFill>
);
registerRoot(() => <Composition id="InsertsPreview" component={Preview} durationInFrames={657} fps={30} width={1080} height={1920} />);
