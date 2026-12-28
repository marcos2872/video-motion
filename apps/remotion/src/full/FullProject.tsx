import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig, cancelRender, continueRender, delayRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { degreesToRadians, sliderCrank } from "../motion/sliderCrank";
import activeProject from "../generated/active-project.json";

const theme = {
  bg: "#0B0F17",
  card: "#111722",
  line: "#263247",
  ink: "#F2EDE3",
  mid: "#9BA9BC",
  dim: "#5A6A7E",
  accent: "#FFB454",
  accentSoft: "rgba(255,180,84,.14)",
};

type Overlay = { type: string; text?: string; items?: string[] };
type Scene = {
  scene_id: string;
  title: string;
  section_id?: string;
  start_frame: number;
  duration_frames: number;
  visual_strategy: string;
  asset_plan?: { kind?: string; design?: string };
  overlays?: Overlay[];
  motion?: Record<string, unknown>;
  motion_2d?: boolean;
  svgAsset?: string;
  svgMarkup?: string;
  cadAsset?: string;
  narration_text?: string;
};
type ProjectFile = {
  project_id: string;
  topic: string;
  visual_mode?: string;
  width: number;
  height: number;
  fps: number;
  total_frames: number;
  total_seconds: number;
  audio: string;
  scenes: Scene[];
  captions: Array<{ text: string; start_seconds: number; end_seconds: number }>;
};

const project = activeProject as unknown as ProjectFile;

const TRANSITION_FRAMES = 8;
const fadeStyle = (frame: number, durationInFrames: number, transitionIn = "dissolve", extend = 0): React.CSSProperties => {
  const inOpacity = transitionIn === "cut"
    ? 1
    : interpolate(frame, [0, TRANSITION_FRAMES], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const outOpacity = extend > 0
    ? interpolate(frame, [durationInFrames, durationInFrames + extend], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 1;
  return { opacity: Math.min(inOpacity, outOpacity) };
};

const SceneChrome: React.FC<{ eyebrow: string; title: string; subtitle?: string; frame: number; durationInFrames: number; fadeIn?: boolean }> = ({ eyebrow, title, subtitle, frame, durationInFrames, fadeIn }) => {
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
      <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 26, letterSpacing: 3, color: theme.accent }}>{eyebrow}</div>
      <div style={{ marginTop: 16, fontSize: 72, lineHeight: 1.02, fontWeight: 750, letterSpacing: -1.5, color: theme.ink }}>{title}</div>
      {subtitle ? <div style={{ marginTop: 20, fontSize: 30, lineHeight: 1.3, color: theme.mid }}>{subtitle}</div> : null}
    </div>
  );
};

const HookScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const titleOverlay = scene.overlays?.find((o) => o.type === "title")?.text || project.topic;
  const subtitle = scene.narration_text?.split(/(?<=[.!?])\s+/)[0] || "";
  const zoom = interpolate(frame, [0, scene.duration_frames - 1], [1, 1.06]);
  const rings = [0, 1, 2, 3];
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "120px 72px", ...fadeStyle(frame, scene.duration_frames, "cut", extend) }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 42%, #1a2438 0%, #0B0F17 66%)" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 28, letterSpacing: 3, color: theme.accent }}>
          CENA {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")} · ABERTURA
        </div>
        <div style={{ marginTop: 42, fontSize: 92, lineHeight: 0.98, fontWeight: 780, letterSpacing: -2.5, transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
          {titleOverlay}
        </div>
        <div style={{ marginTop: 34, fontSize: 36, lineHeight: 1.3, color: theme.mid, maxWidth: 860 }}>{subtitle}</div>
        <div style={{ position: "relative", flex: 1, marginTop: 30 }}>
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
              fontFamily: "ui-monospace, Menlo, monospace",
            }}
          >
            {String(index + 1).padStart(2, "0")}
          </div>
        </div>
        <div style={{ marginTop: "auto", position: "relative", bottom: 170, display: "flex", justifyContent: "space-between", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 22, color: theme.dim }}>
          <span>FONTE · {project.project_id.toUpperCase()}</span>
          <span>{project.total_seconds.toFixed(1)}s · {project.fps} fps</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AnimatedSvg: React.FC<{ markup: string; frame: number; durationInFrames: number; fps: number }> = ({ markup, frame, durationInFrames, fps }) => {
  const ref = useRef<HTMLDivElement>(null);
  const progress = durationInFrames > 1 ? Math.min(1, frame / (durationInFrames - 1)) : 1;
  const time = frame / (fps || 30);
  useLayoutEffect(() => {
    const container = ref.current;
    const svg = container?.querySelector("svg") as SVGSVGElement | null;
    if (!svg) return;
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.display = "block";
    svg.querySelectorAll('[data-anim="spin"]').forEach((node) => {
      const el = node as SVGElement;
      const cx = Number(el.getAttribute("data-cx") || 500);
      const cy = Number(el.getAttribute("data-cy") || 500);
      const turns = Number(el.getAttribute("data-turns") || 2);
      const direction = Number(el.getAttribute("data-direction") || 1);
      el.setAttribute("transform", `rotate(${(progress * turns * 360 * direction).toFixed(2)} ${cx} ${cy})`);
    });
    svg.querySelectorAll('[data-anim="pulse"]').forEach((node) => {
      const el = node as SVGElement;
      const min = Number(el.getAttribute("data-min") || 0.45);
      const delay = Number(el.getAttribute("data-delay") || 0);
      const period = Number(el.getAttribute("data-period") || 1.5);
      const wave = 0.5 + 0.5 * Math.sin((progress * period - delay) * Math.PI * 2);
      el.style.opacity = (min + (1 - min) * wave).toFixed(3);
    });
    svg.querySelectorAll('[data-anim="flow"]').forEach((node) => {
      const el = node as SVGElement;
      const dash = el.getAttribute("data-dash") || "8 12";
      const values = dash.split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
      const period = values.reduce((sum, n) => sum + n, 0) || 20;
      const speed = Number(el.getAttribute("data-flow") || 100);
      const offset = (time * speed) % period;
      el.style.strokeDasharray = dash;
      el.style.strokeDashoffset = (-offset).toFixed(2);
    });
    svg.querySelectorAll('[data-anim="oscillate"]').forEach((node) => {
      const el = node as SVGElement;
      const axis = el.getAttribute("data-axis") || "y";
      const amp = Number(el.getAttribute("data-amp") || 10);
      const turns = Number(el.getAttribute("data-turns") || 2);
      const offset = Math.sin(progress * Math.PI * 2 * turns) * amp;
      const dx = axis === "x" ? offset : 0;
      const dy = axis === "y" ? offset : 0;
      el.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
    });
  }, [markup, frame, durationInFrames, fps, progress, time]);
  return <div ref={ref} style={{ width: "100%", lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: markup }} />;
};

const SvgScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 22 });
  const animated = Boolean(scene.motion_2d) || project.visual_mode === "2d_animated";
  const progress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  const zoom = animated
    ? 1.02 + progress * 0.09 + Math.sin(progress * Math.PI * 2) * 0.015
    : interpolate(frame, [0, scene.duration_frames - 1], [1, 1.04]);
  const drift = animated ? Math.sin(progress * Math.PI * 2) * 16 : 0;
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  const isAnatomy = scene.visual_strategy === "anatomy_isometric";
  const label = animated ? "2D ANIMADO / SVG" : isAnatomy ? "ANATOMY / SVG" : "DIAGRAMA / SVG";
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "88px 68px 260px", ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 44%, #162033 0%, #0B0F17 68%)" }} />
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
          background: theme.card,
          boxShadow: `0 0 0 2px ${theme.line}, 0 30px 70px rgba(0,0,0,.45)`,
          transform: `translateX(${drift.toFixed(1)}px) scale(${0.95 + 0.05 * intro})`,
          opacity: intro,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", padding: "22px 30px", borderBottom: `1px solid ${theme.line}`, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 24 }}>
          <span style={{ color: theme.mid }}>{scene.svgAsset?.split("/").pop()?.toUpperCase()}</span>
          <span style={{ color: theme.accent }}>{animated ? "2D ANIMADO · SVG VALIDADO" : "SVG VALIDADO"}</span>
        </div>
        <div style={{ padding: 12, background: "#0B0F17", overflow: "hidden" }}>
          {scene.svgMarkup ? (
            <div style={{ transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}>
              <AnimatedSvg markup={scene.svgMarkup} frame={frame} durationInFrames={scene.duration_frames} fps={fps} />
            </div>
          ) : (
            <Img src={staticFile(scene.svgAsset || "")} style={{ width: "100%", height: "auto", display: "block", transform: `scale(${zoom})` }} />
          )}
        </div>
      </div>
      <div style={{ position: "relative", marginTop: 28, display: "flex", gap: 18, flexWrap: "wrap" }}>
        {bullets.slice(0, 3).map((b, i) => {
          const bIn = animated ? spring({ frame: Math.max(0, frame - i * 7), fps, config: { damping: 200 }, durationInFrames: 18 }) : 1;
          return (
            <div key={i} style={{ padding: "16px 22px", border: `2px solid ${theme.line}`, borderRadius: 18, background: theme.card, fontSize: 28, color: theme.ink, opacity: bIn, transform: `translateY(${(1 - bIn) * 26}px)` }}>
              <span style={{ color: theme.accent, fontFamily: "ui-monospace, Menlo, monospace", marginRight: 12 }}>{String(i + 1).padStart(2, "0")}</span>
              {b}
            </div>
          );
        })}
      </div>
      {source ? <div style={{ position: "relative", marginTop: 18, fontSize: 22, color: theme.dim, fontFamily: "ui-monospace, Menlo, monospace" }}>FONTE · {source}</div> : null}
    </AbsoluteFill>
  );
};

