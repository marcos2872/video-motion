import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { project } from "../project";
import { theme, backdropStyle } from "../theme/theme";
import type { Scene } from "../types";
import { fadeStyle } from "../motion/utils";
import { LENS_TOPIC, LensSummaryGraphic } from "../components/LensGraphics";

export const OutroScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 24 });
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "120px 72px", ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, ...backdropStyle() }} />
      <div style={{ position: "relative", opacity: intro, transform: `translateY(${(1 - intro) * 28}px)` }}>
        <div style={{ fontFamily: theme.monoFont, fontSize: 26, letterSpacing: 3, color: theme.accent }}>
          CENA {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")} · RESUMO
        </div>
        <div style={{ marginTop: 22, fontSize: 82, lineHeight: 1.02, fontWeight: theme.titleWeight, letterSpacing: theme.titleTracking, fontFamily: theme.displayFont }}>{scene.title}</div>
        <div style={{ marginTop: 28, fontSize: 32, color: theme.mid, lineHeight: 1.35, fontFamily: theme.bodyFont }}>
          {scene.overlays?.find((o) => o.type === "title")?.text || "Pontos principais"}
        </div>
      </div>
      <div style={{ position: "relative", marginTop: 54, display: "flex", flexDirection: "column", gap: 22 }}>
        {bullets.map((b, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, padding: "26px 28px", border: `2px solid ${i === 0 ? theme.accent : theme.line}`, background: i === 0 ? theme.accentSoft : theme.card, borderRadius: 24, fontSize: 36, opacity: intro }}>
            <span style={{ fontFamily: theme.monoFont, fontSize: 28, color: theme.accent }}>{String(i + 1).padStart(2, "0")}</span>
            <span>{b}</span>
          </div>
        ))}
      </div>
      {LENS_TOPIC.test(project.topic || "") ? (
        <div style={{ position: "relative", marginTop: 96, opacity: intro }}>
          <LensSummaryGraphic frame={frame} fps={fps} />
        </div>
      ) : null}
      {source ? <div style={{ position: "relative", marginTop: 34, fontFamily: theme.monoFont, fontSize: 22, color: theme.dim }}>FONTES · {source}</div> : null}
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 230, display: "flex", justifyContent: "space-between", fontFamily: theme.monoFont, fontSize: 22, color: theme.dim }}>
        <span>TEMA · {project.topic}</span>
        <span>{project.total_seconds.toFixed(1)}s · 1080 × 1920</span>
      </div>
    </AbsoluteFill>
  );
};
