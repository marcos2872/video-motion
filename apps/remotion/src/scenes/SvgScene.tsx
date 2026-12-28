import React from "react";
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { project } from "../project";
import { theme, backdropStyle } from "../theme/theme";
import type { Scene } from "../types";
import { fadeStyle } from "../motion/utils";
import { SceneChrome } from "../components/SceneChrome";
import { AnimatedSvg } from "../components/AnimatedSvg";

export const SvgScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 22 });
  const animated = Boolean(scene.motion_2d) || project.visual_mode === "2d_animated";
  const progress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  const drift = animated ? Math.sin(progress * Math.PI * 2) * 16 : 0;
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  const isAnatomy = scene.visual_strategy === "anatomy_isometric";
  const label = animated ? "2D ANIMADO / SVG" : isAnatomy ? "ANATOMY / SVG" : "DIAGRAMA / SVG";
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "88px 68px 260px", ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, ...backdropStyle() }} />
      {animated ? (
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", opacity: 0.55 }}>
          {[0, 1, 2].map((i) => {
            const size = 520 + i * 240;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "48%",
                  width: size,
                  height: size,
                  marginLeft: -size / 2,
                  marginTop: -size / 2,
                  borderRadius: "50%",
                  border: `2px dashed ${i === 1 ? theme.accent : theme.line}`,
                  transform: `rotate(${(progress * 360 * (i % 2 ? -1 : 1) * 0.35).toFixed(1)}deg)`,
                }}
              />
            );
          })}
        </div>
      ) : null}
      <SceneChrome
        eyebrow={`CENA ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${label}`}
        title={scene.title}
        subtitle={(scene.overlays?.find((o) => o.type === "title")?.text || "").slice(0, 110)}
        frame={frame}
        durationInFrames={scene.duration_frames}
        fadeIn
      />
      <div
        style={{
          position: "relative",
          marginTop: 34,
          borderRadius: 32,
          overflow: "hidden",
          flexShrink: 0,
          background: theme.card,
          boxShadow: `0 0 0 2px ${theme.line}, 0 30px 70px rgba(0,0,0,.45)`,
          transform: `translateX(${drift.toFixed(1)}px) scale(${0.95 + 0.05 * intro})`,
          opacity: intro,
        }}
      >
        <div style={{ padding: 12, background: theme.bg, display: "flex", justifyContent: "center", alignItems: "center" }}>
          {scene.svgMarkup ? (
            <AnimatedSvg markup={scene.svgMarkup} frame={frame} durationInFrames={scene.duration_frames} fps={fps} />
          ) : (
            <Img src={staticFile(scene.svgAsset || "")} style={{ width: "100%", height: "auto", maxHeight: 800, objectFit: "contain", display: "block", margin: "0 auto" }} />
          )}
        </div>
      </div>
      <div style={{ position: "relative", marginTop: 28, display: "flex", gap: 18, flexWrap: "wrap" }}>
        {bullets.slice(0, 3).map((b, i) => {
          const bIn = animated ? spring({ frame: Math.max(0, frame - i * 7), fps, config: { damping: 200 }, durationInFrames: 18 }) : 1;
          return (
            <div key={i} style={{ padding: "16px 22px", border: `2px solid ${theme.line}`, borderRadius: 18, background: theme.card, fontSize: 28, color: theme.ink, opacity: bIn, transform: `translateY(${(1 - bIn) * 26}px)` }}>
              <span style={{ color: theme.accent, fontFamily: theme.monoFont, marginRight: 12 }}>{String(i + 1).padStart(2, "0")}</span>
              {b}
            </div>
          );
        })}
      </div>
      {source ? <div style={{ position: "relative", marginTop: 18, fontSize: 22, color: theme.dim, fontFamily: theme.monoFont }}>FONTE · {source}</div> : null}
    </AbsoluteFill>
  );
};
