import { interpolate } from "remotion";
import type { CSSProperties } from "react";

export const TRANSITION_FRAMES = 8;

export const fadeStyle = (frame: number, durationInFrames: number, transitionIn = "dissolve", extend = 0): CSSProperties => {
  const inOpacity = transitionIn === "cut"
    ? 1
    : interpolate(frame, [0, TRANSITION_FRAMES], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const outOpacity = extend > 0
    ? interpolate(frame, [durationInFrames, durationInFrames + extend], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 1;
  return { opacity: Math.min(inOpacity, outOpacity) };
};
