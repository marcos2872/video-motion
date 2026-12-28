import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, cancelRender, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { degreesToRadians, sliderCrank } from "../motion/sliderCrank";

const theme = {
  bg: "#0B0F17",
  card: "#111722",
  line: "#263247",
  ink: "#F2EDE3",
  mid: "#9BA9BC",
  dim: "#5A6A7E",
  accent: "#FFB454",
};

const MM = 0.001;
const PLANE_Z = 60 * MM;
const TARGET = new THREE.Vector3(0, 0.055, -0.095);

type MotionInput = {
  components?: {
    crankshaft?: { start_degrees?: number; end_degrees?: number };
    piston?: { parameters?: { crank_radius_mm?: number; rod_length_mm?: number } };
  };
};

function useGlbScene(url: string): THREE.Group | null {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const handle = useMemo(() => delayRender("loading piston_rig.glb"), []);
  useEffect(() => {
    let alive = true;
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (!alive) return;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat) {
              mat.roughness = 0.46;
              mat.metalness = 0.28;
              mat.needsUpdate = true;
            }
          }
        });
        setScene(gltf.scene);
        continueRender(handle);
      },
      undefined,
      (error) => cancelRender(error),
    );
    return () => {
      alive = false;
    };
  }, [url, handle]);
  return scene;
}

const CameraRig: React.FC<{ progress: number }> = ({ progress }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const angle = interpolate(progress, [0, 1], [0.62, 0.44]);
    const radius = interpolate(progress, [0, 1], [0.82, 0.74]);
    const height = interpolate(progress, [0, 1], [0.36, 0.33]);
    camera.position.set(Math.cos(angle) * radius, height, -0.095 + Math.sin(angle) * radius);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix();
  }, [camera, progress]);
  return null;
};

const Rig: React.FC<{
  scene: THREE.Group;
  angleRad: number;
  crankRadius: number;
  rodLength: number;
}> = ({ scene, angleRad, crankRadius, rodLength }) => {
  useLayoutEffect(() => {
    const kin = sliderCrank({ thetaRad: angleRad, crankRadiusMm: crankRadius, rodLengthMm: rodLength });
    const crank = scene.getObjectByName("crankshaft");
    const rod = scene.getObjectByName("connecting_rod");
    const piston = scene.getObjectByName("piston");
    if (crank) {
      crank.position.set(0, 0, PLANE_Z);
      crank.rotation.set(0, 0, kin.crankshaftRotationRad);
    }
    if (rod) {
      rod.position.set(kin.crankPin.x * MM, kin.crankPin.y * MM, PLANE_Z);
      rod.rotation.set(0, 0, kin.rodAngleRad);
    }
    if (piston) {
      piston.position.set(0, kin.pistonPin.y * MM, PLANE_Z);
      piston.rotation.set(0, 0, 0);
    }
    scene.updateMatrixWorld(true);
  }, [scene, angleRad, crankRadius, rodLength]);
  return <primitive object={scene} />;
};

export const ThreeScene: React.FC<{ durationInFrames: number; title: string; motion: MotionInput }> = ({
  durationInFrames,
  title,
  motion,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = useGlbScene(staticFile("assets/cad/piston_rig.glb"));
  const crankSpec = motion?.components?.crankshaft ?? {};
  const params = motion?.components?.piston?.parameters ?? {};
  const crankRadius = params.crank_radius_mm ?? 40;
  const rodLength = params.rod_length_mm ?? 140;
  const startDeg = crankSpec.start_degrees ?? 0;
  const endDeg = crankSpec.end_degrees ?? 720;
  const progress = durationInFrames > 1 ? frame / (durationInFrames - 1) : 1;
  const angleDeg = interpolate(progress, [0, 1], [startDeg, endDeg]);
  const angleRad = degreesToRadians(angleDeg);
  const kin = sliderCrank({ thetaRad: angleRad, crankRadiusMm: crankRadius, rodLengthMm: rodLength });
  const fade = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const pulse = interpolate(frame % 30, [0, 15, 30], [0.6, 1, 0.6], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, color: theme.ink }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 46%, #162033 0%, #0B0F17 68%)" }} />

      <div style={{ position: "relative", padding: "96px 72px 0", opacity: fade }}>
        <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 28, letterSpacing: 3, color: theme.accent }}>
          CENA 02 · BUILD123D → GLB → R3F
        </div>
        <div style={{ marginTop: 18, fontSize: 74, lineHeight: 1.02, fontWeight: 750, letterSpacing: -1.5 }}>
          Cinemática do
          <br />
          mecanismo
        </div>
        <div style={{ marginTop: 20, fontSize: 31, color: theme.mid, lineHeight: 1.3 }}>
          Modelo CAD em milímetros animado por frame com a fórmula slider_crank.
        </div>
      </div>

      <AbsoluteFill style={{ top: 330, bottom: 300 }}>
        {scene ? (
          <ThreeCanvas
            width={1080}
            height={1200}
            camera={{ fov: 34, near: 0.01, far: 20, position: [0.55, 0.36, 0.42] }}
            style={{ width: 1080, height: 1200, background: "transparent" }}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
          >
            <CameraRig progress={progress} />
            <ambientLight intensity={1.3} />
            <directionalLight position={[2.4, 3.2, 2.2]} intensity={2.8} color="#fff4e2" />
            <directionalLight position={[-2.0, 1.2, -1.6]} intensity={0.9} color="#7fb2ff" />
            <directionalLight position={[0.5, -1.5, 1.2]} intensity={0.5} color="#ffb454" />
            <Rig scene={scene} angleRad={angleRad} crankRadius={crankRadius} rodLength={rodLength} />
          </ThreeCanvas>
        ) : null}
      </AbsoluteFill>

      <div style={{ position: "absolute", left: 72, right: 72, bottom: 72 }}>
        <div
          style={{
            border: `2px solid ${theme.line}`,
            background: "rgba(17,23,34,.92)",
            borderRadius: 28,
            padding: "28px 32px",
            opacity: fade,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 34, fontWeight: 650 }}>{title}</div>
            <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 26, color: theme.accent, opacity: pulse }}>
              {Math.round(angleDeg) % 360}°
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 26px", marginTop: 22 }}>
            {[
              ["Virabrequim", `${angleDeg.toFixed(0)}° (rotação Z)`],
              ["Pistão", `${(kin.pistonPin.y).toFixed(1)} mm em Y`],
              ["Curso a partir do TDC", `${kin.pistonStrokeMm.toFixed(1)} mm`],
              ["Biela", `${(kin.rodAngleRad * 180 / Math.PI).toFixed(1)}°`],
            ].map(([label, value]) => (
              <div key={label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 22, color: theme.dim, fontFamily: "ui-monospace, Menlo, monospace" }}>{label.toUpperCase()}</span>
                <span style={{ fontSize: 30, color: theme.ink, fontFamily: "ui-monospace, Menlo, monospace" }}>{value}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: `1px solid ${theme.line}`, display: "flex", justifyContent: "space-between", fontSize: 24, color: theme.mid }}>
            <span>Fórmula determinística · sem useFrame()</span>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace" }}>R40 · L140 mm</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
