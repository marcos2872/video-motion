import React from "react";
import { spring } from "remotion";
import { theme } from "../theme/theme";

export type BrushlessVariant = "brushes" | "parts" | "field" | "bridge" | "sensorless" | "apps";

type VariantScene = { section_id?: string; title?: string };

// Maps the narration beat/title of a brushless cad_3d scene to its explanatory overlay.
// Keeps every scene tied to its own part of the motor/ESC working cycle.
export function brushlessVariant(scene: VariantScene): BrushlessVariant {
  const text = `${scene.section_id || ""} ${scene.title || ""}`.toLowerCase();
  if (/escova|brushed/.test(text)) return "brushes";
  if (/campo/.test(text)) return "field";
  if (/estator|rotor/.test(text)) return "parts";
  if (/trif|mosfet|ponte|fase/.test(text)) return "bridge";
  if (/posi|veloc|sensorless|pwm|indu/.test(text)) return "sensorless";
  if (/importa|efici|aplica|vantag/.test(text)) return "apps";
  return "parts";
}

export const BRUSHLESS_VARIANT_TAG: Record<BrushlessVariant, string> = {
  brushes: "ESCOVAS",
  parts: "ESTATOR + ROTOR",
  field: "CAMPO GIRANTE",
  bridge: "PONTE 3φ",
  sensorless: "SENSORLESS + PWM",
  apps: "APLICAÇÕES",
};

export const BRUSHLESS_VARIANT_SUBTITLE: Record<BrushlessVariant, string> = {
  brushes: "Comutação mecânica x eletrônica: o rotor gira sem escovas.",
  parts: "Estator fixo com 12 bobinas + rotor com 8 ímãs N/S.",
  field: "O campo girante puxa os ímãs: rotor e eixo giram em Z.",
  bridge: "6 MOSFETs em 3 pares geram os pulsos trifásicos A-B-C.",
  sensorless: "Sem sensor: o BEMF na fase desligada dá a posição.",
  apps: "Sem escovas: rotação sobre rolamentos e mais eficiência.",
};

const PHASES = ["A", "B", "C"];
const HIGH_SEQ = [0, 0, 1, 1, 2, 2];
const LOW_SEQ = [1, 2, 2, 0, 0, 1];

export function commutationStep(angleDeg: number) {
  // 8 magnets = 4 pole pairs: electrical angle = 4 x mechanical angle.
  const electrical = angleDeg * 4;
  const step = ((Math.floor(electrical / 60) % 6) + 6) % 6;
  return { step, high: HIGH_SEQ[step], low: LOW_SEQ[step] };
}

export function pwmDuty(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  return 0.25 + 0.6 * p;
}

const wrap01 = (v: number) => ((v % 1) + 1) % 1;

const label = (x: number, y: number, text: string, size = 14, fill: string = theme.mid, extra: Record<string, string | number> = {}) => (
  <text x={x} y={y} fontFamily={theme.monoFont} fontSize={size} fill={fill} {...extra}>{text}</text>
);

const polyline = (points: Array<[number, number]>) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const Frame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <svg viewBox="0 0 936 184" width="100%" height="100%" role="img" aria-label={title}>
    <rect x="2" y="2" width="932" height="180" rx="22" fill="rgba(17,23,34,.9)" stroke={theme.line} strokeWidth="2" />
    {children}
  </svg>
);