const MM = 0.001;
const PLANE_Z = 60 * MM;
const TARGET = new THREE.Vector3(0, 0.055, -0.095);

type MotionSpec = {
  motion_id?: string;
  components?: {
    crankshaft?: { start_degrees?: number; end_degrees?: number };
    rotor?: { start_degrees?: number; end_degrees?: number };
    piston?: { parameters?: { crank_radius_mm?: number; rod_length_mm?: number } };
  };
};

function useGlb(url: string): THREE.Group | null {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const handle = useMemo(() => delayRender("loading glb"), [url]);
  useEffect(() => {
    let alive = true;
    new GLTFLoader().load(
      staticFile(url),
      (gltf) => {
        if (!alive) return;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat) { mat.roughness = 0.46; mat.metalness = 0.28; mat.needsUpdate = true; }
          }
        });
        setScene(gltf.scene);
        continueRender(handle);
      },
      undefined,
      (error) => cancelRender(error),
    );
    return () => { alive = false; };
  }, [url, handle]);
  return scene;
}

const CameraRig: React.FC<{
  progress: number;
  target: THREE.Vector3;
  radiusStart: number;
  radiusEnd: number;
  heightStart: number;
  heightEnd: number;
  angleStart: number;
  angleEnd: number;
}> = ({ progress, target, radiusStart, radiusEnd, heightStart, heightEnd, angleStart, angleEnd }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const angle = interpolate(progress, [0, 1], [angleStart, angleEnd]);
    const radius = interpolate(progress, [0, 1], [radiusStart, radiusEnd]);
    const height = interpolate(progress, [0, 1], [heightStart, heightEnd]);
    camera.position.set(Math.cos(angle) * radius, height, target.z + Math.sin(angle) * radius);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }, [camera, progress, target, radiusStart, radiusEnd, heightStart, heightEnd, angleStart, angleEnd]);
  return null;
};

