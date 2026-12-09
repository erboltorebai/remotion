import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

export const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const a = interpolate(f, [0, 14], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const b = interpolate(f, [30, 42], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(10,6,20,0) 50%, rgba(10,6,20,0.55) 70%, rgba(10,6,20,0.7) 100%)",
          opacity: a,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1080,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: "Nunito",
          fontWeight: 1000,
          fontSize: 92,
          lineHeight: 1.12,
          color: "white",
          textTransform: "uppercase",
          WebkitTextStroke: "22px #14101a",
          textShadow: "0 8px 0 rgba(10,6,14,0.55)",
          paintOrder: "stroke fill",
          opacity: a,
          translate: `0px ${(1 - a) * 40}px`,
        }}
      >
        Call someone who's alone today. ❤️
      </div>
      <div
        style={{
          position: "absolute",
          top: 1490,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: "Nunito",
          fontWeight: 1000,
          fontSize: 60,
          color: "#FFD84A",
          WebkitTextStroke: "12px #14101a",
          paintOrder: "stroke fill",
          opacity: b,
        }}
      >
        Follow for more 60-second stories
      </div>
    </AbsoluteFill>
  );
};