function BridgePanel({ frame, angleDeg }: { frame: number; angleDeg: number }) {
  const { step, high, low } = commutationStep(angleDeg);
  const cols = [200, 340, 480];
  const yTop = 64;
  const yBot = 158;
  const yMid = 111;
  const flow = -((frame * 5) % 28);
  return (
    <Frame title="Ponte trifásica com 6 MOSFETs">
      {label(24, 30, "PONTE TRIFÁSICA · 6 MOSFETs · 3 FASES", 17, theme.accent, { letterSpacing: 2 })}
      {/* battery */}
      <rect x="22" y="82" width="80" height="60" rx="10" fill={theme.card} stroke={theme.mid} strokeWidth="2" />
      {label(62, 104, "BATERIA", 11, theme.mid, { textAnchor: "middle" })}
      {label(62, 126, "DC + −", 14, theme.ink, { textAnchor: "middle" })}
      <path d={`M62 82 V${yTop} H${cols[2] + 30}`} fill="none" stroke={theme.mid} strokeWidth="2" />
      <path d={`M62 142 V${yBot} H${cols[2] + 30}`} fill="none" stroke={theme.mid} strokeWidth="2" />
      {/* three half-bridges */}
      {cols.map((x, i) => {
        const hsOn = high === i;
        const lsOn = low === i;
        const outOn = hsOn || lsOn;
        return (
          <g key={i}>
            {label(x, 54, `FASE ${PHASES[i]}`, 13, outOn ? theme.ink : theme.dim, { textAnchor: "middle", letterSpacing: 1 })}
            <line x1={x} y1={yTop} x2={x} y2={72} stroke={theme.line} strokeWidth="2" />
            <line x1={x} y1={98} x2={x} y2={124} stroke={theme.line} strokeWidth="2" />
            <line x1={x} y1={150} x2={x} y2={yBot} stroke={theme.line} strokeWidth="2" />
            {/* high-side MOSFET */}
            <rect x={x - 28} y={72} width={56} height={26} rx={6} fill={hsOn ? theme.accent : theme.card} stroke={hsOn ? theme.accent : theme.dim} strokeWidth="2" />
            {label(x, 90, hsOn ? "ON" : "OFF", 11, hsOn ? "#1a1206" : theme.dim, { textAnchor: "middle", fontWeight: 700 })}
            {/* low-side MOSFET */}
            <rect x={x - 28} y={124} width={56} height={26} rx={6} fill={lsOn ? "#7fb2ff" : theme.card} stroke={lsOn ? "#7fb2ff" : theme.dim} strokeWidth="2" />
            {label(x, 142, lsOn ? "ON" : "OFF", 11, lsOn ? "#08111f" : theme.dim, { textAnchor: "middle", fontWeight: 700 })}
            <circle cx={x} cy={yMid} r={4} fill={outOn ? (hsOn ? theme.accent : "#7fb2ff") : theme.dim} />
            {/* phase output to the motor */}
            <line x1={x} y1={yMid} x2={604} y2={86 + i * 25} stroke={outOn ? (hsOn ? theme.accent : "#7fb2ff") : theme.line} strokeWidth={outOn ? 3 : 2} strokeDasharray={outOn ? "10 8" : undefined} strokeDashoffset={outOn ? flow : undefined} />
            {label(x, 174, `FIO ${PHASES[i]}`, 11, outOn ? theme.mid : theme.dim, { textAnchor: "middle" })}
            <circle cx={604} cy={86 + i * 25} r={3.5} fill={outOn ? (hsOn ? theme.accent : "#7fb2ff") : theme.dim} />
            <line x1={604} y1={86 + i * 25} x2={634} y2={yMid} stroke={theme.line} strokeWidth="2" />
          </g>
        );
      })}
      {/* motor */}
      <circle cx={668} cy={yMid} r={34} fill={theme.card} stroke={theme.mid} strokeWidth="2" />
      <g transform={`rotate(${angleDeg} 668 ${yMid})`}>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          const cx = 668 + Math.cos(a) * 21;
          const cy = yMid + Math.sin(a) * 21;
          return <rect key={i} x={cx - 5} y={cy - 4} width={10} height={8} rx={2} fill={i % 2 ? "#7fb2ff" : theme.accent} transform={`rotate(${i * 45} ${cx} ${cy})`} />;
        })}
      </g>
      <circle cx={668} cy={yMid} r={6} fill={theme.mid} />
      {/* 6-step sequence */}
      {label(742, 54, "SEQUÊNCIA 6 PASSOS", 13, theme.mid, { letterSpacing: 1 })}
      {Array.from({ length: 6 }).map((_, i) => (
        <circle key={i} cx={750 + i * 28} cy={82} r={8} fill={i === step ? theme.accent : "none"} stroke={i === step ? theme.accent : theme.line} strokeWidth="2" />
      ))}
      {label(742, 122, `${step + 1}/6 · ${PHASES[high]}+ / ${PHASES[low]}−`, 20, theme.ink, { fontWeight: 700 })}
      {label(742, 148, "a cada 60° elétricos", 14, theme.dim)}
      {label(742, 170, "DC → pulsos trifásicos", 14, theme.dim)}
    </Frame>
  );
}

