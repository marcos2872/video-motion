import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

const theme = {
  bg: "#0B0F17",
  card: "#111722",
  line: "#263247",
  ink: "#F2EDE3",
  mid: "#9BA9BC",
  dim: "#5A6A7E",
  accent: "#FFB454",
};

const LegendRow: React.FC<{ items: Array<[string, string]> }> = ({ items }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "18px 28px", marginTop: 26 }}>
    {items.map(([k, label]) => (
      <div key={k} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28, color: theme.mid }}>
        <span style={{ width: 34, height: 3, background: theme.accent, borderRadius: 2 }} />
        <span style={{ fontFamily: "ui-monospace, Menlo, monospace", color: theme.ink, fontSize: 26 }}>{k}</span>
        <span>{label}</span>
      </div>
    ))}
  </div>
);

export const AnatomyScene: React.FC<{ durationInFrames: number; title: string }> = ({ durationInFrames, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 24 });
  const zoom = interpolate(frame, [0, durationInFrames - 1], [1, 1.035]);
  const fade = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, padding: "96px 72px", color: theme.ink }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 46%, #162033 0%, #0B0F17 68%)" }} />

      <div style={{ position: "relative", opacity: fade, transform: `translateY(${(1 - intro) * 28}px)` }}>
        <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 28, letterSpacing: 3, color: theme.accent }}>
          CENA 01 · ANATOMY / SVG
        </div>
        <div style={{ marginTop: 18, fontSize: 78, lineHeight: 1.02, fontWeight: 750, letterSpacing: -1.5 }}>
          Anatomia do conjunto
          <br />
          pistão-biela
        </div>
        <div style={{ marginTop: 22, fontSize: 32, color: theme.mid, lineHeight: 1.3 }}>
          Corte isométrico gerado com a skill Anatomy e validado antes de entrar na timeline.
        </div>
      </div>

      <div
        style={{
          position: "relative",
          marginTop: 46,
          borderRadius: 36,
          overflow: "hidden",
          background: theme.card,
          boxShadow: `0 0 0 2px ${theme.line}, 0 34px 80px rgba(0,0,0,.45)`,
          opacity: fade,
          transform: `scale(${0.94 + 0.06 * intro}) translateY(${(1 - intro) * 36}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "28px 34px", borderBottom: `1px solid ${theme.line}` }}>
          <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 26, color: theme.mid }}>FIG 01 · PISTON_RIG.SVG</span>
          <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 26, color: theme.accent }}>viewBox 1000×1000</span>
        </div>
        <div style={{ padding: "18px", background: "#0B0F17" }}>
          <Img
            src={staticFile("assets/svg/piston_rig.svg")}
            style={{ width: "100%", height: "auto", display: "block", transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}
          />
        </div>
      </div>

      <div style={{ position: "relative", marginTop: 44 }}>
        <div style={{ fontSize: 34, color: theme.ink, fontWeight: 600 }}>{title}</div>
        <LegendRow
          items={[
            ["01", "Bloco com janela de corte"],
            ["02", "Pistão em destaque"],
            ["03", "Biela e pinos"],
            ["04", "Virabrequim no mancal"],
          ]}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 72,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: 24,
          color: theme.dim,
        }}
      >
        <span>SVG sanitizado · XML válido</span>
        <span>1080 × 1920 · 30 fps</span>
      </div>
    </AbsoluteFill>
  );
};
