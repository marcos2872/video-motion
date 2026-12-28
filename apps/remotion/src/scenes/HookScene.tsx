import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { project } from "../project";
import { theme, backdropStyle } from "../theme/theme";
import type { Scene } from "../types";
import { fadeStyle } from "../motion/utils";
import { SceneChrome } from "../components/SceneChrome";
import { LENS_TOPIC, LensHookGraphic } from "../components/LensGraphics";
import { LedPackage3D } from "../components/LedGraphics";

export const HookScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleOverlay = scene.overlays?.find((o) => o.type === "title")?.text || project.topic;
  const isLensHook = LENS_TOPIC.test(project.topic || "");
  const hookBullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const sourceOverlay = scene.overlays?.find((o) => o.type === "source")?.text;
  const subtitle = isLensHook && hookBullets.length ? hookBullets.join("  ·  ") : (scene.narration_text?.split(/(?<=[.!?])\s+/)[0] || "");
  const zoom = interpolate(frame, [0, scene.duration_frames - 1], [1, 1.06]);
  const rings = [0, 1, 2, 3];
  const isLedHook = /led|diodo emissor/i.test(project.topic || "");
  const hookProgress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "120px 72px", ...fadeStyle(frame, scene.duration_frames, "cut", extend) }}>
      <div style={{ position: "absolute", inset: 0, ...backdropStyle() }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ fontFamily: theme.monoFont, fontSize: 28, letterSpacing: 3, color: theme.accent }}>
          CENA {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")} · ABERTURA
        </div>
        <div style={{ marginTop: 42, fontSize: 92, lineHeight: 0.98, fontWeight: theme.titleWeight + 30, letterSpacing: theme.titleTracking - 1, fontFamily: theme.displayFont, transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
          {titleOverlay}
        </div>
        <div style={{ marginTop: 34, fontSize: 36, lineHeight: 1.3, color: theme.mid, maxWidth: 860, fontFamily: theme.bodyFont }}>{subtitle}</div>
        <div style={{ position: "relative", flex: 1, marginTop: 30 }}>
          {isLensHook ? (
            <div style={{ position: "absolute", left: "50%", top: "50%", width: "100%", maxWidth: 900, transform: "translate(-50%, -50%)" }}>
              <LensHookGraphic frame={frame} fps={fps} />
            </div>
          ) : (
            <>
          {rings.map((r) => {
            const t = (frame / scene.duration_frames) * 2 * Math.PI;
            const radius = 180 + r * 82;
            return (
              <div
                key={r}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: radius * 2,
                  height: radius * 2,
                  marginLeft: -radius,
                  marginTop: -radius,
                  borderRadius: "50%",
                  border: `2px solid ${r === 1 ? theme.accent : theme.line}`,
                  opacity: 0.5 - r * 0.09,
                  transform: `rotate(${t * (r % 2 ? 1 : -1) * 0.35}rad)`,
                }}
              />
            );
          })}
          {isLedHook ? (
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 640, height: 640, marginLeft: -320, marginTop: -320 }}>
              <ThreeCanvas
                width={640}
                height={640}
                camera={{ fov: 37, near: 0.01, far: 20, position: [0, 0.08, 2.02] }}
                style={{ width: 640, height: 640, background: "transparent" }}
                gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
              >
                <ambientLight intensity={1.1} />
                <directionalLight position={[2.4, 3.2, 2.2]} intensity={2.6} color="#fff4e2" />
                <directionalLight position={[-2.0, 1.2, -1.6]} intensity={1.1} color="#7fb2ff" />
                <LedPackage3D progress={hookProgress} variant="package" />
              </ThreeCanvas>
            </div>
          ) : (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 180,
                height: 180,
                marginLeft: -90,
                marginTop: -90,
                borderRadius: "50%",
                background: theme.accent,
                boxShadow: "0 0 80px rgba(255,180,84,.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: theme.bg,
                fontSize: 34,
                fontWeight: 800,
                fontFamily: theme.monoFont,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>
          )}
            </>
          )}
        </div>
        <div style={{ marginTop: "auto", position: "relative", bottom: 170, display: "flex", justifyContent: "space-between", fontFamily: theme.monoFont, fontSize: 22, color: theme.dim }}>
          <span>{sourceOverlay ? `FONTE · ${sourceOverlay}` : `TEMA · ${project.topic}`}</span>
          <span>{project.total_seconds.toFixed(1)}s · {project.fps} fps</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
