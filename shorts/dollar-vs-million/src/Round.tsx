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

type RoundProps = {
  readonly round: string;
  readonly category: string;
  readonly cheapEmoji: string;
  readonly cheapLabel: string;
  readonly richEmoji: string;
  readonly richLabel: string;
};

// Timing inside one round (frames at 30fps)
const RICH_IN = 60;
const COUNT_END = 105;

const RoundInner = ({
  round,
  category,
  cheapEmoji,
  cheapLabel,
  richEmoji,
  richLabel,
}: RoundProps) => {
  const frame = useCurrentFrame();

  const counter = Math.round(
    interpolate(frame, [RICH_IN, COUNT_END], [1, 1_000_000], {
      easing: Easing.out(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

  return (
    <>
      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 130,
          left: 80,
          right: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          opacity: interpolate(frame, [0, 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            fontFamily: inter,
            fontWeight: 800,
            fontSize: 40,
            letterSpacing: 8,
            color: "#9aa0a6",
          }}
        >
          {round}
        </div>
        <div
          style={{
            fontFamily: anton,
            fontSize: 110,
            color: "white",
            lineHeight: 1,
            textTransform: "uppercase",
          }}
        >
          {category}
        </div>
      </div>

      {/* $1 panel */}
      <div
        style={{
          position: "absolute",
          top: 400,
          left: 60,
          right: 60,
          height: 620,
          borderRadius: 48,
          background: "linear-gradient(160deg, #2a2d34 0%, #17181c 100%)",
          border: "4px solid #3a3d45",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          translate: interpolate(frame, [0, 14], ["-1100px 0px", "0px 0px"], {
            easing: Easing.out(Easing.back(1.2)),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            fontFamily: anton,
            fontSize: 150,
            color: "#e8eaed",
            lineHeight: 1,
          }}
        >
          $1
        </div>
        <div style={{ fontSize: 190, lineHeight: 1.1 }}>{cheapEmoji}</div>
        <div
          style={{
            fontFamily: inter,
            fontWeight: 600,
            fontSize: 52,
            color: "#c4c7cc",
            textAlign: "center",
            padding: "0 50px",
            lineHeight: 1.2,
          }}
        >
          {cheapLabel}
        </div>
      </div>

      {/* $1,000,000 panel */}
      <div
        style={{
          position: "absolute",
          top: 1060,
          left: 60,
          right: 60,
          height: 680,
          borderRadius: 48,
          background:
            "linear-gradient(160deg, #ffe27a 0%, #f5b700 45%, #b97f00 100%)",
          boxShadow: "0 0 120px rgba(255, 200, 40, 0.45)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          translate: interpolate(
            frame,
            [RICH_IN, RICH_IN + 14],
            ["1100px 0px", "0px 0px"],
            {
              easing: Easing.out(Easing.back(1.2)),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
        }}
      >
        <div
          style={{
            fontFamily: anton,
            fontSize: 140,
            color: "#1a1200",
            lineHeight: 1.15,
            fontVariantNumeric: "tabular-nums",
            scale: interpolate(
              frame,
              [COUNT_END, COUNT_END + 5, COUNT_END + 12],
              [1, 1.15, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          ${counter.toLocaleString("en-US")}
        </div>
        <div style={{ fontSize: 200, lineHeight: 1.1 }}>{richEmoji}</div>
        <div
          style={{
            fontFamily: inter,
            fontWeight: 800,
            fontSize: 56,
            color: "#1a1200",
            textAlign: "center",
            padding: "0 50px",
            lineHeight: 1.2,
          }}
        >
          {richLabel}
        </div>
      </div>

      <Sequence name="Whoosh $1" layout="none" durationInFrames={30}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.6} />
      </Sequence>
      <Sequence
        name="Whoosh $1M"
        layout="none"
        from={RICH_IN}
        durationInFrames={30}
      >
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.6} />
      </Sequence>
      <Sequence
        name="Ding"
        layout="none"
        from={COUNT_END}
        durationInFrames={45}
      >
        <Audio src={staticFile("sfx/ding.wav")} volume={0.7} />
      </Sequence>
    </>
  );
};

export const Round = Interactive.create({
  Component: RoundInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    round: { type: "string", default: "ROUND 1", description: "Round label" },
    category: { type: "string", default: "A home", description: "Category" },
    cheapEmoji: { type: "string", default: "🏚️", description: "$1 emoji" },
    cheapLabel: { type: "string", default: "", description: "$1 label" },
    richEmoji: { type: "string", default: "🏙️", description: "$1M emoji" },
    richLabel: { type: "string", default: "", description: "$1M label" },
  },
});