function FieldPanel({ frame, angleDeg }: { frame: number; angleDeg: number }) {
  const { step, high, low } = commutationStep(angleDeg);
  const fieldDeg = angleDeg + 40;
  const cx = 520;
  const cy = 102;
  const fieldRad = (fieldDeg * Math.PI) / 180;
  const pulse = 0.55 + 0.45 * Math.sin(frame * 0.22);
  return (
    <Frame title="Campo magnético girante">
      {label(24, 30, "CAMPO GIRANTE · SEQUÊNCIA DAS BOBINAS", 17, theme.accent, { letterSpacing: 2 })}
      {PHASES.map((name, i) => {
        const x = 52 + i * 112;
        const on = high === i || low === i;
        const isHigh = high === i;
        return (
          <g key={name}>
            <rect x={x} y={64} width={88} height={58} rx={12} fill={on ? (isHigh ? "rgba(245,158,11,.2)" : "rgba(127,178,255,.18)") : theme.card} stroke={on ? (isHigh ? theme.accent : "#7fb2ff") : theme.line} strokeWidth="2" />
            {label(x + 44, 85, `BOBINA ${name}`, 12, on ? theme.ink : theme.dim, { textAnchor: "middle" })}
            {label(x + 44, 113, isHigh ? "N" : low === i ? "S" : "—", 24, isHigh ? theme.accent : low === i ? "#7fb2ff" : theme.dim, { textAnchor: "middle", fontWeight: 700 })}
            <circle cx={x + 44} cy={146} r={5} fill={on ? (isHigh ? theme.accent : "#7fb2ff") : theme.line} />
          </g>
        );
      })}
      {label(52, 172, `passo ${step + 1}/6 · ${PHASES[high]}+ atrai  ${PHASES[low]}− repele`, 14, theme.mid)}
      {/* rotating field vector */}
      <circle cx={cx} cy={cy} r={58} fill="none" stroke={theme.line} strokeWidth="2" strokeDasharray="6 8" />
      <g transform={`rotate(${angleDeg} ${cx} ${cy})`}>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          const mx = cx + Math.cos(a) * 24;
          const my = cy + Math.sin(a) * 24;
          return <rect key={i} x={mx - 6} y={my - 5} width={12} height={10} rx={2} fill={i % 2 ? "#7fb2ff" : theme.accent} transform={`rotate(${i * 45} ${mx} ${my})`} />;
        })}
      </g>
      <circle cx={cx} cy={cy} r={7} fill={theme.mid} />
      {[theme.accent, "#7fb2ff", "#9be0a8"].map((col, i) => {
        const a = fieldRad + (i * 2 * Math.PI) / 3;
        return <circle key={i} cx={cx + Math.cos(a) * 58} cy={cy + Math.sin(a) * 58} r={7} fill={col} opacity={0.9} />;
      })}
      <line x1={cx} y1={cy} x2={cx + Math.cos(fieldRad) * 48} y2={cy + Math.sin(fieldRad) * 48} stroke={theme.accent} strokeWidth="5" strokeLinecap="round" />
      <circle cx={cx + Math.cos(fieldRad) * 48} cy={cy + Math.sin(fieldRad) * 48} r={6} fill={theme.accent} opacity={pulse} />
      {label(cx, 176, `campo ${Math.round(((fieldDeg % 360) + 360) % 360)}° · rotor ${Math.round(((angleDeg % 360) + 360) % 360)}°`, 13, theme.dim, { textAnchor: "middle" })}
      {/* explanation rows */}
      {["1  bobina energizada → ímã alinha", "2  próxima bobina → o campo gira", "3  rotor corre atrás do campo"].map((row, i) => (
        <text key={i} x={642} y={74 + i * 34} fontFamily={theme.bodyFont} fontSize={15} fill={i === step % 3 ? theme.accent : theme.mid}>{row}</text>
      ))}
    </Frame>
  );
}

