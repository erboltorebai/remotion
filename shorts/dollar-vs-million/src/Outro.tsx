import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { anton, inter } from "./fonts";

const OutroInner = () => {
  const frame = useCurrentFrame();

  return (
    <>
      <Interactive.Div
        name="Question"
        style={{
          fontFamily: anton,
          fontSize: 140,
          color: "white",
          textAlign: "center",
          lineHeight: 1.05,
          padding: "0 80px",
          textTransform: "uppercase",
          scale: interpolate(frame, [0, 12], [0.6, 1], {
            easing: Easing.out(Easing.back(1.6)),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Which one would YOU pick?
      </Interactive.Div>
      <Interactive.Div
        name="Comment CTA"
        style={{
          marginTop: 80,
          fontFamily: inter,
          fontWeight: 800,
          fontSize: 66,
          color: "#ffcc1a",
          opacity: interpolate(frame, [14, 22], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [14, 22], ["0px 40px", "0px 0px"], {
            easing: Easing.out(Easing.cubic),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Tell me in the comments 👇
      </Interactive.Div>
      <Interactive.Div
        name="Follow CTA"
        style={{
          marginTop: 40,
          fontFamily: inter,
          fontWeight: 600,
          fontSize: 52,
          color: "#c4c7cc",
          opacity: interpolate(frame, [26, 34], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Follow for Part 2 💸
      </Interactive.Div>
    </>
  );
};

export const Outro = Interactive.create({
  Component: OutroInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
  },
});
