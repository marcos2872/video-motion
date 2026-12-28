import React, { useMemo } from "react";
import * as THREE from "three";

export type LedVariant = "junction" | "package" | "assembly" | "color";

const LED_PHOTON_DIRS = Array.from({ length: 24 }, (_, i) => {
  const phi = i * 2.399963229728653;
  const y = 0.2 + (((i * 37) % 100) / 100) * 0.8;
  const s = Math.sqrt(Math.max(0, 1 - y * y));
  return new THREE.Vector3(Math.cos(phi) * s, y, Math.sin(phi) * s).normalize();
});

const LED_ELECTRONS = Array.from({ length: 9 }, (_, i) => ({
  y: -0.075 + (i % 3) * 0.075,
  z: -0.09 + (Math.floor(i / 3) % 3) * 0.09,
  phase: i * 0.11,
}));

const LED_HOLES = Array.from({ length: 9 }, (_, i) => ({
  y: -0.075 + (i % 3) * 0.075,
  z: -0.09 + (Math.floor(i / 3) % 3) * 0.09,
  phase: 0.5 + i * 0.11,
}));

const LED_LATTICE = Array.from({ length: 12 }, (_, i) => ({
  side: i < 6 ? -1 : 1,
  y: -0.08 + (i % 2) * 0.16,
  z: -0.11 + (Math.floor((i % 6) / 2) % 3) * 0.11,
  x: 0.16 + ((i % 3) * 0.08),
}));