function BrushesPanel({ frame, angleDeg }: { frame: number; angleDeg: number }) {
  const flow = -((frame * 5) % 24);
  const spark = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.4));
  return (
    <Frame title="Escovas x comutação eletrônica">
      {label(24, 30, "ESCOVAS x COMUTAÇÃO ELETRÔNICA", 17, theme.accent, { letterSpacing: 2 })}
      {/* brushed */}
      <rect x="20" y="44" width="430" height="128" rx="16" fill="transparent" stroke={theme.line} strokeWidth="2" />
      {label(38, 68, "COM ESCOVAS", 14, theme.mid, { letterSpacing: 1 })}
      <g transform={`rotate(${angleDeg} 122 116)`}>
        <circle cx={122} cy={116} r={32} fill={theme.card} stroke={theme.mid} strokeWidth="2" />
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={i} x1={122} y1={84} x2={122} y2={92} stroke={theme.ink} strokeWidth="3" transform={`rotate(${i * 60} 122 116)`} />
        ))}
      </g>
      <rect x="58" y="108" width="26" height="16" rx="3" fill={theme.ink} />
      <rect x="160" y="108" width="26" height="16" rx="3" fill={theme.ink} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={88 + i * 3} cy={104 - i * 5} r={3 + i} fill={theme.accent} opacity={spark * (1 - i * 0.25)} />
      ))}
      {label(222, 108, "atrito + desgaste", 19, theme.ink, { fontFamily: theme.bodyFont })}
      {label(222, 134, "comutação mecânica", 14, theme.dim)}
      {label(222, 156, "contato físico", 14, theme.dim)}
      <circle cx="30" cy="116" r="3" fill={theme.dim} />
      {/* brushless */}
      <rect x="482" y="44" width="434" height="128" rx="16" fill="transparent" stroke={theme.line} strokeWidth="2" />
      {label(500, 68, "BRUSHLESS + ESC", 14, theme.mid, { letterSpacing: 1 })}
      <rect x="500" y="86" width="98" height="56" rx="10" fill={theme.card} stroke={theme.accent} strokeWidth="2" />
      {label(549, 108, "ESC", 16, theme.accent, { textAnchor: "middle", fontWeight: 700 })}
      {Array.from({ length: 6 }).map((_, i) => {
        const on = (Math.floor(frame / 6) + i) % 6 === 0;
        return <circle key={i} cx={522 + (i % 3) * 24} cy={122 + Math.floor(i / 3) * 12} r={4} fill={on ? theme.accent : theme.dim} opacity={on ? 1 : 0.5} />;
      })}
      {PHASES.map((_, i) => (
        <line key={i} x1={598} y1={98 + i * 16} x2={744} y2={100 + i * 12} stroke={[theme.accent, "#7fb2ff", "#9be0a8"][i]} strokeWidth="3" strokeDasharray="9 7" strokeDashoffset={flow - i * 5} />
      ))}
      <circle cx="782" cy="112" r="34" fill={theme.card} stroke={theme.mid} strokeWidth="2" />
      <g transform={`rotate(${angleDeg} 782 112)`}>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          const mx = 782 + Math.cos(a) * 21;
          const my = 112 + Math.sin(a) * 21;
          return <rect key={i} x={mx - 5} y={my - 4} width={10} height={8} rx={2} fill={i % 2 ? "#7fb2ff" : theme.accent} transform={`rotate(${i * 45} ${mx} ${my})`} />;
        })}
      </g>
      {label(500, 162, "comutação eletrônica · sem contato", 14, theme.dim)}
      {label(784, 166, "3 fios", 13, theme.dim, { textAnchor: "middle" })}
      {label(464, 116, "VS", 14, theme.dim, { textAnchor: "middle" })}
    </Frame>
  );
}

