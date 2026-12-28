import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { project } from "../project";
import { theme, backdropStyle } from "../theme/theme";
import type { Scene } from "../types";
import { fadeStyle } from "../motion/utils";
import { SceneChrome } from "../components/SceneChrome";
import { Led3DContent, type LedVariant } from "../components/LedGraphics";

export const Procedural3DScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const progress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  const ledTopic = /led|diodo emissor/i.test(project.topic || "");
  const explanationOrdinal = Math.max(0, index - 1);
  const ledVariant: LedVariant = explanationOrdinal === 0 ? "junction" : explanationOrdinal === 1 ? "color" : explanationOrdinal === 2 ? "package" : "assembly";
  const fade = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const progressAngle = progress * Math.PI * 2;
  const pulse = 1 + Math.sin(progress * Math.PI * 4) * 0.05;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, ...backdropStyle() }} />
      <SceneChrome
        eyebrow={`CENA ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · 3D PROCEDURAL / THREE.JS`}
        title={scene.title}
        subtitle={ledTopic ? "LED 3D em corte: elétrons, lacunas, junção semicondutora e emissão de fótons animados por frame." : "Visualização 3D gerada a partir dos conceitos da pesquisa e do roteiro."}
        frame={frame}
        durationInFrames={scene.duration_frames}
        fadeIn
      />
      <AbsoluteFill style={{ top: 330, bottom: 430, left: 70, right: 70 }}>
        <ThreeCanvas
          width={940}
          height={1160}
          camera={{ fov: 37, near: 0.01, far: 20, position: ledTopic ? [0, 0.1, 1.82] : [0, 0.22, 1.65] }}
          style={{ width: 940, height: 1160, background: "transparent" }}
          gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        >
          <ambientLight intensity={1.1} />
          <directionalLight position={[2.4, 3.2, 2.2]} intensity={2.6} color="#fff4e2" />
          <directionalLight position={[-2.0, 1.2, -1.6]} intensity={1.1} color="#7fb2ff" />
          {ledTopic ? (
            <Led3DContent variant={ledVariant} progress={progress} />
          ) : (
            <group rotation={[0.22, progressAngle, 0.08]}>
              <mesh scale={pulse}>
                <icosahedronGeometry args={[0.21, 1]} />
                <meshStandardMaterial color="#FFB454" roughness={0.28} metalness={0.5} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, progressAngle]}>
                <torusGeometry args={[0.34, 0.012, 16, 96]} />
                <meshStandardMaterial color="#7fb2ff" emissive="#1b3b66" roughness={0.3} metalness={0.6} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, -progressAngle * 0.8]}>
                <torusGeometry args={[0.43, 0.008, 12, 96]} />
                <meshStandardMaterial color="#9be0a8" emissive="#153d2c" roughness={0.35} metalness={0.4} />
              </mesh>
              {[0, 1, 2, 3].map((i) => {
                const a = progressAngle * (i % 2 ? -0.8 : 1) + (i * Math.PI) / 2;
                const radius = 0.34 + (i % 2) * 0.09;
                return (
                  <mesh key={i} position={[Math.cos(a) * radius, Math.sin(a * 0.8) * 0.12, Math.sin(a) * radius]}>
                    <sphereGeometry args={[0.032, 20, 20]} />
                    <meshStandardMaterial color={i % 2 ? "#9be0a8" : "#7fb2ff"} roughness={0.25} metalness={0.4} />
                  </mesh>
                );
              })}
            </group>
          )}
        </ThreeCanvas>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 280, opacity: fade }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {bullets.slice(0, 4).map((b, i) => (
            <div key={i} style={{ padding: "14px 20px", border: `2px solid ${i === 0 ? theme.accent : theme.line}`, borderRadius: 18, background: i === 0 ? theme.accentSoft : theme.card, fontSize: 25, color: theme.ink }}>
              <span style={{ color: theme.accent, fontFamily: theme.monoFont, marginRight: 10 }}>{String(i + 1).padStart(2, "0")}</span>
              {b}
            </div>
          ))}
        </div>
        {source ? <div style={{ marginTop: 16, fontSize: 20, color: theme.dim, fontFamily: theme.monoFont }}>FONTE · {source}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