const LedJunction3D: React.FC<{ progress: number }> = ({ progress }) => {
  const wave = 0.5 + 0.5 * Math.sin(progress * Math.PI * 6);
  const drift = Math.sin(progress * Math.PI * 2) * 0.12;
  return (
    <group rotation={[0.2, -0.42 + progress * 0.84, 0.05]}>
      <mesh position={[-0.25, 0, 0]}>
        <boxGeometry args={[0.48, 0.26, 0.36]} />
        <meshStandardMaterial color="#7a2438" emissive="#c0392b" emissiveIntensity={0.32} transparent opacity={0.78} roughness={0.32} metalness={0.08} />
      </mesh>
      <mesh position={[0.25, 0, 0]}>
        <boxGeometry args={[0.48, 0.26, 0.36]} />
        <meshStandardMaterial color="#1c4f86" emissive="#2f8fff" emissiveIntensity={0.38} transparent opacity={0.78} roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.014, 0.27, 0.37]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffb454" emissiveIntensity={1.6 + wave * 2.2} transparent opacity={0.55 + wave * 0.3} roughness={0.25} metalness={0.2} />
      </mesh>
      <pointLight position={[0, 0.08, 0]} color="#ffd27a" intensity={1.6 + wave * 2.4} distance={2.2} />
      {LED_LATTICE.map((atom, i) => (
        <mesh key={`lattice-${i}`} position={[atom.side * atom.x + atom.side * 0.2, atom.y, atom.z]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial color={atom.side < 0 ? "#ff8e7a" : "#7fc8ff"} emissive={atom.side < 0 ? "#8a2b20" : "#144b8a"} emissiveIntensity={0.5} roughness={0.3} metalness={0.2} />
        </mesh>
      ))}
      {LED_HOLES.map((hole, i) => {
        const phase = (progress * 1.65 + hole.phase) % 1;
        const x = -0.42 + phase * 0.36;
        const fade = Math.min(1, Math.min(phase * 8, (1 - phase) * 8));
        return (
          <mesh key={`hole-${i}`} position={[x, hole.y + drift * 0.25, hole.z]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial color="#ff8b57" emissive="#ff5a2a" emissiveIntensity={1.8} transparent opacity={Math.max(0.05, fade)} roughness={0.22} metalness={0.25} />
          </mesh>
        );
      })}
      {LED_ELECTRONS.map((electron, i) => {
        const phase = (progress * 1.65 + electron.phase) % 1;
        const x = 0.42 - phase * 0.36;
        const fade = Math.min(1, Math.min(phase * 8, (1 - phase) * 8));
        return (
          <mesh key={`electron-${i}`} position={[x, electron.y - drift * 0.25, electron.z]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial color="#6fe0ff" emissive="#1e9cff" emissiveIntensity={2.0} transparent opacity={Math.max(0.05, fade)} roughness={0.2} metalness={0.25} />
          </mesh>
        );
      })}
      {LED_PHOTON_DIRS.map((dir, i) => {
        const phase = (progress * 1.9 + i / LED_PHOTON_DIRS.length) % 1;
        const radius = 0.04 + phase * 0.52;
        const fade = Math.max(0, 1 - phase);
        return (
          <mesh key={`junction-photon-${i}`} position={[dir.x * radius, dir.y * radius, dir.z * radius]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshBasicMaterial color="#ffe8a8" transparent opacity={fade * 0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {[-1, 1].map((side) => (
        <mesh key={`lead-${side}`} position={[side * 0.68, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.42, 18]} />
          <meshStandardMaterial color="#c8d3e2" metalness={0.88} roughness={0.24} />
        </mesh>
      ))}
    </group>
  );
};

export const LedPackage3D: React.FC<{ progress: number; variant: "package" | "assembly" | "color" }> = ({ progress, variant }) => {
  const wave = 0.5 + 0.5 * Math.sin(progress * Math.PI * 6);
  const explode = variant === "assembly" ? 0.24 + 0.035 * Math.sin(progress * Math.PI * 2) : 0;
  const rotationY = variant === "assembly" ? -0.55 + progress * 1.1 : -0.34 + progress * 0.68;
  const palette = ["#ff5a4d", "#57e389", "#5fb8ff", "#ffe8a8"];
  const colorPos = variant === "color" ? Math.min(0.999, progress) * (palette.length - 1) : 0;
  const colorIdx = Math.floor(colorPos);
  const colorMix = colorPos - colorIdx;
  const activeColor = variant === "color"
    ? new THREE.Color(palette[colorIdx]).lerp(new THREE.Color(palette[colorIdx + 1]), colorMix)
    : new THREE.Color("#ffd27a");
  const bondWire = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.045, 0),
      new THREE.Vector3(0.055, 0.12, 0.025),
      new THREE.Vector3(-0.02, 0.13, 0.012),
      new THREE.Vector3(-0.07, 0.07, 0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.0065, 8, false);
  }, []);
  const diePosition: [number, number, number] = [-0.07, 0.045, 0];
  return (
    <group rotation={[0.16, rotationY, 0.04]}>
      <group position={[0, explode, 0]}>
        <mesh position={[0, -0.01, 0]}>
          <cylinderGeometry args={[0.25, 0.27, 0.38, 40, 1, false]} />
          <meshStandardMaterial color="#bfe0ff" emissive="#173d66" emissiveIntensity={0.35 + wave * 0.2} transparent opacity={0.22} roughness={0.08} metalness={0.1} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <sphereGeometry args={[0.25, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#cfe8ff" emissive="#1b4a80" emissiveIntensity={0.32 + wave * 0.25} transparent opacity={0.2} roughness={0.05} metalness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.045, 40]} />
          <meshStandardMaterial color="#dbe7f7" transparent opacity={0.38} roughness={0.18} metalness={0.3} depthWrite={false} />
        </mesh>
      </group>
      <mesh position={[-0.07, -0.08, 0]}>
        <cylinderGeometry args={[0.032, 0.042, 0.25, 20]} />
        <meshStandardMaterial color="#b9c6d8" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[-0.07, 0.005, 0]}>
        <cylinderGeometry args={[0.078, 0.036, 0.055, 24, 1, true]} />
        <meshStandardMaterial color="#d6e0ee" metalness={0.92} roughness={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.09, -0.06, 0]}>
        <cylinderGeometry args={[0.028, 0.036, 0.3, 20]} />
        <meshStandardMaterial color="#c3cfdf" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh geometry={bondWire}>
        <meshStandardMaterial color="#ffd27a" emissive="#6d4a10" emissiveIntensity={0.55} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={diePosition}>
        <boxGeometry args={[0.105, 0.03, 0.105]} />
        <meshStandardMaterial color={activeColor} emissive={activeColor} emissiveIntensity={2.2 + wave * 2.8} roughness={0.22} metalness={0.25} />
      </mesh>
      <mesh position={diePosition}>
        <sphereGeometry args={[0.09 + wave * 0.025, 20, 20]} />
        <meshBasicMaterial color={activeColor} transparent opacity={0.2 + wave * 0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight position={[diePosition[0], diePosition[1] + 0.06, diePosition[2]]} color={activeColor} intensity={1.5 + wave * 2.2} distance={2.4} />
      {LED_PHOTON_DIRS.map((dir, i) => {
        const phase = (progress * 1.75 + i / LED_PHOTON_DIRS.length) % 1;
        const radius = 0.07 + phase * 0.72;
        const fade = Math.max(0, 1 - phase);
        return (
          <mesh
            key={`led-photon-${i}`}
            position={[diePosition[0] + dir.x * radius, diePosition[1] + dir.y * radius, diePosition[2] + dir.z * radius]}
          >
            <sphereGeometry args={[0.024 + (1 - phase) * 0.018, 12, 12]} />
            <meshBasicMaterial color={activeColor} transparent opacity={fade * 0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
      {[-0.07, 0.09].map((leadX, leadIdx) =>
        [0, 1, 2, 3].map((dot) => {
          const phase = (progress * 2.1 + dot * 0.25 + leadIdx * 0.12) % 1;
          const y = -0.70 + phase * 0.50;
          return (
            <mesh key={`charge-${leadIdx}-${dot}`} position={[leadX, y, 0.028]}>
              <sphereGeometry args={[0.026, 12, 12]} />
              <meshStandardMaterial
                color={leadIdx === 0 ? "#6fe0ff" : "#ffb454"}
                emissive={leadIdx === 0 ? "#1e9cff" : "#ff8a1e"}
                emissiveIntensity={2.2}
                transparent
                opacity={Math.max(0.15, Math.min(1, phase * 6, (1 - phase) * 6))}
                roughness={0.2}
                metalness={0.25}
              />
            </mesh>
          );
        })
      )}
      <mesh position={[-0.07, -0.44, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.50, 16]} />
        <meshStandardMaterial color="#cfd9e6" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.09, -0.48, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.58, 16]} />
        <meshStandardMaterial color="#cfd9e6" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
};

export const Led3DContent: React.FC<{ variant: LedVariant; progress: number }> = ({ variant, progress }) => {
  if (variant === "junction") return <LedJunction3D progress={progress} />;
  return <LedPackage3D progress={progress} variant={variant} />;
};