function PartsPanel({ frame, angleDeg }: { frame: number; angleDeg: number }) {
  const cx = 132;
  const cy = 108;
  const pulse = 0.4 + 0.6 * Math.abs(Math.sin(frame * 0.12));
  const flip = Math.sin(frame * 0.16) >= 0;
  return (
    <Frame title="Estator e rotor">
      {label(24, 30, "ESTATOR + ROTOR", 17, theme.accent, { letterSpacing: 2 })}
      <circle cx={cx} cy={cy} r={66} fill="none" stroke={theme.line} strokeWidth="2" strokeDasharray="8 8" />
      <circle cx={cx} cy={cy} r={58} fill={theme.card} stroke={theme.mid} strokeWidth="2" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const r1 = 54;
        const r2 = 42;
        const col = [theme.accent, "#7fb2ff", "#9be0a8"][i % 3];
        const op = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.14 + i * 0.9));
        return (
          <g key={i}>
            <line x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke={col} strokeWidth="5" strokeLinecap="round" opacity={op} />
            <circle cx={cx + Math.cos(a) * 48} cy={cy + Math.sin(a) * 48} r={4} fill={col} opacity={op} />
          </g>
        );
      })}
      <g transform={`rotate(${angleDeg} ${cx} ${cy})`}>
        <circle cx={cx} cy={cy} r={32} fill={theme.bg} stroke={theme.mid} strokeWidth="2" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          const mx = cx + Math.cos(a) * 24;
          const my = cy + Math.sin(a) * 24;
          return <rect key={i} x={mx - 6} y={my - 5} width={12} height={10} rx={2} fill={i % 2 ? "#7fb2ff" : theme.accent} transform={`rotate(${i * 45} ${mx} ${my})`} />;
        })}
      </g>
      <circle cx={cx} cy={cy} r={7} fill={theme.mid} />
      {label(224, 70, "ESTATOR · fixo", 16, theme.accent, { letterSpacing: 1 })}
      {label(224, 94, "bobinas viram eletroímãs com corrente", 15, theme.mid, { fontFamily: theme.bodyFont })}
      {label(224, 132, "ROTOR · gira", 16, "#7fb2ff", { letterSpacing: 1 })}
      {label(224, 156, "ímãs permanentes N/S no eixo", 15, theme.mid, { fontFamily: theme.bodyFont })}
      {/* polarity reversal */}
      <rect x="612" y="48" width="296" height="124" rx="16" fill="transparent" stroke={theme.line} strokeWidth="2" />
      {label(632, 74, "INVERTER A CORRENTE", 13, theme.mid, { letterSpacing: 1 })}
      <rect x="642" y="90" width="64" height="40" rx="10" fill={flip ? theme.accent : theme.card} stroke={flip ? theme.accent : theme.line} strokeWidth="2" />
      {label(674, 118, "N", 24, flip ? "#1a1206" : theme.dim, { textAnchor: "middle", fontWeight: 700 })}
      {label(756, 118, "⇄", 24, theme.mid, { textAnchor: "middle" })}
      <rect x="812" y="90" width="64" height="40" rx="10" fill={flip ? theme.card : "#7fb2ff"} stroke={flip ? theme.line : "#7fb2ff"} strokeWidth="2" />
      {label(844, 118, "S", 24, flip ? theme.dim : "#08111f", { textAnchor: "middle", fontWeight: 700 })}
      {label(760, 158, "atrai ⇄ repele o ímã do rotor", 15, theme.dim, { textAnchor: "middle" })}
      <circle cx={cx + 58} cy={cy - 30} r={5} fill={theme.accent} opacity={pulse} />
    </Frame>
  );
}

function SensorlessPanel({ frame, angleDeg, progress }: { frame: number; angleDeg: number; progress: number }) {
  const duty = pwmDuty(progress);
  const cycles = 4 + Math.floor(progress * 5);
  const pwmPoints: Array<[number, number]> = [];
  const x0 = 28;
  const x1 = 448;
  const samples = 180;
  const yLo = 108;
  const yHi = 72;
  for (let k = 0; k <= samples; k += 1) {
    const u = k / samples;
    const phase = wrap01(u * cycles - frame * 0.055);
    const y = phase < duty ? yHi : yLo;
    const x = x0 + u * (x1 - x0);
    if (k > 0) pwmPoints.push([x, pwmPoints[pwmPoints.length - 1][1]]);
    pwmPoints.push([x, y]);
  }
  const bemfPoints: Array<[number, number]> = [];
  const bx0 = 492;
  const bx1 = 914;
  const byMid = 106;
  const amp = 30;
  const freq = 2;
  const shift = frame * 0.07;
  for (let k = 0; k <= 140; k += 1) {
    const u = k / 140;
    const y = byMid - amp * Math.sin(2 * Math.PI * u * freq - shift);
    bemfPoints.push([bx0 + u * (bx1 - bx0), y]);
  }
  const dotU = wrap01(frame * 0.006);
  const dotY = byMid - amp * Math.sin(2 * Math.PI * dotU * freq - shift);
  const zero = Math.round(((angleDeg % 360) + 360) % 360);
  return (
    <Frame title="Sensorless e PWM">
      {label(24, 30, "SENSORLESS · BEMF + ACELERADOR PWM", 17, theme.accent, { letterSpacing: 2 })}
      {label(28, 58, `PWM · ${Math.round(duty * 100)}% · ${cycles} pulsos`, 13, theme.mid)}
      <line x1={x0} y1={yLo + 10} x2={x1} y2={yLo + 10} stroke={theme.line} strokeWidth="1" />
      <polyline points={polyline(pwmPoints)} fill="none" stroke={theme.accent} strokeWidth="3" strokeLinejoin="round" />
      {label(28, 168, "mais acelerador → MOSFETs trocam mais rápido", 14, theme.dim)}
      <line x1="470" y1="46" x2="470" y2="170" stroke={theme.line} strokeWidth="2" />
      {label(492, 58, "BEMF · BOBINA DESLIGADA", 13, theme.mid)}
      <line x1={bx0} y1={byMid} x2={bx1} y2={byMid} stroke={theme.dim} strokeWidth="1" strokeDasharray="4 6" />
      <polyline points={polyline(bemfPoints)} fill="none" stroke="#7fb2ff" strokeWidth="3" />
      <circle cx={bx0 + dotU * (bx1 - bx0)} cy={dotY} r={7} fill={theme.ink} />
      <circle cx={bx0 + dotU * (bx1 - bx0)} cy={byMid} r={4} fill={theme.accent} />
      {label(492, 168, `cruza zero → posição do rotor (${zero}°)`, 14, theme.mid)}
    </Frame>
  );
}

