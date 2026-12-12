import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DiplomaInsert, GhostPolaroid, LabReport, LetterInsert, NameTag, NewspaperInsert, YearTitle } from "./InsertsAlpha";

// Lead-only preview: each insert gets 100 frames.
export const InsertsPreview: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.floor(f / 100);
  const l = f % 100;
  const el = [
    <NewspaperInsert key="n" frame={l} duration={70} />,
    <GhostPolaroid key="g" frame={l} duration={84} ghostAt={21} />,
    <LabReport key="l" frame={l} duration={76} stampAt={14} />,
    <LetterInsert key="t" frame={l} duration={52} />,
    <DiplomaInsert key="d" frame={l} duration={95} stampAt={15} bubbleAt={44} />,
    <AbsoluteFill key="o" style={{ background: "#6a8" }}>
      <NameTag frame={l} name="STEVE" age="17" color="#e8a33a" side="left" />
      <YearTitle frame={l} year="1979" top={1300} hideAt={60} />
    </AbsoluteFill>,
  ][i % 6];
  return <AbsoluteFill>{el}</AbsoluteFill>;
};
