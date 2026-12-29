import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { degreesToRadians, sliderCrank } from "../motion/sliderCrank";
import { theme, backdropStyle } from "../theme/theme";
import type { Scene } from "../types";
import { fadeStyle } from "../motion/utils";
import { SceneChrome } from "../components/SceneChrome";
import { BrushlessPanel, brushlessVariant, commutationStep, pwmDuty, BRUSHLESS_VARIANT_TAG, BRUSHLESS_VARIANT_SUBTITLE } from "../components/BrushlessPanel";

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

export const CadScene: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sceneGlb = useGlb(scene.cadAsset || "");
  const motion = (scene.motion || {}) as MotionSpec;
  const isBrushless = motion.motion_id === "brushless-rotor-v1";
  const variant = isBrushless ? brushlessVariant(scene) : null;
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
  const { step, high, low } = commutationStep(angleDeg);
  const dutyPct = Math.round(pwmDuty(progress) * 100);
  const phaseNames = ["A", "B", "C"];
  const labels = isBrushless
    ? variant === "brushes"
      ? [
          ["Escovas", "contato físico"],
          ["Atrito", "desgaste"],
          ["Brushless", "sem escovas"],
          ["ESC", "comutação eletrônica"],
        ]
      : variant === "parts"
        ? [
            ["Estator", "12 bobinas fixas"],
            ["Rotor", "8 ímãs N/S"],
            ["Entreferro", "sem contato"],
            ["Eixo", `${angleDeg.toFixed(0)}° em Z`],
          ]
        : variant === "field"
          ? [
              ["Rotor", `${angleDeg.toFixed(0)}° (Z)`],
              ["Polos", "4 pares N/S"],
              ["Sequência", `${step + 1}/6 · ${phaseNames[high]}+ / ${phaseNames[low]}−`],
              ["Campo", "puxa os ímãs"],
            ]
          : variant === "bridge"
            ? [
                ["Fases", "A · B · C"],
                ["MOSFETs", "6 em 3 pares"],
                ["Comutação", `${step + 1}/6 · ${phaseNames[high]}+ / ${phaseNames[low]}−`],
                ["Rotor", `${angleDeg.toFixed(0)}° (Z)`],
              ]
            : variant === "sensorless"
              ? [
                  ["Rotor", `${angleDeg.toFixed(0)}° (Z)`],
                  ["Posição", "BEMF na fase desligada"],
                  ["Acelerador", `${dutyPct}% PWM`],
                  ["Chaveamento", `${4 + Math.floor(progress * 5)} pulsos`],
                ]
              : [
                  ["Eficiência", "alta"],
                  ["Ruído", "baixo"],
                  ["Vida útil", "rolamentos"],
                  ["Aplicações", "drones · RC"],
                ]
    : [
        ["Virabrequim", `${angleDeg.toFixed(0)}° (Z)`],
        ["Pistão", `${kin?.pistonPin.y.toFixed(1)} mm em Y`],
        ["Curso a partir do TDC", `${kin?.pistonStrokeMm.toFixed(1)} mm`],
        ["Biela", `${((kin?.rodAngleRad ?? 0) * 180 / Math.PI).toFixed(1)}°`],
      ];
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink, ...fadeStyle(frame, scene.duration_frames, "dissolve", extend) }}>
      <div style={{ position: "absolute", inset: 0, ...backdropStyle() }} />
      <SceneChrome
        eyebrow={`CENA ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")} · ${isBrushless && variant ? `3D MOTOR BRUSHLESS · ${BRUSHLESS_VARIANT_TAG[variant]}` : "BUILD123D → GLB → R3F"}`}
        title={scene.title}
        subtitle={isBrushless && variant ? BRUSHLESS_VARIANT_SUBTITLE[variant] : "Geometria CAD em milímetros animada por frame com slider_crank."}
        frame={frame}
        durationInFrames={scene.duration_frames}
        fadeIn
      />
      {isBrushless && variant ? (
        <BrushlessPanel variant={variant} frame={frame} fps={fps} progress={progress} angleDeg={angleDeg} />
      ) : null}
      <AbsoluteFill style={{ top: isBrushless ? 368 : 330, bottom: 430 }}>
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
        <div style={{ border: `2px solid ${theme.line}`, background: "rgba(17,23,34,.92)", borderRadius: 24, padding: "22px 28px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: isBrushless ? "10px 44px" : "10px 24px" }}>
          {labels.map(([label, value]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", fontFamily: theme.monoFont, fontSize: isBrushless ? 21 : 24, gap: 10 }}>
              <span style={{ color: theme.dim }}>{label.toUpperCase()}</span>
              <span style={{ color: theme.ink }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
