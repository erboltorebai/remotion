import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, interpolate, useVideoConfig } from "remotion";

// A full-screen 2D insert drawn with Canvas2D (letter, photos), with a slow
// push-in and gentle drift so it never reads as a frozen frame.
export const Insert: React.FC<{
  frame: number;
  duration: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  drawKey: string | number; // redraw when this changes
  cw: number; // canvas design size
  ch: number;
  background: string;
  fromScale: number;
  toScale: number;
  rotate?: number; // degrees
  drift?: [number, number]; // px over the shot
  vignette?: number;
}> = ({
  frame,
  duration,
  draw,
  drawKey,
  cw,
  ch,
  background,
  fromScale,
  toScale,
  rotate = 0,
  drift = [0, 0],
  vignette = 0.55,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width } = useVideoConfig();
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) {
      return;
    }
    const ctx = c.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(2, 2);
    draw(ctx, cw, ch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey, cw, ch]);
  const p = interpolate(frame, [0, duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ease = p * p * (3 - 2 * p);
  const s = fromScale + (toScale - fromScale) * ease;
  const displayW = width * 0.86;
  return (
    <AbsoluteFill
      style={{ background, alignItems: "center", justifyContent: "center", overflow: "hidden" }}
    >
      <canvas
        ref={ref}
        width={cw * 2}
        height={ch * 2}
        style={{
          width: displayW,
          height: (displayW * ch) / cw,
          scale: String(s),
          rotate: `${rotate * (1 - ease * 0.4)}deg`,
          translate: `${drift[0] * ease}px ${drift[1] * ease}px`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
