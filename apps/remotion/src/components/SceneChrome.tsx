import React from "react";
import { spring, useVideoConfig } from "remotion";
import { theme } from "../theme/theme";

export const SceneChrome: React.FC<{ eyebrow: string; title: string; subtitle?: string; frame: number; durationInFrames: number; fadeIn?: boolean }> = ({ eyebrow, title, subtitle, frame, durationInFrames, fadeIn }) => {
  const { fps } = useVideoConfig();
  const intro = fadeIn ? spring({ frame, fps, config: { damping: 200 }, durationInFrames: 22 }) : 1;
  return (
    <div
      style={{
        position: "relative",
        padding: "96px 72px 0",
        opacity: intro,
        transform: `translateY(${(1 - intro) * 24}px)`,
      }}
    >
      <div style={{ fontFamily: theme.monoFont, fontSize: 26, letterSpacing: 3, color: theme.accent }}>{eyebrow}</div>
      <div style={{ marginTop: 16, fontSize: 72, lineHeight: 1.02, fontWeight: theme.titleWeight, letterSpacing: theme.titleTracking, color: theme.ink, fontFamily: theme.displayFont }}>{title}</div>
      {subtitle ? <div style={{ marginTop: 20, fontSize: 30, lineHeight: 1.3, color: theme.mid, fontFamily: theme.bodyFont }}>{subtitle}</div> : null}
    </div>
  );
};
