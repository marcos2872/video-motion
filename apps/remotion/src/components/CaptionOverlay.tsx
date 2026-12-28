import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { project } from "../project";
import { theme } from "../theme/theme";

export const CaptionOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const caption = project.captions.find((c) => time >= c.start_seconds && time <= c.end_seconds);
  if (!caption) return null;
  const words = caption.words?.length
    ? caption.words
    : [{ text: caption.text, start_seconds: caption.start_seconds, end_seconds: caption.end_seconds }];
  const activeIndex = words.findIndex((word) => time >= word.start_seconds && time <= word.end_seconds);
  return (
    <div style={{ position: "absolute", left: 72, right: 72, bottom: 84, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 936,
          padding: "18px 26px",
          borderRadius: 20,
          background: theme.captionBg,
          border: `2px solid ${theme.captionBorder}`,
          color: theme.ink,
          fontFamily: theme.bodyFont,
          fontSize: 34,
          lineHeight: 1.28,
          textAlign: "center",
          fontWeight: theme.captionWeight,
          boxShadow: "0 12px 34px rgba(0,0,0,.45)",
        }}
      >
        {words.map((word, index) => {
          const active = index === activeIndex;
          return (
            <span
              key={`${caption.start_seconds}-${index}`}
              style={{
                display: "inline-block",
                color: active ? theme.accent : theme.ink,
                transform: active ? "translateY(-2px) scale(1.045)" : "none",
                marginRight: index < words.length - 1 ? "0.24em" : 0,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