function AppsPanel({ frame, progress }: { frame: number; progress: number }) {
  const pct = Math.round(30 + 62 * Math.min(1, Math.max(0, progress)));
  const items = ["drones", "aeromodelos", "carrinhos", "barcos", "ventoinhas", "ferramentas"];
  return (
    <Frame title="Eficiência e aplicações">
      {label(24, 30, "EFICIÊNCIA E APLICAÇÕES", 17, theme.accent, { letterSpacing: 2 })}
      {label(28, 68, "eficiência", 15, theme.mid, { fontFamily: theme.bodyFont })}
      <rect x="122" y="54" width="320" height="18" rx="9" fill={theme.card} stroke={theme.line} strokeWidth="2" />
      <rect x="124" y="56" width={Math.max(6, (316 * pct) / 100)} height="14" rx="7" fill={theme.accent} />
      {label(456, 69, `${pct}%`, 18, theme.ink, { fontWeight: 700 })}
      {label(28, 100, "sem escovas: rotação sobre rolamentos, menos atrito e ruído", 15, theme.mid, { fontFamily: theme.bodyFont })}
      {items.map((item, i) => {
        const appear = Math.min(1, Math.max(0, (frame - 16 - i * 7) / 12));
        const y = 118 + Math.floor(i / 3) * 34;
        const x = 28 + (i % 3) * 302;
        return (
          <g key={item} opacity={appear} transform={`translate(0 ${(1 - appear) * 10})`}>
            <rect x={x} y={y} width={288} height={28} rx={14} fill={theme.card} stroke={i === 0 ? theme.accent : theme.line} strokeWidth="2" />
            <circle cx={x + 18} cy={y + 14} r={4} fill={theme.accent} />
            <text x={x + 32} y={y + 19} fontFamily={theme.bodyFont} fontSize={15} fill={theme.ink}>{item}</text>
          </g>
        );
      })}
    </Frame>
  );
}

export const BrushlessPanel: React.FC<{
  variant: BrushlessVariant;
  frame: number;
  fps: number;
  progress: number;
  angleDeg: number;
}> = ({ variant, frame, fps, progress, angleDeg }) => {
  const intro = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 20 });
  const breathe = 1 + Math.sin((frame / fps) * Math.PI * 1.1) * 0.004;
  return (
    <div
      style={{
        position: "absolute",
        top: 358,
        left: 72,
        right: 72,
        height: 184,
        opacity: intro,
        transform: `translateY(${(1 - intro) * 18}px) scale(${breathe})`,
        transformOrigin: "50% 0%",
        zIndex: 4,
      }}
    >
      {variant === "bridge" ? <BridgePanel frame={frame} angleDeg={angleDeg} /> : null}
      {variant === "field" ? <FieldPanel frame={frame} angleDeg={angleDeg} /> : null}
      {variant === "brushes" ? <BrushesPanel frame={frame} angleDeg={angleDeg} /> : null}
      {variant === "parts" ? <PartsPanel frame={frame} angleDeg={angleDeg} /> : null}
      {variant === "sensorless" ? <SensorlessPanel frame={frame} angleDeg={angleDeg} progress={progress} /> : null}
      {variant === "apps" ? <AppsPanel frame={frame} progress={progress} /> : null}
    </div>
  );
};