const Rig: React.FC<{ scene: THREE.Group; angleRad: number; crankRadius: number; rodLength: number; mode: "piston" | "brushless" }> = ({ scene, angleRad, crankRadius, rodLength, mode }) => {
  useLayoutEffect(() => {
    if (mode === "brushless") {
      for (const name of ["rotor", "magnets", "shaft"]) {
        const node = scene.getObjectByName(name);
        if (node) node.rotation.set(0, 0, angleRad);
      }
      scene.updateMatrixWorld(true);
      return;
    }
    const kin = sliderCrank({ thetaRad: angleRad, crankRadiusMm: crankRadius, rodLengthMm: rodLength });
    const crank = scene.getObjectByName("crankshaft");
    const rod = scene.getObjectByName("connecting_rod");
    const piston = scene.getObjectByName("piston");
    if (crank) { crank.position.set(0, 0, PLANE_Z); crank.rotation.set(0, 0, kin.crankshaftRotationRad); }
    if (rod) { rod.position.set(kin.crankPin.x * MM, kin.crankPin.y * MM, PLANE_Z); rod.rotation.set(0, 0, kin.rodAngleRad); }
    if (piston) { piston.position.set(0, kin.pistonPin.y * MM, PLANE_Z); piston.rotation.set(0, 0, 0); }
    scene.updateMatrixWorld(true);
  }, [scene, angleRad, crankRadius, rodLength, mode]);
  return <primitive object={scene} />;
};

const BRUSHLESS_TARGET = new THREE.Vector3(0, 0, 0);

const CadScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const sceneGlb = useGlb(scene.cadAsset || "");
  const motion = (scene.motion || {}) as MotionSpec;
  const isBrushless = motion.motion_id === "brushless-rotor-v1";
  const crankSpec = motion.components?.crankshaft || {};
  const rotorSpec = motion.components?.rotor || {};
  const params = motion.components?.piston?.parameters || {};
  const crankRadius = params.crank_radius_mm ?? 40;
  const rodLength = params.rod_length_mm ?? 140;
  const startDeg = isBrushless ? rotorSpec.start_degrees ?? 0 : crankSpec.start_degrees ?? 0;
  const endDeg = isBrushless ? rotorSpec.end_degrees ?? 720 : crankSpec.end_degrees ?? 720;
  const progress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  const angleDeg = interpolate(progress, [0, 1], [startDeg, endDeg]);
  const angleRad = degreesToRadians(angleDeg);
  const kin = isBrushless ? null : sliderCrank({ thetaRad: angleRad, crankRadiusMm: crankRadius, rodLengthMm: rodLength });
  const fade = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const labels = isBrushless
    ? [
        ["Rotor", `${angleDeg.toFixed(0)}° (Z)`],
        ["Ímãs", "8 polos N/S"],
        ["Estator", "12 bobinas 3φ"],
        ["Eixo", "rotação em Z"],
      ]
    : [
        ["Virabrequim", `${angleDeg.toFixed(0)}° (Z)`],
        ["Pistão", `${kin?.pistonPin.y.toFixed(1)} mm em Y`],
        ["Curso a partir do TDC", `${kin?.pistonStrokeMm.toFixed(1)} mm`],
        ["Biela", `${((kin?.rodAngleRad ?? 0) * 180 / Math.PI).toFixed(1)}°`],
      ];
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 44%, #162033 0%, #0B0F17 68%)" }} />
      <SceneChrome
        eyebrow={`CENA ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${isBrushless ? "3D MOTOR BRUSHLESS" : "BUILD123D → GLB → R3F"}`}
        title={scene.title}
        subtitle={isBrushless ? "Geometria 3D build123d/OpenCascade com rotor e ímãs girando por frame." : "Geometria CAD em milímetros animada por frame com slider_crank."}
        frame={frame}
        durationInFrames={scene.duration_frames}
        fadeIn
      />
      <AbsoluteFill style={{ top: 330, bottom: 430 }}>
        {sceneGlb ? (
          <ThreeCanvas
            width={1080}
            height={1160}
            camera={{ fov: 34, near: 0.01, far: 20, position: isBrushless ? [0.2, 0.14, 0.18] : [0.55, 0.36, 0.42] }}
            style={{ width: 1080, height: 1160, background: "transparent" }}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
          >
            <CameraRig
              progress={progress}
              target={isBrushless ? BRUSHLESS_TARGET : TARGET}
              radiusStart={isBrushless ? 0.24 : 0.86}
              radiusEnd={isBrushless ? 0.19 : 0.76}
              heightStart={isBrushless ? 0.14 : 0.36}
              heightEnd={isBrushless ? 0.11 : 0.33}
              angleStart={isBrushless ? 0.82 : 0.62}
              angleEnd={isBrushless ? 0.62 : 0.44}
            />
            <ambientLight intensity={1.3} />
            <directionalLight position={[2.4, 3.2, 2.2]} intensity={2.8} color="#fff4e2" />
            <directionalLight position={[-2.0, 1.2, -1.6]} intensity={0.9} color="#7fb2ff" />
            <directionalLight position={[0.5, -1.5, 1.2]} intensity={0.5} color="#ffb454" />
            <Rig scene={sceneGlb} angleRad={angleRad} crankRadius={crankRadius} rodLength={rodLength} mode={isBrushless ? "brushless" : "piston"} />
          </ThreeCanvas>
        ) : null}
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 310, opacity: fade }}>
        <div style={{ border: `2px solid ${theme.line}`, background: "rgba(17,23,34,.92)", borderRadius: 24, padding: "22px 28px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 24px" }}>
          {labels.map(([label, value]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 24 }}>
              <span style={{ color: theme.dim }}>{label.toUpperCase()}</span>
              <span style={{ color: theme.ink }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Procedural3DScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const progress = scene.duration_frames > 1 ? Math.min(1, frame / (scene.duration_frames - 1)) : 1;
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  const fade = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const progressAngle = progress * Math.PI * 2;
  const pulse = 1 + Math.sin(progress * Math.PI * 4) * 0.05;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 44%, #162033 0%, #0B0F17 68%)" }} />
      <SceneChrome
        eyebrow={`CENA ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · 3D PROCEDURAL / THREE.JS`}
        title={scene.title}
        subtitle="Visualização 3D gerada a partir dos conceitos da pesquisa e do roteiro."
        frame={frame}
        durationInFrames={scene.duration_frames}
        fadeIn
      />
      <AbsoluteFill style={{ top: 330, bottom: 430, left: 70, right: 70 }}>
        <ThreeCanvas
          width={940}
          height={1160}
          camera={{ fov: 38, near: 0.01, far: 20, position: [0, 0.22, 1.65] }}
          style={{ width: 940, height: 1160, background: "transparent" }}
          gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        >
          <ambientLight intensity={1.1} />
          <directionalLight position={[2.4, 3.2, 2.2]} intensity={2.6} color="#fff4e2" />
          <directionalLight position={[-2.0, 1.2, -1.6]} intensity={1.1} color="#7fb2ff" />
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
        </ThreeCanvas>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 280, opacity: fade }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {bullets.slice(0, 4).map((b, i) => (
            <div key={i} style={{ padding: "14px 20px", border: `2px solid ${i === 0 ? theme.accent : theme.line}`, borderRadius: 18, background: i === 0 ? theme.accentSoft : "rgba(17,23,34,.92)", fontSize: 25, color: theme.ink }}>
              <span style={{ color: theme.accent, fontFamily: "ui-monospace, Menlo, monospace", marginRight: 10 }}>{String(i + 1).padStart(2, "0")}</span>
              {b}
            </div>
          ))}
        </div>
        {source ? <div style={{ marginTop: 16, fontSize: 20, color: theme.dim, fontFamily: "ui-monospace, Menlo, monospace" }}>FONTE · {source}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

const OutroScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 24 });
  const bullets = scene.overlays?.find((o) => o.type === "bullets")?.items || [];
  const source = scene.overlays?.find((o) => o.type === "source")?.text;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, padding: "120px 72px", ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 40%, #1a2438 0%, #0B0F17 68%)" }} />
      <div style={{ position: "relative", opacity: intro, transform: `translateY(${(1 - intro) * 28}px)` }}>
        <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 26, letterSpacing: 3, color: theme.accent }}>
          CENA {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")} · RESUMO
        </div>
        <div style={{ marginTop: 22, fontSize: 82, lineHeight: 1.02, fontWeight: 760, letterSpacing: -2 }}>{scene.title}</div>
        <div style={{ marginTop: 28, fontSize: 32, color: theme.mid, lineHeight: 1.35 }}>
          {scene.overlays?.find((o) => o.type === "title")?.text || "Pontos principais"}
        </div>
      </div>
      <div style={{ position: "relative", marginTop: 54, display: "flex", flexDirection: "column", gap: 22 }}>
        {bullets.map((b, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, padding: "26px 28px", border: `2px solid ${i === 0 ? theme.accent : theme.line}`, background: i === 0 ? theme.accentSoft : theme.card, borderRadius: 24, fontSize: 36, opacity: intro }}>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 28, color: theme.accent }}>{String(i + 1).padStart(2, "0")}</span>
            <span>{b}</span>
          </div>
        ))}
      </div>
      {source ? <div style={{ position: "relative", marginTop: 34, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 22, color: theme.dim }}>FONTES · {source}</div> : null}
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 230, display: "flex", justifyContent: "space-between", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 22, color: theme.dim }}>
        <span>VÍDEO EDUCATIVO · {project.project_id.toUpperCase()}</span>
        <span>{project.total_seconds.toFixed(1)}s · 1080 × 1920</span>
      </div>
    </AbsoluteFill>
  );
};

const CaptionOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const caption = project.captions.find((c) => time >= c.start_seconds && time <= c.end_seconds);
  if (!caption) return null;
  return (
    <div style={{ position: "absolute", left: 72, right: 72, bottom: 84, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 936,
          padding: "18px 26px",
          borderRadius: 20,
          background: "rgba(11,15,23,.9)",
          border: `2px solid ${theme.line}`,
          color: theme.ink,
          fontSize: 34,
          lineHeight: 1.28,
          textAlign: "center",
          fontWeight: 550,
          boxShadow: "0 12px 34px rgba(0,0,0,.45)",
        }}
      >
        {caption.text}
      </div>
    </div>
  );
};

const SceneRenderer: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const kind = scene.asset_plan?.kind || "";
  if (scene.visual_strategy === "procedural_webgl" || kind === "procedural_3d") return <Procedural3DScene scene={scene} index={index} total={total} extend={extend} />;
  if (scene.visual_strategy === "cad_3d" || kind === "cad") return <CadScene scene={scene} index={index} total={total} extend={extend} />;
  if (scene.svgAsset && (kind === "anatomy" || kind === "svg_template" || scene.visual_strategy === "anatomy_isometric" || scene.visual_strategy === "svg_diagram")) {
    return <SvgScene scene={scene} index={index} total={total} extend={extend} />;
  }
  if (scene.asset_plan?.design === "outro" || index === project.scenes.length - 1) return <OutroScene scene={scene} index={index} total={total} extend={extend} />;
  return <HookScene scene={scene} index={index} total={total} extend={extend} />;
};

export const FullProject: React.FC = () => {
  const scenes = project.scenes;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <Audio src={staticFile(project.audio)} />
      {scenes.map((scene, index) => {
        const extend = index < scenes.length - 1 ? TRANSITION_FRAMES : 0;
        return (
          <Sequence key={scene.scene_id} from={scene.start_frame} durationInFrames={scene.duration_frames + extend}>
            <SceneRenderer scene={scene} index={index} total={scenes.length} extend={extend} />
          </Sequence>
        );
      })}
      <CaptionOverlay />
    </AbsoluteFill>
  );
};
