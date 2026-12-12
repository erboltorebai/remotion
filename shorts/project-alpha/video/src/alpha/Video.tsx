// Placeholder while the agents build the world, characters and sound. The lead replaces it.
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";

export const AlphaVideo: React.FC<{ music: boolean }> = () => {
  return (
    <AbsoluteFill style={{ background: "#222" }}>
      <Audio src={staticFile("audio/voice.mp3")} />
    </AbsoluteFill>
  );
};
