import { Audio } from "@remotion/media";
import {
  Easing,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { anton, inter } from "./fonts";

const HookInner = () => {
  const frame = useCurrentFrame();

  return (
    <>
      <Interactive.Div
        name="$1"
        style={{
          fontFamily: anton,
          fontSize: 260,
          color: "white",
          lineHeight: 1,
          scale: interpolate(frame, [0, 10], [2.5, 1], {
            easing: Easing.out(Easing.cubic),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          opacity: interpolate(frame, [0, 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        $1
      </Interactive.Div>
      <Interactive.Div
        name="VS"
        style={{
          fontFamily: anton,
          fontSize: 120,
          color: "#ff3b3b",
          lineHeight: 1.2,
          opacity: interpolate(frame, [10, 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        VS
      </Interactive.Div>
      <Interactive.Div
        name="$1,000,000"
        style={{
          fontFamily: anton,
          fontSize: 190,
          color: "#ffcc1a",
          lineHeight: 1,
          textShadow: "0 0 60px rgba(255, 200, 40, 0.6)",
          scale: interpolate(frame, [16, 28], [2.5, 1], {
            easing: Easing.out(Easing.cubic),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          opacity: interpolate(frame, [16, 22], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        $1,000,000
      </Interactive.Div>
      <Interactive.Div
        name="Subtitle"
        style={{
          marginTop: 70,
          fontFamily: inter,
          fontWeight: 800,
          fontSize: 64,
          color: "white",
          textAlign: "center",
          padding: "0 90px",
          lineHeight: 1.2,
          opacity: interpolate(frame, [32, 40], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        What your money ACTUALLY buys in America 🇺🇸
      </Interactive.Div>
      <Sequence name="Boom" layout="none" durationInFrames={45}>
        <Audio src={staticFile("sfx/vine-boom.wav")} volume={0.5} />
      </Sequence>
    </>
  );
};

export const Hook = Interactive.create({
  Component: HookInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
  },
});
