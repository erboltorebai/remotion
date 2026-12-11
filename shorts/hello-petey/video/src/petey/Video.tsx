import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";

// Placeholder until the lead integrates the shots (world/chars are being rebuilt by agents).
export const PeteyVideo: React.FC<{ music: boolean }> = ({ music }) => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
  </AbsoluteFill>
);
